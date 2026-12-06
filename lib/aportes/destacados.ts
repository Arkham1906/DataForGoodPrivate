// Aportes destacados de una campaña (RF-GAM-110 rehecho; decisiones del 5 dic, lienzo «13. Aportes destacados»
// aprobado el 6 dic). Nadie los propone: son los 3 aportes aceptados con la calificación más alta de la campaña y, a
// igual calificación, el más reciente. Relativos a cada campaña y sin mínimo: si lo más alto es ★3, salen los de ★3.
// Se calculan al pedirlos (sin tabla propia), así que cambian solos al aceptarse uno mejor.
//
// No entran (y en su lugar entra el siguiente):
//   - aportes con un reporte que no se descartó (RF-GAM-110: el reportado deja de mostrarse);
//   - aportes sin cuenta (RF-GAM-04: fuera de la gamificación; tampoco tienen nombre que mostrar);
//   - cuentas eliminadas o con la baja en curso;
//   - quien apagó «Mostrar mis aportes destacados en las campañas» en Mi cuenta (usuario_preferencias.mostrar_destacados).
// Solo campañas visibles públicamente (activa, pausada o finalizada) y nunca un archivo borrado: son también aportes
// de la comunidad (lib/aportes/comunidad.ts), así que su archivo ya se puede ver sin sesión.
// Quien lo aportó sale como «Nombre I.» (nombreParaMostrar), sin fotografía. No da EXP ni medalla.

import { pool } from "@/lib/db";
import { columnasDeArchivo } from "@/lib/aportes/tabla-archivos";
import { nombreParaMostrar } from "@/lib/gamificacion/tipos";
import type { AporteDeLaComunidad } from "@/lib/aportes/comunidad";
import type { DataType } from "@/types";

export const APORTES_DESTACADOS_POR_CAMPANA = 3;

export interface AporteDestacado extends AporteDeLaComunidad {
  calificacion: number;
  /** «Ana P.» */
  autor: string;
}

/** Los aportes que pueden ser destacados, sobre `aportes a JOIN campanas c JOIN usuarios u` (alias fijos). */
const PUEDE_DESTACAR = `a.status = 'aceptado'
     AND a.calificacion IS NOT NULL
     AND c.status IN ('activa', 'pausada', 'finalizada')
     AND u.eliminada_en IS NULL AND u.baja_solicitada_en IS NULL
     AND NOT EXISTS (SELECT 1 FROM archivos ar WHERE ar.id = a.archivo_id AND ar.borrado_en IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM reportes r WHERE r.tipo = 'aporte' AND r.aporte_id = a.id AND r.estado <> 'descartado')
     AND NOT EXISTS (SELECT 1 FROM usuario_preferencias up WHERE up.usuario_id = u.id AND NOT up.mostrar_destacados)`;

/** El orden de los destacados: calidad primero, después tiempo. */
const ORDEN = `a.calificacion DESC, a.submitted_at DESC, a.id DESC`;

export async function aportesDestacadosDe(campanaId: string | number): Promise<AporteDestacado[]> {
  const { rows } = await pool.query(
    `SELECT a.id, COALESCE(NULLIF(c.tag, ''), c.tematica) AS tag, a.description, a.file_type, a.calificacion,
            u.nombre, u.apellidos, ${columnasDeArchivo("a")},
            to_char(a.submitted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS submitted_at
       FROM aportes a
       JOIN campanas c ON c.id = a.campaign_id
       JOIN usuarios u ON u.id = a.user_id
      WHERE a.campaign_id = $1 AND ${PUEDE_DESTACAR}
      ORDER BY ${ORDEN}
      LIMIT ${APORTES_DESTACADOS_POR_CAMPANA}`,
    [campanaId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    tag: String(row.tag ?? ""),
    description: String(row.description ?? ""),
    submittedAt: row.submitted_at ? new Date(String(row.submitted_at)).toISOString() : new Date().toISOString(),
    tipo: String(row.file_type ?? "foto") as DataType,
    sinArchivo: !row.file_path,
    mimeType: row.file_mime_type ? String(row.file_mime_type) : null,
    calificacion: Number(row.calificacion),
    autor: nombreParaMostrar(row.nombre, row.apellidos),
  }));
}

/** Las campañas donde la persona tiene ahora algún aporte destacado (Tu impacto, CA-GAM-101). */
export async function campanasConDestacadosDe(usuarioId: number): Promise<{ campanaId: string; nombre: string; aportes: number }[]> {
  const { rows } = await pool.query<{ campana_id: string; nombre: string; aportes: number }>(
    `WITH candidatos AS (
       SELECT a.campaign_id, a.user_id,
              ROW_NUMBER() OVER (PARTITION BY a.campaign_id ORDER BY ${ORDEN}) AS puesto
         FROM aportes a
         JOIN campanas c ON c.id = a.campaign_id
         JOIN usuarios u ON u.id = a.user_id
        WHERE a.campaign_id IN (SELECT DISTINCT campaign_id FROM aportes WHERE user_id = $1 AND status = 'aceptado')
          AND ${PUEDE_DESTACAR}
     )
     SELECT c.id::text AS campana_id, c.name AS nombre, COUNT(*)::int AS aportes
       FROM candidatos k JOIN campanas c ON c.id = k.campaign_id
      WHERE k.puesto <= ${APORTES_DESTACADOS_POR_CAMPANA} AND k.user_id = $1
      GROUP BY c.id, c.name
      ORDER BY c.name`,
    [usuarioId],
  );
  return rows.map((r) => ({ campanaId: r.campana_id, nombre: String(r.nombre ?? ""), aportes: Number(r.aportes) }));
}

export async function mostrarDestacadosDe(usuarioId: number): Promise<boolean> {
  const { rows } = await pool.query<{ mostrar: boolean }>(
    `SELECT mostrar_destacados AS mostrar FROM usuario_preferencias WHERE usuario_id = $1`,
    [usuarioId],
  );
  return rows[0]?.mostrar ?? true;
}

export async function guardarMostrarDestacados(usuarioId: number, mostrar: boolean): Promise<void> {
  await pool.query(
    `INSERT INTO usuario_preferencias (usuario_id, mostrar_destacados) VALUES ($1, $2)
     ON CONFLICT (usuario_id) DO UPDATE SET mostrar_destacados = EXCLUDED.mostrar_destacados`,
    [usuarioId, mostrar],
  );
}
