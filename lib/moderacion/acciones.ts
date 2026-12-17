"use server";

// Server actions de la moderación (2026-10-13): aplicarSancion (aviso, suspensión o baneo), restaurarAcceso,
// descartarReportes y quitarBloqueoDeDispositivo. Las usa quien modera desde dos zonas con las mismas
// pantallas (components/moderacion): el SuperUsuario en modo supervisor (/supervisar) y un usuario con
// rol de supervisor (/supervision). Antes eran del panel del SuperUsuario (/usuarios/sanciones, /reportes).
// Cada una recibe la zona y comprueba la sesión que le toca (lib/moderacion/moderador.ts); un supervisor
// no se modera a sí mismo. Registran en audit_log a nombre de quien modera y avisan a la persona.
// Desde el 2026-11-24, las sanciones importantes fuera de reportes recibidos van como reporte de supervisor al
// SuperUsuario (lib/tickets). Desde el 2026-12-17, el supervisor también aplica directamente sanciones desde los
// aportes de sus campañas asignadas y al resolver un reporte recibido; el SuperUsuario puede intervenir después.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { pool } from "@/lib/db";
import { registrarAuditoria } from "@/lib/auditoria";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { sqlSancionDelSupervisor, type TipoDeSancion } from "@/lib/usuarios/directorio";
import { quitarDeListaNegra } from "@/lib/usuarios/lista-negra";
import {
  avisarSancion,
  detalleDeAuditoria,
  errorDeSancionPedida,
  sancionarEnTransaccion,
  type SancionAplicada,
} from "@/lib/moderacion/sancionar";
import { leerClaveDeReportes } from "@/lib/reportes/motivos";
import { sqlDeClave, supervisorPuedeVerClaveDeReportes } from "@/lib/reportes/reportes";
import { sqlReporteVisibleParaSupervisor } from "@/lib/reportes/alcance";
import { restaurarBloqueoGlobal } from "@/lib/aportes/sanciones-anonimas";
import { recalcularContadores } from "@/lib/aportes/comun";
import { restaurarAportePorReporteDescartado } from "@/lib/gamificacion/recompensas";
import { actualizarMisiones } from "@/lib/gamificacion/misiones";
import { actorDeModerador, cuentaDelModerador, firmaDeModerador, moderadorDe } from "@/lib/moderacion/moderador";
import { rutasDeModeracion, type ZonaDeModeracion } from "@/lib/moderacion/rutas";
import { reportesAdmitenIntervencion } from "@/lib/moderacion/reglas-intervencion";
import { crearTicketDeSancion, registrarTicketCreado, requiereTicket } from "@/lib/tickets/crear";
import { AVISOS_PARA_BANEO } from "@/lib/usuarios/escala-de-avisos";

export type ResultadoDeAccion = { ok: true } | { ok: false; error: string };

/** Largo máximo de la nota con la que se descartan reportes. */
const MAXIMO_NOTA = 500;

const NO_AUTORIZADO: ResultadoDeAccion = { ok: false, error: "No autorizado." };
const A_SI_MISMO: ResultadoDeAccion = { ok: false, error: "No puedes moderar tu propia cuenta." };

/** Las dos zonas muestran lo mismo, y el directorio del panel muestra el estado de la cuenta. */
function revalidarModeracion() {
  revalidatePath("/sistema/campanas", "layout");
  // Los reportes de campañas y aportes del SuperUsuario están en Reportes de conducta (2026-12-14).
  revalidatePath("/reportes-y-apelaciones");
  revalidatePath("/supervision", "layout");
  revalidatePath("/usuarios", "layout");
  revalidatePath("/sanciones", "layout");
}

/**
 * Aviso, suspensión directa (2026-10-16) o baneo inmediato. Las reglas están en
 * lib/moderacion/sancionar.ts (la escala de avisos, los días de la suspensión, la lista negra). Con
 * `reportes` resuelve en la misma transacción los reportes pendientes de esa clave. Un contexto
 * `campanaId` valida que el objetivo haya aportado en una campaña supervisada; `campanaCreadorId`
 * valida que sea su creador. Ambas sanciones directas omiten el ticket de aprobación.
 */
