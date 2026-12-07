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

export async function listarAportesDelRevisor(usuarioId: string | number, bandeja: BandejaDeRevision): Promise<AporteDeRevision[]> {
  const { pendientes, decisiones } = BANDEJAS_DE_REVISION[bandeja];
  // La cola pertenece a las campañas asignadas. El historial contiene las decisiones de ese revisor.
  const { rows } = await pool.query<Fila>(
    `SELECT a.id, a.campaign_id, c.name AS campaign_name, COALESCE(NULLIF(c.tematica, ''), c.tag) AS tematica,
            a.user_id, a.participant_name, a.description, a.file_type, a.status, a.calificacion, a.submitted_at,
            ${columnasDeArchivo("a")}
       FROM campana_revisores cr
       JOIN campanas c ON c.id = cr.campana_id
       JOIN aportes a ON a.campaign_id = c.id
      WHERE cr.usuario_id = $1 AND cr.estado = 'aceptado'
        AND a.user_id IS DISTINCT FROM cr.usuario_id
        AND (($2::boolean AND a.status = 'pendiente' AND NOT (c.status = ANY($3::text[])))
          OR (a.first_pass_by_user_id = cr.usuario_id AND a.status = ANY($4::text[])))
      ORDER BY a.submitted_at DESC, a.id DESC`,
    [usuarioId, pendientes, ESTADOS_TERMINADOS, decisiones],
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
