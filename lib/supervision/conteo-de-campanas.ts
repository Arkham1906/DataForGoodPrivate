import { pool } from "@/lib/db";
import { clavesVisiblesPara, sqlEnAlcance } from "./alcance-tematico";

/** Cuenta una vez cada campaña que aparece en alguna de las vistas de Supervisión. */
export async function contarCampanasDeSupervision(usuarioId: number) {
  const { propias } = await clavesVisiblesPara(usuarioId);
  const { rows: [fila] } = await pool.query<{ total: number; pendientes: number; supervisadas: number; reportadas: number; finalizadas: number }>(
    `WITH vistas AS (
      SELECT (
        c.status = 'en_revision' AND c.creator_id IS DISTINCT FROM $1
        AND ((c.supervisor_id IS NULL AND NOT c.supervisado_por_root) OR c.supervisor_id = $1)
        AND ${sqlEnAlcance("c", "$2")}
      ) AS pendiente,
      c.supervisor_id = $1 AND c.status IN ('activa', 'aceptada', 'pausada') AS supervisada,
      c.supervisor_id = $1 AND c.status = 'finalizada' AS finalizada,
      c.supervisor_id = $1 AND (c.status = 'rechazada' OR (
        SELECT cs.accion FROM campana_supervisores cs WHERE cs.campana_id = c.id AND cs.supervisor_id = $1
        ORDER BY cs.created_at DESC, cs.id DESC LIMIT 1
      ) = 'reportada') AS reportada
      FROM campanas c WHERE c.status = 'en_revision' OR c.supervisor_id = $1
    )
    SELECT COUNT(*) FILTER (WHERE pendiente OR supervisada OR reportada OR finalizada)::int AS total,
           COUNT(*) FILTER (WHERE pendiente)::int AS pendientes,
           COUNT(*) FILTER (WHERE supervisada)::int AS supervisadas,
           COUNT(*) FILTER (WHERE reportada)::int AS reportadas,
           COUNT(*) FILTER (WHERE finalizada)::int AS finalizadas
      FROM vistas`,
    [usuarioId, propias],
  );
  return fila;
}