export async function aplicarSancion(
  zona: ZonaDeModeracion,
  usuarioId: string,
  datos: {
    tipo: TipoDeSancion;
    detalle: string;
    /** Solo con SUSPENSION_TEMPORAL: 2 o 7. */
    dias?: number;
    /** Clave de los reportes que se confirman ("campana-116" o "aporte-55"). */
    reportes?: string;
    /** Contexto de una sanción directa iniciada desde los aportes de una campaña supervisada. */
    campanaId?: string;
    /** Contexto de una sanción directa al creador de una campaña supervisada. */
    campanaCreadorId?: string;
    /** Aporte específico desde cuyo detalle se inició la sanción directa. */
    aporteId?: string;
  },
): Promise<ResultadoDeAccion> {
  const moderador = await moderadorDe(zona);
  if (!moderador) return NO_AUTORIZADO;

  const numericId = Number(usuarioId);
  if (!Number.isInteger(numericId)) {
    return { ok: false, error: "ID de usuario inválido." };
  }
  if (cuentaDelModerador(moderador) === numericId) return A_SI_MISMO;

  // Una server action se puede invocar con cualquier dato: no basta con que
  // el formulario solo ofrezca estas opciones (sancionarEnTransaccion vuelve a validar).
  const detalle = typeof datos.detalle === "string" ? datos.detalle.trim() : "";
  const pedida = { tipo: datos.tipo, dias: datos.dias };
  const errorDePedida = errorDeSancionPedida(pedida, detalle);
  if (errorDePedida) return { ok: false, error: errorDePedida };
  const clave = datos.reportes === undefined ? null : leerClaveDeReportes(datos.reportes);
  if (datos.reportes !== undefined && !clave) {
    return { ok: false, error: "Reportes inválidos." };
  }
  const campanaId = datos.campanaId === undefined ? null : /^[1-9]\d{0,8}$/.test(datos.campanaId) ? Number(datos.campanaId) : NaN;
  const campanaCreadorId =
    datos.campanaCreadorId === undefined
      ? null
      : /^[1-9]\d{0,8}$/.test(datos.campanaCreadorId)
        ? Number(datos.campanaCreadorId)
        : NaN;
  const aporteId = datos.aporteId === undefined ? null : /^[1-9]\d{0,8}$/.test(datos.aporteId) ? Number(datos.aporteId) : NaN;
  if (
    (campanaId !== null && !Number.isSafeInteger(campanaId)) ||
    (campanaCreadorId !== null && !Number.isSafeInteger(campanaCreadorId)) ||
    (campanaId !== null && campanaCreadorId !== null) ||
    (aporteId !== null && (!Number.isSafeInteger(aporteId) || campanaId === null)) ||
    ((campanaId !== null || campanaCreadorId !== null) &&
      (zona !== "supervision" || moderador.tipo !== "usuario" || clave))
  ) {
    return { ok: false, error: "Contexto de sanción inválido." };
  }
  const supervisorIdDeCampana = moderador.tipo === "usuario" ? moderador.usuarioId : null;
  if ((campanaId !== null || campanaCreadorId !== null) && supervisorIdDeCampana === null) return NO_AUTORIZADO;
  if (clave && !(await supervisorPuedeVerClaveDeReportes(clave, cuentaDelModerador(moderador)))) {
    return NO_AUTORIZADO;
  }

  let reportesResueltos: number[] = [];
  let sancion: SancionAplicada;
  let ticketId: number | null = null;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    if (campanaId !== null) {
      const campana = await client.query(
        `SELECT id FROM campanas
         WHERE id = $1 AND supervisor_id = $2 AND status IN ('activa', 'pausada', 'finalizada')
         FOR NO KEY UPDATE`,
        [campanaId, supervisorIdDeCampana],
      );
      if (campana.rowCount === 0) {
        await client.query("ROLLBACK");
        client.release();
        return NO_AUTORIZADO;
      }

      const aporte = await client.query(
        `SELECT id FROM aportes
         WHERE campaign_id = $1 AND user_id = $2 AND ($3::int IS NULL OR id = $3)
         LIMIT 1`,
        [campanaId, numericId, aporteId],
      );
      if (aporte.rowCount === 0) {
        await client.query("ROLLBACK");
        client.release();
        return { ok: false, error: "Esta persona no aportó a la campaña indicada." };
      }
    } else if (campanaCreadorId !== null) {
      const campana = await client.query(
        `SELECT id FROM campanas
         WHERE id = $1 AND supervisor_id = $2 AND creator_id = $3
           AND status <> 'borrador' AND custodia_root_en IS NULL
         FOR NO KEY UPDATE`,
        [campanaCreadorId, supervisorIdDeCampana, numericId],
      );
      if (campana.rowCount === 0) {
        await client.query("ROLLBACK");
        client.release();
        return NO_AUTORIZADO;
      }
    }

    // Las sanciones importantes van al SuperUsuario, salvo al resolver reportes o desde un contexto
    // directo validado dentro de esta transacción.
    if (
      moderador.tipo === "usuario" &&
      (await requiereTicket(
        client,
        numericId,
        pedida,
        Boolean(clave),
        campanaId !== null || campanaCreadorId !== null,
      ))
    ) {
      const t = await crearTicketDeSancion(client, {
        supervisorId: moderador.usuarioId,
        usuarioId: numericId,
        pedida,
        detalle,
        ...(clave && datos.reportes ? { reportes: { clave, texto: datos.reportes } } : {}),
      });
      if (!t.ok) {
        await client.query("ROLLBACK");
        client.release();
        return { ok: false, error: t.error };
      }
      ticketId = t.ticketId;
      await client.query("COMMIT");
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    client.release();
    console.error("Error validando el contexto o preparando la sanción", error);
    return { ok: false, error: "No se pudo validar o preparar la sanción." };
  }
  if (ticketId !== null) {
    client.release();
    await registrarTicketCreado(cuentaDelModerador(moderador) ?? 0, ticketId, {
      tipo: "sancion",
      usuario: numericId,
      sancion: pedida.tipo,
      ...(pedida.dias ? { dias: pedida.dias } : {}),
      zona,
      ...(datos.reportes ? { reportes: datos.reportes } : {}),
    });
    revalidarModeracion();
    revalidatePath("/reportes-y-apelaciones");
    redirect(`${rutasDeModeracion(zona).sanciones}?ticket=enviado`);
  }

  try {
    const r = await sancionarEnTransaccion(client, {
      usuarioId: numericId,
      pedida,
      detalle,
      firma: firmaDeModerador(moderador),
    });
    if (!r.ok) {
      await client.query("ROLLBACK");
      return { ok: false, error: r.error };
    }
    sancion = r.sancion;

    // Confirmar reportes: los pendientes de esa clave contra esta persona quedan resueltos con esta
    // sanción. Si otro moderador ya los resolvió, no se sanciona dos veces por lo mismo.
    if (clave) {
      const resueltos = await client.query<{ id: number }>(
        `UPDATE reportes
         SET estado = 'sancionado', sancion_id = $3, nota_de_resolucion = $4, resuelto_en = NOW()
         WHERE ${sqlDeClave(clave)} AND reportado_id = $2 AND estado = 'pendiente' AND ticket_id IS NULL
           AND EXISTS (
             SELECT 1 FROM campanas c
             WHERE c.id = reportes.campana_id AND ${sqlReporteVisibleParaSupervisor("reportes", "c", "$5")}
           )
         RETURNING id`,
        [clave.id, numericId, sancion.sancionId, detalle, cuentaDelModerador(moderador)],
      );
      if (resueltos.rowCount === 0) {
        await client.query("ROLLBACK");
        return { ok: false, error: "Esos reportes ya se resolvieron o esperan la decisión del SuperUsuario." };
      }
      reportesResueltos = resueltos.rows.map((row) => row.id);
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Error aplicando sanción", error);
    return { ok: false, error: "No se pudo aplicar la sanción." };
  } finally {
    client.release();
  }

  await registrarAuditoria({
    actor: actorDeModerador(moderador),
    accion: "sancion.aplicar",
    objetivo: { tipo: "usuario", id: numericId },
    detalle: {
      ...detalleDeAuditoria(sancion, detalle),
      zona,
      ...(clave ? { reportes: reportesResueltos, clave: datos.reportes } : {}),
      ...(campanaId !== null ? { campana: campanaId, ...(aporteId !== null ? { aporte: aporteId } : {}) } : {}),
      ...(campanaCreadorId !== null ? { campana: campanaCreadorId, objetivo: "creador" } : {}),
    },
  });

  await avisarSancion(numericId, sancion, detalle);

  revalidarModeracion();
  redirect(rutasDeModeracion(zona).sanciones);
}

/** Levanta una suspensión o un baneo (un aviso no se restaura). Restaurar un baneo saca el correo de la lista negra. */
export async function restaurarAcceso(zona: ZonaDeModeracion, sancionId: string): Promise<ResultadoDeAccion> {
  const moderador = await moderadorDe(zona);
  if (!moderador) return NO_AUTORIZADO;

  const numericId = Number(sancionId);
  if (!Number.isInteger(numericId)) {
    return { ok: false, error: "ID de sanción inválido." };
  }

  try {
    // El contador de strikes NO se reinicia: se conserva para la escala de
    // penalización, así que esto solo cambia el estado de la cuenta.
    // $2: la cuenta del supervisor que modera, que no levanta sus propias sanciones y solo restaura las
    // que ve en su lista (2026-11-12, sqlSancionDelSupervisor); el SuperUsuario ($2 NULL), cualquiera.
    const result = await pool.query<{ usuario_id: number; tipo: string }>(
      `UPDATE sanciones SET activa = false, restaurada_en = NOW()
       -- Un aviso (STRIKE) no se restaura: cuenta para la escala para siempre.
       WHERE id = $1 AND activa = true AND tipo <> 'STRIKE'
         AND ($2::int IS NULL OR usuario_id <> $2)
         AND ${sqlSancionDelSupervisor("sanciones", "$2")}
       RETURNING usuario_id, tipo`,
      [numericId, cuentaDelModerador(moderador)],
    );
    if (result.rowCount === 0) {
      return { ok: false, error: "La sanción no existe o ya fue restaurada." };
    }

    // Restaurar un baneo saca su correo de la lista negra.
    if (result.rows[0].tipo === "BANEO_DE_CAMPANA") await quitarDeListaNegra(numericId);

    await registrarAuditoria({
      actor: actorDeModerador(moderador),
      accion: "sancion.restaurar",
      objetivo: { tipo: "usuario", id: result.rows[0].usuario_id },
      detalle: { sancionId: numericId, tipo: result.rows[0].tipo, zona },
    });
    await notificar({
      usuarioId: result.rows[0].usuario_id,
      tipo: "sancion_restaurada",
      titulo: "Recuperaste el acceso a tu cuenta",
      mensaje: "La administración levantó la sanción de tu cuenta. Ya puedes volver a participar.",
      // "Ver" lleva a su cuenta (2026-11-07, a pedido del usuario).
      enlace: "/cuenta",
      metadata: { sancionId: numericId, tipo: result.rows[0].tipo },
    });
  } catch (error) {
    console.error("Error restaurando acceso", error);
    return { ok: false, error: "No se pudo restaurar el acceso." };
  }

  revalidarModeracion();
  return { ok: true };
}

/**
 * El SuperUsuario sustituye una sanción de supervisor aplicada al resolver reportes. La sanción anterior
 * queda anulada en el historial; sus reportes quedan ligados a la nueva decisión.
 */
export async function intervenirEnSancionDeReporte(
  sancionId: string,
  datos: { tipo: TipoDeSancion; detalle: string; dias?: number },
): Promise<ResultadoDeAccion> {
  const moderador = await moderadorDe("supervisar");
  if (!moderador || moderador.tipo !== "root") return NO_AUTORIZADO;

  const id = Number(sancionId);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "ID de sanción inválido." };

  const detalle = typeof datos.detalle === "string" ? datos.detalle.trim() : "";
  const pedida = { tipo: datos.tipo, dias: datos.dias };
  const errorDePedida = errorDeSancionPedida(pedida, detalle);
  if (errorDePedida) return { ok: false, error: errorDePedida };

  const client = await pool.connect();
  let nueva: SancionAplicada | null = null;
  let usuarioId = 0;
  let reportes: { id: number; tipo: "campana" | "aporte"; campana_id: number; aporte_id: number | null }[] = [];
  let seLevantoBloqueo = false;

  try {
    await client.query("BEGIN");
    const anterior = await client.query<{
      id: number;
      usuario_id: number;
      tipo: TipoDeSancion;
      detalle: string;
      aplicada_por: string;
      anulada_en: Date | null;
      apelacion_pendiente: boolean;
    }>(
      `SELECT s.id, s.usuario_id, s.tipo, s.detalle, s.aplicada_por, s.anulada_en,
              EXISTS (SELECT 1 FROM apelaciones a WHERE a.sancion_id = s.id AND a.estado = 'pendiente') AS apelacion_pendiente
       FROM sanciones s
       WHERE s.id = $1
       FOR UPDATE`,
      [id],
    );
    const original = anterior.rows[0];
    if (!original || original.anulada_en || !original.aplicada_por.startsWith("Supervisor:")) {
      await client.query("ROLLBACK");
      return { ok: false, error: "La sanción no es intervenible o ya fue sustituida." };
    }
    const apelacionPendiente = await client.query<{ pendiente: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM apelaciones WHERE sancion_id = $1 AND estado = 'pendiente'
       ) AS pendiente`,
      [id],
    );
    if (original.apelacion_pendiente || apelacionPendiente.rows[0]?.pendiente) {
      await client.query("ROLLBACK");
      return { ok: false, error: "No se puede intervenir una sanción con una apelación pendiente." };
    }

    const bloqueo = await client.query<{ vigente: boolean }>(
      `SELECT activa AND (
         tipo = 'BANEO_DE_CAMPANA' OR
         (tipo = 'SUSPENSION_TEMPORAL' AND aplicada_en + (COALESCE(dias, 0) || ' days')::interval > NOW())
       ) AS vigente
       FROM sanciones WHERE id = $1`,
      [id],
    );
    const bloqueVigente = Boolean(bloqueo.rows[0]?.vigente);
    if (!bloqueVigente && original.tipo !== "STRIKE") {
      await client.query("ROLLBACK");
      return { ok: false, error: "La sanción ya no está vigente." };
    }

    const reportesDelCaso = await client.query<{
      id: number;
      tipo: "campana" | "aporte";
      campana_id: number;
      aporte_id: number | null;
      origen: string;
      estado: string;
    }>(
      `SELECT id, tipo, campana_id, aporte_id, origen, estado
       FROM reportes
       WHERE sancion_id = $1
       ORDER BY id
       FOR UPDATE`,
      [id],
    );
    if (reportesDelCaso.rowCount === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "La sanción ya no tiene reportes resueltos que se puedan intervenir." };
    }
    if (!reportesAdmitenIntervencion(reportesDelCaso.rows)) {
      await client.query("ROLLBACK");
      return {
        ok: false,
        error: "Solo se pueden intervenir sanciones de reportes recibidos, resueltos y ligados a un mismo caso.",
      };
    }

    usuarioId = original.usuario_id;
    reportes = reportesDelCaso.rows;

    const usuario = await client.query(`SELECT id FROM usuarios WHERE id = $1 FOR UPDATE`, [usuarioId]);
    if (!usuario.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, error: "La cuenta ya no existe." };
    }

    const anulada = await client.query(
      `UPDATE sanciones SET anulada_en = NOW(), activa = false,
         restaurada_en = CASE WHEN tipo <> 'STRIKE' THEN NOW() ELSE restaurada_en END
       WHERE id = $1 AND anulada_en IS NULL
       RETURNING id`,
      [id],
    );
    if (!anulada.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, error: "La sanción cambió antes de poder intervenirla." };
    }

    let baneoAnteriorAnulado: number | null = null;
    if (original.tipo === "STRIKE") {
      const bloqueosDelAviso = await client.query<{ id: number; tipo: "SUSPENSION_TEMPORAL" | "BANEO_DE_CAMPANA" }>(
        `SELECT bloqueo.id, bloqueo.tipo
         FROM sanciones aviso
         JOIN sanciones bloqueo
           ON bloqueo.usuario_id = aviso.usuario_id
          AND bloqueo.aplicada_en = aviso.aplicada_en
          AND bloqueo.id <> aviso.id
         WHERE aviso.id = $1 AND bloqueo.aplicada_por = 'Automático'
           AND bloqueo.tipo IN ('SUSPENSION_TEMPORAL', 'BANEO_DE_CAMPANA') AND bloqueo.activa = true
         FOR UPDATE OF bloqueo`,
        [id],
      );
      const avisosRestantes = await client.query<{ cantidad: number }>(
        `SELECT COUNT(*)::int AS cantidad FROM sanciones
         WHERE usuario_id = $1 AND tipo = 'STRIKE' AND anulada_en IS NULL`,
        [usuarioId],
      );
      for (const bloqueo of bloqueosDelAviso.rows) {
        if (bloqueo.tipo === "BANEO_DE_CAMPANA" && avisosRestantes.rows[0].cantidad >= AVISOS_PARA_BANEO) continue;
        const levantado = await client.query(
          `UPDATE sanciones SET activa = false, restaurada_en = NOW()
           WHERE id = $1 AND activa = true RETURNING id`,
          [bloqueo.id],
        );
        if (levantado.rowCount) {
          seLevantoBloqueo = true;
          if (bloqueo.tipo === "BANEO_DE_CAMPANA") baneoAnteriorAnulado = bloqueo.id;
        }
      }
    } else if (original.tipo === "BANEO_DE_CAMPANA") {
      baneoAnteriorAnulado = id;
      seLevantoBloqueo = true;
    } else {
      seLevantoBloqueo = true;
    }

    if (baneoAnteriorAnulado !== null) {
      const otroBaneo = await client.query<{ id: number; detalle: string }>(
        `SELECT id, detalle FROM sanciones
         WHERE usuario_id = $1 AND tipo = 'BANEO_DE_CAMPANA' AND activa = true
         ORDER BY aplicada_en DESC, id DESC LIMIT 1`,
        [usuarioId],
      );
      if (otroBaneo.rows[0]) {
        await client.query(
          `UPDATE lista_negra_correos SET usuario_id = $1, sancion_id = $2, motivo = $3
           WHERE usuario_id = $1 OR sancion_id = $4`,
          [usuarioId, otroBaneo.rows[0].id, otroBaneo.rows[0].detalle, baneoAnteriorAnulado],
        );
      } else {
        await client.query(`DELETE FROM lista_negra_correos WHERE sancion_id = $1 OR usuario_id = $2`, [
          baneoAnteriorAnulado,
          usuarioId,
        ]);
      }
    }

    const aplicada = await sancionarEnTransaccion(client, {
      usuarioId,
      pedida,
      detalle,
      firma: "SuperUsuario",
    });
    if (!aplicada.ok) {
      await client.query("ROLLBACK");
      return { ok: false, error: aplicada.error };
    }
    nueva = aplicada.sancion;

    const idsReportados = reportes.map((reporte) => reporte.id);
    const reasignados = await client.query(
      `UPDATE reportes SET sancion_id = $2, nota_de_resolucion = $3
       WHERE id = ANY($1::int[]) AND sancion_id = $4 AND estado = 'sancionado'
       RETURNING id`,
      [idsReportados, nueva.sancionId, detalle, id],
    );
    if (reasignados.rowCount !== idsReportados.length) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Los reportes cambiaron antes de poder guardar la intervención." };
    }

    const tipoDeReporte = reportes[0].tipo;
    const idDelCaso = tipoDeReporte === "campana" ? reportes[0].campana_id : reportes[0].aporte_id;
    const clave = idDelCaso === null ? null : `${tipoDeReporte}-${idDelCaso}`;
    await registrarAuditoria(
      {
        actor: { tipo: "superusuario" },
        accion: "sancion.aplicar",
        objetivo: { tipo: "usuario", id: usuarioId },
        detalle: {
          ...detalleDeAuditoria(nueva, detalle),
          zona: "supervisar",
          reportes: idsReportados,
          clave,
          intervencion: true,
        },
      },
      client,
    );
    await registrarAuditoria(
      {
        actor: { tipo: "superusuario" },
        accion: "sancion.sustituir",
        objetivo: { tipo: "sancion", id },
        detalle: {
          sancionAnteriorId: id,
          sancionNuevaId: nueva.sancionId,
          tipoAnterior: original.tipo,
          tipoNuevo: nueva.tipo,
          reportes: idsReportados,
          clave,
          motivoAnterior: original.detalle,
          motivoNuevo: detalle,
        },
      },
      client,
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Error interviniendo en sanción de reporte", error);
    return { ok: false, error: "No se pudo intervenir en la sanción." };
  } finally {
    client.release();
  }

  if (!nueva) return { ok: false, error: "No se pudo aplicar la nueva sanción." };
  await avisarSancion(usuarioId, nueva, detalle);

  if (seLevantoBloqueo) {
    const bloqueoActual = await pool.query<{ bloqueada: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM sanciones
         WHERE usuario_id = $1 AND activa = true AND (
           tipo = 'BANEO_DE_CAMPANA' OR
           (tipo = 'SUSPENSION_TEMPORAL' AND aplicada_en + (COALESCE(dias, 0) || ' days')::interval > NOW())
         )
       ) AS bloqueada`,
      [usuarioId],
    );
    if (!bloqueoActual.rows[0].bloqueada) {
      await notificar({
        usuarioId,
        tipo: "sancion_restaurada",
        titulo: "El SuperUsuario sustituyó la sanción y levantó el bloqueo",
        mensaje: "La sanción anterior quedó en el historial y fue sustituida por una nueva decisión. Ya puedes volver a entrar.",
        enlace: "/cuenta",
        metadata: { sancionAnteriorId: id, sancionId: nueva.sancionId, tipo: nueva.tipo },
      });
    }
  }

  revalidarModeracion();
  return { ok: true };
}

