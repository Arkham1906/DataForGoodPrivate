import { pool } from "@/lib/db";
import { calificacionDesde } from "@/lib/aportes/calificacion";
import { SIN_TEMATICA_DE_APORTE } from "@/lib/aportes/filtros-de-mis-aportes";
import { columnasDeArchivo } from "@/lib/aportes/tabla-archivos";
import { esTipo } from "@/lib/campanas/sistema-opciones";
import { ESTADOS_TERMINADOS } from "@/lib/campanas/terminada";
import type { AporteEnListado } from "@/components/aportes/ListadoDeAportes";
import { BANDEJAS_DE_REVISION, type BandejaDeRevision } from "./bandejas";

export type AporteDeRevision = AporteEnListado & { participantName: string; description: string; sinCuenta: boolean };

type Fila = {
  id: number;
  campaign_id: number;
  campaign_name: string;
  tematica: string | null;
  user_id: number | null;
  participant_name: string | null;
  description: string | null;
  file_type: string;
  file_mime_type: string | null;
  file_path: string;
  archivo_borrado_en: Date | null;
  status: "pendiente" | "aceptado" | "rechazado";
  calificacion: number | null;
  submitted_at: Date;
};

const APORTES_DEL_REVISOR = `FROM campana_revisores cr
       JOIN campanas c ON c.id = cr.campana_id
       JOIN aportes a ON a.campaign_id = c.id
      WHERE cr.usuario_id = $1 AND cr.estado = 'aceptado'
        AND a.user_id IS DISTINCT FROM cr.usuario_id`;
const PENDIENTE_DE_REVISION = "a.status = 'pendiente' AND NOT (c.status = ANY($2::text[]))";
const DECISION_DEL_REVISOR = "a.first_pass_by_user_id = cr.usuario_id";

export async function contarBandejasDelRevisor(usuarioId: string | number): Promise<Record<BandejaDeRevision, number>> {
  const { rows: [totales] } = await pool.query<{ pendientes: number; aceptados: number; rechazados: number }>(
    `SELECT COUNT(*) FILTER (WHERE a.status = 'pendiente')::int AS pendientes,
            COUNT(*) FILTER (WHERE a.status = 'aceptado')::int AS aceptados,
            COUNT(*) FILTER (WHERE a.status = 'rechazado')::int AS rechazados
     ${APORTES_DEL_REVISOR}
      AND ((${PENDIENTE_DE_REVISION}) OR (${DECISION_DEL_REVISOR} AND a.status IN ('aceptado', 'rechazado')))`,
    [usuarioId, ESTADOS_TERMINADOS],
  );
  return {
    todos: totales.pendientes + totales.aceptados + totales.rechazados,
    "por-revisar": totales.pendientes,
    revisados: totales.aceptados,
    rechazados: totales.rechazados,
  };
}

export async function contarCampanasDelRevisor(usuarioId: string | number): Promise<number> {
  const { rows: [fila] } = await pool.query<{ total: number }>(
    "SELECT COUNT(*)::int AS total FROM campana_revisores WHERE usuario_id = $1 AND estado = 'aceptado'",
    [usuarioId],
  );
  return fila.total;
}

export async function listarAportesDelRevisor(usuarioId: string | number, bandeja: BandejaDeRevision): Promise<AporteDeRevision[]> {
  const { pendientes, decisiones } = BANDEJAS_DE_REVISION[bandeja];
  // La cola pertenece a las campañas asignadas. El historial contiene las decisiones de ese revisor.
  const { rows } = await pool.query<Fila>(
    `SELECT a.id, a.campaign_id, c.name AS campaign_name, COALESCE(NULLIF(c.tematica, ''), c.tag) AS tematica,
            a.user_id, a.participant_name, a.description, a.file_type, a.status, a.calificacion, a.submitted_at,
            ${columnasDeArchivo("a")}
       ${APORTES_DEL_REVISOR}
        AND (($3::boolean AND ${PENDIENTE_DE_REVISION})
          OR (${DECISION_DEL_REVISOR} AND a.status = ANY($4::text[])))
      ORDER BY a.submitted_at DESC, a.id DESC`,
    [usuarioId, ESTADOS_TERMINADOS, pendientes, decisiones],
  );

  return rows.map((fila) => ({
    id: String(fila.id),
    campaignId: String(fila.campaign_id),
    campaignName: fila.campaign_name,
    campaignTematica: fila.tematica || SIN_TEMATICA_DE_APORTE,
    participantName: fila.participant_name?.trim() || (fila.user_id == null ? "Anónimo" : "Participante"),
    description: fila.description ?? "",
    fileType: esTipo(fila.file_type) ?? "documento",
    fileMimeType: fila.file_mime_type ?? undefined,
    sinArchivo: !fila.file_path,
    archivoBorrado: fila.archivo_borrado_en != null,
    sinCuenta: fila.user_id == null,
    status: fila.status,
    calificacion: fila.status === "aceptado" ? calificacionDesde(fila.calificacion) ?? undefined : undefined,
    submittedAt: new Date(fila.submitted_at).toISOString(),
  }));
}
