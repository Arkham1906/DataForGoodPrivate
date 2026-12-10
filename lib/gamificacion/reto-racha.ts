// Racha de retos (2026-12-04; patch 15). SOLO SERVIDOR. Documento: claude/reto-corona-implementacion.md.
//
// Un día cuenta para la racha de retos cuando el reto de ese día quedó CONFIRMADO (v2: 3 misiones con aporte aceptado), aunque se
// haya aceptado después del cierre del podio. Es distinta de la racha diaria de aportes (lib/gamificacion/racha.ts) y no
// guarda nada: se calcula de reto_participaciones. «Seguidos»: fechas de Tepic consecutivas. La racha sigue viva mientras
// el último día confirmado sea hoy o ayer (hoy todavía puede jugarse). Un reto sin confirmar no suma ni la rompe hasta que
// pase su día. La medalla Retador mide la racha más larga (nunca baja).

import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import { SQL_PERSONA_ELEGIBLE, aLider } from "./clasificacion";
import { LIDERES_POR_PAGINA, type Lider } from "./tipos";

type Consulta = Pick<PoolClient, "query">;

/** Las rachas (islas de fechas consecutivas) de cada persona: `usuario_id`, `racha` y `fin` (último día). */
const SQL_ISLAS = `WITH f AS (
    SELECT DISTINCT usuario_id, fecha FROM reto_participaciones WHERE estado IN ('en_curso', 'terminado') AND confirmado_en IS NOT NULL
  ), g AS (
    SELECT usuario_id, fecha, fecha - (ROW_NUMBER() OVER (PARTITION BY usuario_id ORDER BY fecha))::int AS grupo FROM f
  ), islas AS (
    SELECT usuario_id, COUNT(*)::int AS racha, MAX(fecha) AS fin FROM g GROUP BY usuario_id, grupo
  )`;

/** La racha de retos de la persona: la de hoy (0 si ya se rompió) y la más larga que ha tenido. */
export async function rachaDeRetos(
  client: Consulta,
  usuarioId: number,
): Promise<{ actual: number; maxima: number }> {
  const { rows } = await client.query<{ actual: number; maxima: number }>(
    `${SQL_ISLAS}
     SELECT COALESCE(MAX(racha) FILTER (WHERE fin >= $2::date - 1), 0)::int AS actual, COALESCE(MAX(racha), 0)::int AS maxima
       FROM islas WHERE usuario_id = $1`,
    [usuarioId, hoyEnTepic()],
  );
  return { actual: rows[0]?.actual ?? 0, maxima: rows[0]?.maxima ?? 0 };
}

/** Mínimo de días para salir en «Retos seguidos»: una racha es de dos días o más. */
export const RACHA_MINIMA_EN_TABLA = 2;

/** «Retos seguidos» de Clasificación global: las rachas vivas, de mayor a menor, sin quien se ocultó. */
export async function obtenerClasificacionDeRachas(opciones: {
  pagina?: number;
  porPagina?: number;
  /** Cuántas personas saltar; sustituye a `pagina` para pedir un tramo cualquiera. */
  desplazamiento?: number;
  usuarioId: number;
}): Promise<{ lideres: Lider[]; total: number; yo: { racha: number; lugar: number } | null }> {
  try {
    const pagina = Math.max(1, Math.floor(opciones.pagina ?? 1));
    const { rows } = await pool.query<{
      id: number;
      nombre: string;
      apellidos: string;
      avatar: string | null;
      avatar_foto: string | null;
      valor: number;
      total: number;
    }>(
      `${SQL_ISLAS}
       SELECT u.id, u.nombre, u.apellidos, u.avatar, u.avatar_foto, i.racha AS valor, (COUNT(*) OVER ())::int AS total
         FROM islas i JOIN usuarios u ON u.id = i.usuario_id
        WHERE i.fin >= $1::date - 1 AND i.racha >= ${RACHA_MINIMA_EN_TABLA} AND ${SQL_PERSONA_ELEGIBLE}
        ORDER BY i.racha DESC, u.id ASC
        LIMIT $2 OFFSET $3`,
      [hoyEnTepic(), opciones.porPagina ?? LIDERES_POR_PAGINA, opciones.desplazamiento ?? (pagina - 1) * LIDERES_POR_PAGINA],
    );
    const propia = await pool.query<{ racha: number; lugar: number }>(
      `${SQL_ISLAS}
       SELECT t.racha, t.lugar FROM (
         SELECT i.usuario_id, i.racha, (ROW_NUMBER() OVER (ORDER BY i.racha DESC, u.id ASC))::int AS lugar
           FROM islas i JOIN usuarios u ON u.id = i.usuario_id
          WHERE i.fin >= $1::date - 1 AND i.racha >= ${RACHA_MINIMA_EN_TABLA} AND ${SQL_PERSONA_ELEGIBLE}
       ) t WHERE t.usuario_id = $2`,
      [hoyEnTepic(), opciones.usuarioId],
    );
    return {
      lideres: rows.map((f) => aLider(f, "retos_seguidos")),
      total: rows[0]?.total ?? 0,
      yo: propia.rows[0] ? { racha: propia.rows[0].racha, lugar: propia.rows[0].lugar } : null,
    };
  } catch (error) {
    console.error("Error leyendo la clasificación de retos seguidos", error);
    return { lideres: [], total: 0, yo: null };
  }
}
