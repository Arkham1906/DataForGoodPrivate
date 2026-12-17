// Baja voluntaria de cuenta (SCR-WEB-31, /cuenta/eliminar). Tres momentos:
//
// 1. solicitarBaja(): con la confirmación ya validada. Guarda el destino de los aportes y
//    la fecha efectiva (MINUTOS_DE_GRACIA) y cierra todas las sesiones. Las campañas no se
//    modifican durante la gracia, para que cancelar la baja no requiera restaurarlas.
// 2. cancelarBajaSiPendiente(): iniciar sesión dentro del plazo cancela la baja (lo llaman
//    el login y el regreso de Google). Las campañas ya finalizadas siguen finalizadas.
// 3. ejecutarBajasVencidas(): al vencer el plazo (lo corre instrumentation-node.ts cada
//    hora). Borra las campañas que cumplen la misma regla que el borrado individual, deja
//    las demás en custodia del SuperUsuario, aplica el destino de los aportes, borra el perfil
//    de gamificación y vacía la fila de datos personales. La fila NO se borra: campanas.creator_id
//    es ON DELETE CASCADE y se llevaría las campañas conservadas.
//
// Aporte "ya utilizado" = aceptado en una campaña publicada (forma parte de los datos
// abiertos publicados en /datos): nunca se borra; con "eliminar" se anonimiza igual.

import { pool } from "@/lib/db";
import { obtenerRangoDeCuenta, type RangoDeCuenta } from "@/lib/gamificacion/rango-de-cuenta";
import { borrarPerfilDeGamificacion } from "@/lib/gamificacion/baja-de-cuenta";
import { borrarArchivo } from "@/lib/minio";
import { registrarAuditoria } from "@/lib/auditoria";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { recalcularContadores } from "@/lib/aportes/comun";
import { retirarComoRevisorDeTodasLasCampanas } from "@/lib/usuarios/revisor";
import { MINUTOS_DE_GRACIA, type DestinoDeAportes } from "@/lib/usuarios/baja-opciones";
import { sqlDatosPublicados } from "@/lib/campanas/datos-abiertos";
import { sqlPuedeEliminarAlDarDeBaja } from "@/lib/campanas/eliminar";

/** Nombre con el que quedan los aportes anonimizados. */
const NOMBRE_ANONIMO = "Anónimo";
/** Nombre de la fila vacía y de sus campañas tras el borrado definitivo. */
const NOMBRE_CUENTA_ELIMINADA = "Cuenta eliminada";

/* ── Resumen para la pantalla ──────────────────────────────────────────────── */

export type ResumenDeBaja = {
  aportes: {
    total: number;
    campanas: number;
    /** Aceptados en campañas finalizadas: no se pueden borrar. */
    utilizados: number;
    aceptadosSinUso: number;
    pendientes: number;
    rechazados: number;
  };
  campanasPropias: { aBorrar: number; aCustodia: number };
  /** Rango, EXP y medallas de la gamificación (A6, 2026-11-13); null si no se pudieron leer. */
  gamificacion: RangoDeCuenta | null;
};

export async function obtenerResumenDeBaja(usuarioId: number): Promise<ResumenDeBaja> {
  const [aportes, campanas, gamificacion] = await Promise.all([
    pool.query<{
      total: number;
      campanas: number;
      utilizados: number;
      aceptados_sin_uso: number;
      pendientes: number;
      rechazados: number;
    }>(
      `SELECT COUNT(*)::int AS total,
              COUNT(DISTINCT a.campaign_id)::int AS campanas,
              COUNT(*) FILTER (WHERE a.status = 'aceptado' AND ${sqlDatosPublicados("c")})::int AS utilizados,
              COUNT(*) FILTER (WHERE a.status = 'aceptado' AND NOT ${sqlDatosPublicados("c")})::int AS aceptados_sin_uso,
              COUNT(*) FILTER (WHERE a.status IN ('pendiente', 'espera_final'))::int AS pendientes,
              COUNT(*) FILTER (WHERE a.status = 'rechazado')::int AS rechazados
       FROM aportes a JOIN campanas c ON c.id = a.campaign_id
       WHERE a.user_id = $1`,
      [usuarioId]
    ),
    pool.query<{ a_borrar: number; a_custodia: number }>(
      `SELECT COUNT(*) FILTER (WHERE ${sqlPuedeEliminarAlDarDeBaja("c")})::int AS a_borrar,
              COUNT(*) FILTER (WHERE NOT ${sqlPuedeEliminarAlDarDeBaja("c")})::int AS a_custodia
       FROM campanas c
       WHERE c.creator_id = $1 AND c.custodia_root_en IS NULL`,
      [usuarioId]
    ),
    obtenerRangoDeCuenta(usuarioId),
  ]);

  const a = aportes.rows[0];
  return {
    aportes: {
      total: a?.total ?? 0,
      campanas: a?.campanas ?? 0,
      utilizados: a?.utilizados ?? 0,
      aceptadosSinUso: a?.aceptados_sin_uso ?? 0,
      pendientes: a?.pendientes ?? 0,
      rechazados: a?.rechazados ?? 0,
    },
    campanasPropias: {
      aBorrar: campanas.rows[0]?.a_borrar ?? 0,
      aCustodia: campanas.rows[0]?.a_custodia ?? 0,
    },
    gamificacion,
  };
}

