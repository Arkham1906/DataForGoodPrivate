import { pool } from "@/lib/db";
import { borrarArchivo } from "@/lib/minio";
import { registrarAuditoria } from "@/lib/auditoria";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { sqlPuedeEliminar } from "@/lib/campanas/eliminar";
import { CONFIRMACION_DE_BORRADO_MASIVO } from "@/lib/campanas/borrado-de-cuenta-reglas";

type CampanaPropia = {
  id: number;
  name: string;
  status: string;
  supervisor_id: number | null;
  banner_path: string | null;
  puede_eliminar: boolean;
};

type DatosDeAportes = {
  campaign_id: number;
  aportes: number;
  participantes: number[] | null;
  rutas: string[] | null;
};

type CampanaBorrada = {
  id: number;
  nombre: string;
  estado: string;
  aportes: number;
  participantes: number[];
};

type CampanaEnCustodia = {
  id: number;
  nombre: string;
  estado: string;
  supervisorId: number | null;
};

export type ResultadoDeBorrarCampanas =
  | { ok: true; borradas: number; enCustodia: number }
  | { ok: false; status: 400 | 409; error: string };

function sonIguales(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && [...a].sort().every((id, indice) => id === [...b].sort()[indice]);
}

export async function borrarCampanasDeCuenta(
  usuarioId: number,
  entrada: { confirmacion: unknown; campanaIds: unknown },
): Promise<ResultadoDeBorrarCampanas> {
  if (entrada.confirmacion !== CONFIRMACION_DE_BORRADO_MASIVO) {
    return { ok: false, status: 400, error: `Escribe ${CONFIRMACION_DE_BORRADO_MASIVO} para confirmar.` };
  }
  if (
    !Array.isArray(entrada.campanaIds) ||
    entrada.campanaIds.some((id) => typeof id !== "string" || !/^\d{1,9}$/.test(id)) ||
    new Set(entrada.campanaIds).size !== entrada.campanaIds.length
  ) {
    return { ok: false, status: 400, error: "La lista de campañas no es válida." };
  }

  const idsEsperados = entrada.campanaIds as string[];
  const client = await pool.connect();
  const archivosABorrar: string[] = [];
  const campanasBorradas: CampanaBorrada[] = [];
  let campanasEnCustodia: CampanaEnCustodia[] = [];
  try {
    await client.query("BEGIN");
    const propias = await client.query<CampanaPropia>(
      `SELECT c.id, c.name, c.status, c.supervisor_id, c.banner_path,
              ${sqlPuedeEliminar("c")} AS puede_eliminar
         FROM campanas c
        WHERE c.creator_id = $1 AND c.custodia_root_en IS NULL
        ORDER BY c.id
        FOR UPDATE`,
      [usuarioId],
    );
    const idsActuales = propias.rows.map((campana) => String(campana.id));
    if (!sonIguales(idsEsperados, idsActuales)) {
      await client.query("ROLLBACK");
      return { ok: false, status: 409, error: "Tus campañas cambiaron. Cierra y vuelve a abrir esta ventana para actualizar el resumen." };
    }

    const eliminables = propias.rows.filter((campana) => campana.puede_eliminar);
    const idsEliminables = eliminables.map((campana) => Number(campana.id));
    if (idsEliminables.length > 0) {
      const datos = await client.query<DatosDeAportes>(
        `SELECT a.campaign_id,
                COUNT(*)::int AS aportes,
                array_agg(DISTINCT a.user_id) FILTER (WHERE a.user_id IS NOT NULL AND a.user_id <> $2) AS participantes,
                array_agg(DISTINCT ar.ruta) FILTER (WHERE ar.ruta IS NOT NULL AND ar.ruta <> '' AND ar.borrado_en IS NULL) AS rutas
           FROM aportes a
           LEFT JOIN archivos ar ON ar.id = a.archivo_id
          WHERE a.campaign_id = ANY($1::int[])
          GROUP BY a.campaign_id`,
        [idsEliminables, usuarioId],
      );
      const datosPorCampana = new Map(datos.rows.map((fila) => [Number(fila.campaign_id), fila]));
      const eliminadas = await client.query<{ id: number }>(
        `DELETE FROM campanas c
          WHERE c.id = ANY($1::int[]) AND c.creator_id = $2
            AND ${sqlPuedeEliminar("c")}
          RETURNING c.id`,
        [idsEliminables, usuarioId],
      );
      const idsEliminados = new Set(eliminadas.rows.map((fila) => Number(fila.id)));
      for (const campana of eliminables) {
        const id = Number(campana.id);
        if (!idsEliminados.has(id)) continue;
        const datosCampana = datosPorCampana.get(id);
        if (campana.banner_path) archivosABorrar.push(campana.banner_path);
        if (datosCampana?.rutas) archivosABorrar.push(...datosCampana.rutas);
        campanasBorradas.push({
          id,
          nombre: campana.name,
          estado: campana.status,
          aportes: Number(datosCampana?.aportes ?? 0),
          participantes: (datosCampana?.participantes ?? []).map(Number),
        });
      }
    }

    const restantes = await client.query<{
      id: number;
      name: string;
      status: string;
      supervisor_id: number | null;
    }>(
      `SELECT id, name, status, supervisor_id
         FROM campanas
        WHERE creator_id = $1 AND custodia_root_en IS NULL
        ORDER BY id
        FOR UPDATE`,
      [usuarioId],
    );
    const idsRestantes = restantes.rows.map((campana) => Number(campana.id));
    if (idsRestantes.length > 0) {
      const transferidas = await client.query<{ id: number }>(
        `UPDATE campanas c
            SET creator_original_id = COALESCE(c.creator_original_id, c.creator_id),
                status = CASE WHEN c.status = 'activa' THEN 'pausada' ELSE c.status END,
                pausa_por = CASE WHEN c.status = 'activa' THEN 'custodia' ELSE c.pausa_por END,
                pausa_motivo = CASE WHEN c.status = 'activa' THEN 'Campaña pausada por solicitud de borrado y transferida al SuperUsuario.' ELSE c.pausa_motivo END,
                pausada_en = CASE WHEN c.status = 'activa' THEN NOW() ELSE c.pausada_en END,
                custodia_root_en = NOW(),
                custodia_root_motivo = 'Campaña transferida a custodia desde Mi cuenta; el creador ya no tendrá acceso.',
                supervisor_id = NULL,
                supervisado_por_root = TRUE,
                ajustes_en = NULL,
                updated_at = NOW()
          WHERE c.id = ANY($1::int[]) AND c.creator_id = $2 AND c.custodia_root_en IS NULL
          RETURNING c.id`,
        [idsRestantes, usuarioId],
      );
      const transferidasIds = new Set(transferidas.rows.map((fila) => Number(fila.id)));
      campanasEnCustodia = restantes.rows
        .filter((campana) => transferidasIds.has(Number(campana.id)))
        .map((campana) => ({
          id: Number(campana.id),
          nombre: campana.name,
          estado: campana.status,
          supervisorId: campana.supervisor_id == null ? null : Number(campana.supervisor_id),
        }));
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }

  for (const archivo of new Set(archivosABorrar)) {
    await borrarArchivo(archivo).catch((error) => {
      console.error(`No se pudo borrar de MinIO ${archivo} (borrado masivo de campañas de ${usuarioId})`, error);
    });
  }
  for (const campana of campanasBorradas) {
    for (const participanteId of campana.participantes) {
      await notificar({
        usuarioId: participanteId,
        tipo: "campana_eliminada",
        titulo: "Se eliminó una campaña en la que aportaste",
        mensaje: `Quien organizaba «${campana.nombre}» la eliminó. Tus aportes en ella se borraron.`,
      });
    }
    await registrarAuditoria({
      actor: { tipo: "usuario", id: usuarioId },
      accion: "campana.eliminar",
      objetivo: { tipo: "campana", id: campana.id },
      detalle: { estado: campana.estado, nombre: campana.nombre, aportes: campana.aportes },
    });
  }
  for (const campana of campanasEnCustodia) {
    if (campana.supervisorId != null && campana.supervisorId !== usuarioId) {
      await notificar({
        usuarioId: campana.supervisorId,
        tipo: "supervision_cambiada",
        titulo: "Ya no supervisas una campaña",
        mensaje: `«${campana.nombre}» pasó a custodia del SuperUsuario porque su creador dejó de tener acceso.`,
        campanaId: campana.id,
        enlace: `/campanas/${campana.id}`,
      });
    }
    await registrarAuditoria({
      actor: { tipo: "usuario", id: usuarioId },
      accion: "campana.entregar_custodia",
      objetivo: { tipo: "campana", id: campana.id },
      detalle: {
        nombre: campana.nombre,
        estadoAnterior: campana.estado,
        supervisorAnteriorId: campana.supervisorId,
        motivo: "El creador solicitó borrar sus campañas y perdió acceso a las que no se podían eliminar.",
      },
    });
  }

  return { ok: true, borradas: campanasBorradas.length, enCustodia: campanasEnCustodia.length };
}