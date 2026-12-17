// Cifras de la tarjeta de rango de Inicio (2026-12-16, pedido del Dr.): EXP total, medallas conseguidas y lugar en la
// clasificación de aportes de siempre. Consultas cortas para no cargar en Inicio las pantallas completas de EXP y
// Medallas. Cada cifra es null si no se pudo leer (la tarjeta la omite).

import { pool } from "@/lib/db";
import { lugarEnLaClasificacion } from "./clasificacion";

export type CifrasDeInicio = { exp: number | null; medallas: number | null; lugar: number | null };

export async function cifrasDeInicio(usuarioId: number): Promise<CifrasDeInicio> {
  const [exp, medallas, lugar] = await Promise.all([
    pool
      .query<{ exp_total: number }>(`SELECT exp_total FROM usuario_progreso WHERE usuario_id = $1`, [usuarioId])
      .then((r) => r.rows[0]?.exp_total ?? 0)
      .catch(() => null),
    pool
      .query<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM medallas_usuario mu JOIN medallas m ON m.id = mu.medalla_id
          WHERE mu.usuario_id = $1 AND mu.nivel_actual > 0 AND m.activa AND m.clave IS NOT NULL`,
        [usuarioId],
      )
      .then((r) => r.rows[0]?.n ?? 0)
      .catch(() => null),
    lugarEnLaClasificacion({ categoria: "aportes", periodo: "siempre", usuarioId }),
  ]);
  return { exp, medallas, lugar };
}