/* ── 1. Pedir la baja ──────────────────────────────────────────────────────── */

export type BajaSolicitada = {
  efectivaEn: Date;
  campanasBorrables: number;
  campanasEnCustodia: number;
};

export async function solicitarBaja(usuarioId: number, destino: DestinoDeAportes): Promise<BajaSolicitada> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const usuario = await client.query<{ baja_efectiva_en: Date }>(
      `UPDATE usuarios
       SET baja_solicitada_en = NOW(),
           baja_efectiva_en = NOW() + make_interval(mins => $2),
           baja_destino_aportes = $3,
           updated_at = NOW()
       WHERE id = $1 AND eliminada_en IS NULL
       RETURNING baja_efectiva_en`,
      [usuarioId, MINUTOS_DE_GRACIA, destino]
    );
    if (usuario.rowCount === 0) throw new Error(`La cuenta ${usuarioId} no existe o ya fue eliminada`);

    const resumenCampanas = await client.query<{ a_borrar: number; a_custodia: number }>(
      `SELECT COUNT(*) FILTER (WHERE ${sqlPuedeEliminarAlDarDeBaja("c")})::int AS a_borrar,
              COUNT(*) FILTER (WHERE NOT ${sqlPuedeEliminarAlDarDeBaja("c")})::int AS a_custodia
       FROM campanas c
       WHERE c.creator_id = $1 AND c.custodia_root_en IS NULL`,
      [usuarioId],
    );

    // Ninguna sesión abierta: volver a entrar es lo que cancela la baja.
    await client.query(`DELETE FROM sessions WHERE usuario_id = $1`, [usuarioId]);

    await client.query("COMMIT");

    const resultado = {
      efectivaEn: new Date(usuario.rows[0].baja_efectiva_en),
      campanasBorrables: resumenCampanas.rows[0]?.a_borrar ?? 0,
      campanasEnCustodia: resumenCampanas.rows[0]?.a_custodia ?? 0,
    };
    await registrarAuditoria({
      actor: { tipo: "usuario", id: usuarioId },
      accion: "usuario.baja_solicitar",
      objetivo: { tipo: "usuario", id: usuarioId },
      detalle: { destino, ...resultado, efectivaEn: resultado.efectivaEn.toISOString() },
    });
    return resultado;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/* ── 2. Cancelarla al iniciar sesión ───────────────────────────────────────── */

/** Si la cuenta tenía una baja en curso, la cancela. Devuelve true si había una. */
export async function cancelarBajaSiPendiente(usuarioId: number): Promise<boolean> {
  const result = await pool.query(
    `UPDATE usuarios
     SET baja_solicitada_en = NULL, baja_efectiva_en = NULL, baja_destino_aportes = NULL, updated_at = NOW()
     WHERE id = $1 AND baja_solicitada_en IS NOT NULL AND eliminada_en IS NULL`,
    [usuarioId]
  );
  if (!result.rowCount) return false;

  await registrarAuditoria({
    actor: { tipo: "usuario", id: usuarioId },
    accion: "usuario.baja_cancelar",
    objetivo: { tipo: "usuario", id: usuarioId },
  });
  return true;
}

/* ── 3. Borrado definitivo al vencer el plazo ──────────────────────────────── */