/**
 * Descarta todos los reportes pendientes de una campaña o de un aporte (`clave`: "campana-116" o
 * "aporte-55"): no ameritan aviso. Nota opcional. No cuenta para la escala de avisos. Confirmar un
 * reporte se hace con aplicarSancion desde .../sanciones/[usuarioId]?reportes=<clave>, que da el aviso
 * y marca los reportes como resueltos en la misma transacción.
 */
export async function descartarReportes(zona: ZonaDeModeracion, claveTexto: string, nota: string): Promise<ResultadoDeAccion> {
  const moderador = await moderadorDe(zona);
  if (!moderador) return NO_AUTORIZADO;

  const clave = leerClaveDeReportes(claveTexto);
  if (!clave) return { ok: false, error: "Reportes inválidos." };
  if (!(await supervisorPuedeVerClaveDeReportes(clave, cuentaDelModerador(moderador)))) {
    return NO_AUTORIZADO;
  }
  const texto = typeof nota === "string" ? nota.trim() : "";
  if (texto.length > MAXIMO_NOTA) return { ok: false, error: `La nota no puede pasar de ${MAXIMO_NOTA} caracteres.` };

  const client = await pool.connect();
  let misionRestaurada: { usuarioId: number; enviadoEn: string } | null = null;
  const aportesRestaurados: { usuarioId: number; campanaId: number; aporteId: number; estado: string }[] = [];
  try {
    await client.query("BEGIN");
    const caso = await client.query<{ campana_id: number }>(
      `SELECT campana_id FROM reportes WHERE ${sqlDeClave(clave)} LIMIT 1`, [clave.id],
    );
    if (caso.rows[0]) await client.query(`SELECT 1 FROM campanas WHERE id = $1 FOR NO KEY UPDATE`, [caso.rows[0].campana_id]);
    // $3: un supervisor no descarta los reportes contra él mismo (tampoco los ve en la bandeja).
    const { rows } = await client.query<{ id: number; tipo: string; origen: string; aporte_id: number | null; aporte_estado_anterior: Record<string, unknown> | null; campana_id: number }>(
      `UPDATE reportes
       SET estado = 'descartado', nota_de_resolucion = $2, resuelto_en = NOW()
       WHERE ${sqlDeClave(clave)} AND estado = 'pendiente' AND ticket_id IS NULL
         AND ($3::int IS NULL OR reportado_id IS DISTINCT FROM $3)
         AND EXISTS (
           SELECT 1 FROM campanas c
           WHERE c.id = reportes.campana_id AND ${sqlReporteVisibleParaSupervisor("reportes", "c", "$4")}
         )
       RETURNING id, tipo, origen, aporte_id, aporte_estado_anterior, campana_id`,
      [clave.id, texto || null, cuentaDelModerador(moderador), cuentaDelModerador(moderador)],
    );
    if (rows.length === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Ya no hay reportes pendientes aquí (o esperan la decisión del SuperUsuario)." };
    }

    for (const reporte of rows) {
      const anterior = reporte.aporte_estado_anterior;
      if (reporte.tipo !== "aporte" || reporte.origen !== "supervision" || !reporte.aporte_id || !anterior) continue;
      if (!["pendiente", "espera_final", "aceptado"].includes(String(anterior.status))) continue;
      // En una campaña finalizada el reporte ocultó la calificación sin cambiar el estado aceptado.
      if (anterior.status === "aceptado") {
        const vigente = await client.query(`UPDATE aportes SET calificacion = $2 WHERE id = $1 AND status = 'aceptado' RETURNING id`,
          [reporte.aporte_id, anterior.calificacion ?? null]);
        if (vigente.rowCount) continue;
      }
      const restaurado = await client.query<{ user_id: number | null; campaign_id: number }>(
        `UPDATE aportes SET status = $2, rejection_reason = $3, calificacion = $4,
           first_pass_by = $5, first_pass_by_user_id = $6, reviewed_at = $7,
           updated_at = NOW()
         WHERE id = $1 AND status = 'rechazado' AND rejection_reason LIKE 'Reportado:%'
         RETURNING user_id, campaign_id`,
        [reporte.aporte_id, anterior.status, anterior.rejection_reason ?? null, anterior.calificacion ?? null,
          anterior.first_pass_by ?? null, anterior.first_pass_by_user_id ?? null, anterior.reviewed_at ?? null],
      );
      if (!restaurado.rowCount) continue;
      if (restaurado.rows[0].user_id != null) aportesRestaurados.push({
        usuarioId: Number(restaurado.rows[0].user_id), campanaId: Number(restaurado.rows[0].campaign_id),
        aporteId: reporte.aporte_id, estado: String(anterior.status),
      });
      await recalcularContadores(reporte.campana_id, client);
      if (anterior.status === "aceptado") {
        misionRestaurada = await restaurarAportePorReporteDescartado(client, reporte.aporte_id);
      }
    }
    await client.query("COMMIT");

    await registrarAuditoria({
      actor: actorDeModerador(moderador),
      accion: "reporte.descartar",
      objetivo: { tipo: clave.tipo, id: clave.id },
      detalle: { reportes: rows.map((r) => r.id), nota: texto || null, zona },
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Error descartando reportes", error);
    return { ok: false, error: "No se pudieron descartar los reportes." };
  } finally {
    client.release();
  }

  if (misionRestaurada) await actualizarMisiones(misionRestaurada.usuarioId, [misionRestaurada.enviadoEn]);
  for (const aporte of aportesRestaurados) {
    await notificar({
      usuarioId: aporte.usuarioId,
      tipo: "aporte_restituido",
      titulo: "Reporte descartado: aporte restituido",
      mensaje: aporte.estado === "aceptado"
        ? "Supervisión descartó el reporte y tu aporte volvió a estar aceptado."
        : "Supervisión descartó el reporte y tu aporte volvió a revisión.",
      campanaId: aporte.campanaId,
      enlace: `/mis-aportes/${aporte.campanaId}/${aporte.aporteId}`,
      metadata: { aporteId: String(aporte.aporteId) },
    }).catch((error) => console.error("No se pudo avisar la restitución del aporte", error));
  }
  revalidarModeracion();
  return { ok: true };
}

/** Quita el bloqueo global de un dispositivo anónimo antes de que venza (lib/aportes/sanciones-anonimas.ts). */
export async function quitarBloqueoDeDispositivo(zona: ZonaDeModeracion, bloqueoId: string): Promise<ResultadoDeAccion> {
  const moderador = await moderadorDe(zona);
  if (!moderador) return NO_AUTORIZADO;

  const id = Number(bloqueoId);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "ID de bloqueo inválido." };

  try {
    if (!(await restaurarBloqueoGlobal(id, actorDeModerador(moderador)))) {
      return { ok: false, error: "El bloqueo no existe o ya se quitó." };
    }
  } catch (error) {
    console.error("Error quitando bloqueo de dispositivo", error);
    return { ok: false, error: "No se pudo quitar el bloqueo." };
  }

  revalidarModeracion();
  return { ok: true };
}
