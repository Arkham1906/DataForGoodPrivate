import { pool } from "@/lib/db";
import type { EstadoDeCaso } from "./presentacion";
import { resultadoComunicable } from "@/lib/reportes/presentacion";

export type RegistroEnviado = {
  id: string; tipo: "reporte" | "marca"; titulo: string; campana: string;
  motivo: string | null; descripcion: string | null; fecha: string; actualizacion: string | null;
  estado: EstadoDeCaso; responsable: string; resultado: string | null; href: string | null;
};
// Solo datos del remitente. Nunca expone notas privadas ni identidades de otros reportantes.
export async function enviadosDelSupervisor(usuarioId: number): Promise<RegistroEnviado[]> {
  const { rows } = await pool.query<{
    id: number; campana_id: number; name: string; motivo: string | null; descripcion: string | null;
    estado: string; created_at: Date; resuelto_en: Date | null; puede_abrir: boolean;
  }>(`SELECT r.id, r.campana_id, c.name, r.motivo, r.descripcion, r.estado, r.created_at, r.resuelto_en,
       c.supervisor_id = $1 AS puede_abrir
       FROM reportes r LEFT JOIN campanas c ON c.id = r.campana_id
       WHERE r.reportado_por = $1 AND r.origen = 'supervisor'
       ORDER BY r.created_at DESC, r.id DESC`, [usuarioId]);
  return rows.map((r) => ({
    id: String(r.id), tipo: "reporte", titulo: `Reporte de campaña #${r.campana_id}`,
    campana: r.name || "Campaña no disponible", motivo: r.motivo, descripcion: r.descripcion,
    fecha: r.created_at.toISOString(), actualizacion: r.resuelto_en?.toISOString() ?? null,
    estado: r.estado === "pendiente" ? "pendiente" : "resuelto", responsable: "SuperUsuario",
    resultado: resultadoComunicable(r.estado), href: r.puede_abrir ? `/supervision/${r.campana_id}` : null,
  }));
}