export async function ejecutarBajasVencidas(): Promise<void> {
  const vencidas = await pool.query<{ id: number }>(
    `SELECT id FROM usuarios
     WHERE baja_efectiva_en <= NOW() AND eliminada_en IS NULL
     ORDER BY baja_efectiva_en`
  );
  for (const { id } of vencidas.rows) {
    try {
      await ejecutarBaja(id);
    } catch (error) {
      // Una cuenta con problemas no detiene las demás; se reintenta en la siguiente vuelta.
      console.error(`No se pudo completar la baja de la cuenta ${id}`, error);
    }
  }
}

async function ejecutarBaja(usuarioId: number): Promise<void> {
  const client = await pool.connect();
  const archivosABorrar: string[] = [];
  let destino: DestinoDeAportes;
  let aportesBorrados = 0;
  let aportesConservados = 0;
  let campanasBorradas = 0;
  let campanasEnCustodia = 0;
  const campanasEliminadas: { id: number; nombre: string; participantes: number[] }[] = [];
  let campanasConSupervisorAnterior: { id: number; name: string; supervisor_id: number | null }[] = [];

  try {
    await client.query("BEGIN");

    // Se vuelve a revisar con la fila bloqueada: si inició sesión justo ahora, ya no aplica.
    const usuario = await client.query<{ baja_destino_aportes: DestinoDeAportes; avatar_foto: string | null }>(
      `SELECT baja_destino_aportes, avatar_foto FROM usuarios
       WHERE id = $1 AND baja_efectiva_en <= NOW() AND eliminada_en IS NULL
       FOR UPDATE`,
      [usuarioId]
    );
    if (usuario.rowCount === 0) {
      await client.query("ROLLBACK");
      return;
    }
    destino = usuario.rows[0].baja_destino_aportes ?? "anonimizar";
    // La foto de perfil es un dato personal: se borra siempre.
    if (usuario.rows[0].avatar_foto) archivosABorrar.push(usuario.rows[0].avatar_foto);

    const eliminables = await client.query<{ id: number; name: string; banner_path: string | null }>(
      `SELECT c.id, c.name, c.banner_path
         FROM campanas c
        WHERE c.creator_id = $1 AND ${sqlPuedeEliminarAlDarDeBaja("c")}
        FOR UPDATE`,
      [usuarioId],
    );
    const idsEliminables = eliminables.rows.map((campana) => Number(campana.id));
    if (idsEliminables.length > 0) {
      const datosDeEliminacion = await client.query<{
        campaign_id: number;
        participantes: number[] | null;
        rutas: string[] | null;
      }>(
        `SELECT a.campaign_id,
                array_agg(DISTINCT a.user_id) FILTER (WHERE a.user_id IS NOT NULL AND a.user_id <> $2) AS participantes,
                array_agg(DISTINCT ar.ruta) FILTER (WHERE ar.ruta IS NOT NULL AND ar.ruta <> '' AND ar.borrado_en IS NULL) AS rutas
           FROM aportes a
           LEFT JOIN archivos ar ON ar.id = a.archivo_id
          WHERE a.campaign_id = ANY($1::int[])
          GROUP BY a.campaign_id`,
        [idsEliminables, usuarioId],
      );
      const datosPorCampana = new Map(datosDeEliminacion.rows.map((fila) => [Number(fila.campaign_id), fila]));
      const borradas = await client.query<{ id: number }>(
        `DELETE FROM campanas c
          WHERE c.id = ANY($1::int[]) AND c.creator_id = $2
            AND ${sqlPuedeEliminarAlDarDeBaja("c")}
          RETURNING c.id`,
        [idsEliminables, usuarioId],
      );
      const idsBorradas = new Set(borradas.rows.map((fila) => Number(fila.id)));
      campanasBorradas = idsBorradas.size;
      for (const campana of eliminables.rows) {
        const campanaId = Number(campana.id);
        if (!idsBorradas.has(campanaId)) continue;
        const datos = datosPorCampana.get(campanaId);
        if (campana.banner_path) archivosABorrar.push(campana.banner_path);
        if (datos?.rutas) archivosABorrar.push(...datos.rutas);
        campanasEliminadas.push({
          id: campanaId,
          nombre: campana.name,
          participantes: (datos?.participantes ?? []).map(Number),
        });
      }
    }

    if (destino === "eliminar") {
      // Todo menos lo ya utilizado (aceptado en una campaña finalizada).
      const borrados = await client.query<{ campaign_id: number; file_path: string | null; archivo_borrado_en: Date | null }>(
        `DELETE FROM aportes a
         USING campanas c
         WHERE c.id = a.campaign_id
           AND a.user_id = $1
           AND NOT (a.status = 'aceptado' AND ${sqlDatosPublicados("c")})
         -- El trigger borra su fila de archivos al final de la sentencia; aquí todavía se lee.
         RETURNING a.campaign_id,
                   (SELECT ar.ruta FROM archivos ar WHERE ar.id = a.archivo_id) AS file_path,
                   (SELECT ar.borrado_en FROM archivos ar WHERE ar.id = a.archivo_id) AS archivo_borrado_en`,
        [usuarioId]
      );
      aportesBorrados = borrados.rowCount ?? 0;
      for (const fila of borrados.rows) {
        if (fila.file_path && !fila.archivo_borrado_en) archivosABorrar.push(fila.file_path);
      }
      const campanasAfectadas = [...new Set(borrados.rows.map((fila) => fila.campaign_id))].sort((x, y) => x - y);
      for (const campaignId of campanasAfectadas) {
        await recalcularContadores(campaignId, client);
      }
    }

    // Lo que queda. user_id se conserva (apunta a la fila vacía): así sigue contando como
    // el mismo participante y no se confunde con un aporte anónimo por enlace (user_id NULL).
    const conservados = await client.query(
      destino === "autoria"
        ? `UPDATE aportes SET participant_email = NULL WHERE user_id = $1`
        : `UPDATE aportes SET participant_name = $2, participant_email = NULL WHERE user_id = $1`,
      destino === "autoria" ? [usuarioId] : [usuarioId, NOMBRE_ANONIMO]
    );
    aportesConservados = conservados.rowCount ?? 0;
    // El registro de los que borró él mismo (aportes_eliminados, 2026-12-06) sigue la misma regla: sin su autoría,
    // ni su nombre ni lo que escribió.
    if (destino !== "autoria") {
      await client.query(
        `UPDATE aportes_eliminados SET participante = $2, resumen = NULL,
           contenido = contenido - 'participant_name' - 'participant_email' - 'user_id' - 'description'
         WHERE usuario_id = $1`,
        [usuarioId, NOMBRE_ANONIMO]
      );
    }

    const supervisadas = await client.query<{ id: number; name: string; supervisor_id: number | null }>(
      `SELECT id, name, supervisor_id
         FROM campanas
        WHERE creator_id = $1 AND custodia_root_en IS NULL
        FOR UPDATE`,
      [usuarioId],
    );
    campanasConSupervisorAnterior = supervisadas.rows;
    const enCustodia = await client.query(
      `UPDATE campanas c
          SET creator_original_id = COALESCE(c.creator_original_id, c.creator_id),
              status = CASE WHEN c.status = 'activa' THEN 'pausada' ELSE c.status END,
              pausa_por = CASE WHEN c.status = 'activa' THEN 'custodia' ELSE c.pausa_por END,
              pausa_motivo = CASE WHEN c.status = 'activa' THEN 'Campaña pausada por la baja de su creador y transferida al SuperUsuario.' ELSE c.pausa_motivo END,
              pausada_en = CASE WHEN c.status = 'activa' THEN NOW() ELSE c.pausada_en END,
              custodia_root_en = NOW(),
              custodia_root_motivo = 'Cuenta eliminada; campaña conservada para reasignación por el SuperUsuario.',
              supervisor_id = NULL,
              supervisado_por_root = TRUE,
              ajustes_en = NULL,
              updated_at = NOW()
        WHERE c.creator_id = $1 AND c.custodia_root_en IS NULL
        RETURNING c.id`,
      [usuarioId],
    );
    campanasEnCustodia = enCustodia.rowCount ?? 0;

    await client.query(`DELETE FROM notificaciones WHERE usuario_id = $1`, [usuarioId]);
    await client.query(`DELETE FROM push_suscripciones WHERE usuario_id = $1`, [usuarioId]);
    // Dónde estuvo (2026-10-31): estado y municipio detectados por GPS y sus avisos.
    await client.query(`DELETE FROM usuario_zona_detectada WHERE usuario_id = $1`, [usuarioId]);
    await client.query(`DELETE FROM usuario_avisos_de_zona WHERE usuario_id = $1`, [usuarioId]);
    await client.query(`DELETE FROM campanas_guardadas WHERE usuario_id = $1`, [usuarioId]);
    await client.query(`DELETE FROM sessions WHERE usuario_id = $1`, [usuarioId]);
    // Las campañas conservadas en custodia quedan sin el nombre de esta cuenta. Si fue el autor original de
    // una campaña ya transferida, se anonimiza la autoría sin reemplazar al responsable asignado.
    await client.query(
      `UPDATE campanas SET creator_name = $2
        WHERE (creator_id = $1 AND creator_assigned_root_at IS NULL) OR creator_original_id = $1`,
      [usuarioId, NOMBRE_CUENTA_ELIMINADA],
    );
    // Campañas que había tomado para supervisar y siguen sin dictamen: vuelven a la fila.
    await client.query(
      `UPDATE campanas SET supervisor_id = NULL, updated_at = NOW()
       WHERE supervisor_id = $1 AND status IN ('borrador', 'en_revision', 'rechazada')`,
      [usuarioId]
    );

    // Gamificación (RF-GAM-60; A2, 2026-11-13): se borra el perfil y el registro de EXP queda anónimo.
    await borrarPerfilDeGamificacion(client, usuarioId);
    // La fila queda vacía. El correo cambia a uno inválido y único: el original queda
    // libre para registrar una cuenta nueva. Sin contraseña ni Google, nadie puede entrar.
    await client.query(
      `UPDATE usuarios
       SET nombre = $2, apellidos = '', email = 'eliminada-' || id || '@cuenta.invalid',
           password_hash = NULL, google_id = NULL, email_verificado = false,
           state = NULL, city = NULL, specialty = NULL, intereses = '[]'::jsonb,
           xp_total = 0, level = 1, streak_days = 0, avatar = NULL, avatar_foto = NULL,
           failed_login_attempts = 0, locked_until = NULL,
           eliminada_en = NOW(), updated_at = NOW()
       WHERE id = $1`,
      [usuarioId, NOMBRE_CUENTA_ELIMINADA]
    );
    await client.query(`DELETE FROM codigos_usuario WHERE usuario_id = $1`, [usuarioId]);
    // Solo queda "usuario" (tabla usuario_roles, 2026-10-30).
    await client.query(`DELETE FROM usuario_roles WHERE usuario_id = $1 AND rol <> 'usuario'`, [usuarioId]);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }

  await retirarComoRevisorDeTodasLasCampanas(usuarioId);

  for (const campana of campanasConSupervisorAnterior) {
    const supervisorId = campana.supervisor_id == null ? null : Number(campana.supervisor_id);
    if (supervisorId == null || supervisorId === usuarioId) continue;
    await notificar({
      usuarioId: supervisorId,
      tipo: "supervision_cambiada",
      titulo: "Ya no supervisas una campaña",
      mensaje: `«${campana.name}» pasó a la custodia del SuperUsuario porque se eliminó la cuenta de su creador.`,
      campanaId: Number(campana.id),
      enlace: `/campanas/${campana.id}`,
    });
  }

  for (const campana of campanasEliminadas) {
    for (const participanteId of campana.participantes) {
      await notificar({
        usuarioId: participanteId,
        tipo: "campana_eliminada",
        titulo: "Se eliminó una campaña en la que aportaste",
        mensaje: `La cuenta de quien organizaba «${campana.nombre}» se eliminó. Tus aportes en ella se borraron.`,
      }).catch((error) => console.error(`No se pudo avisar al participante ${participanteId} de la campaña ${campana.id}`, error));
    }
  }

  for (const archivo of new Set(archivosABorrar)) {
    await borrarArchivo(archivo).catch((error) => {
      console.error(`No se pudo borrar de MinIO ${archivo} (baja de la cuenta ${usuarioId})`, error);
    });
  }

  await registrarAuditoria({
    actor: { tipo: "usuario", id: usuarioId },
    accion: "usuario.baja_ejecutar",
    objetivo: { tipo: "usuario", id: usuarioId },
    detalle: { destino, aportesBorrados, aportesConservados, campanasBorradas, campanasEnCustodia },
    guardarIp: false,
  });
}
