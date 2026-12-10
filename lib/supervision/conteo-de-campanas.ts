import { pool } from "@/lib/db";
import { clavesVisiblesPara, sqlEnAlcance } from "./alcance-tematico";

/** Cuenta una vez cada campaña que aparece en alguna de las vistas de Supervisión. */
export async function contarCampanasDeSupervision(usuarioId: number): Promise<number> {
  const { propias } = await clavesVisiblesPara(usuarioId);
  const { rows: [fila] } = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total
       FROM campanas c
      WHERE (
        c.status = 'en_revision' AND c.creator_id IS DISTINCT FROM $1
        AND ((c.supervisor_id IS NULL AND NOT c.supervisado_por_root) OR c.supervisor_id = $1)
        AND ${sqlEnAlcance("c", "$2")}
      ) OR (
        c.supervisor_id = $1 AND (
          c.status IN ('activa', 'aceptada', 'pausada', 'finalizada', 'rechazada')
          OR (SELECT cs.accion FROM campana_supervisores cs
              WHERE cs.campana_id = c.id AND cs.supervisor_id = $1
              ORDER BY cs.created_at DESC, cs.id DESC LIMIT 1) = 'reportada'
        )
      )`,
    [usuarioId, propias],
  );
  return fila.total;
}
