// Datos de «Tu impacto» del Resumen (2026-12-05). Server-only, solo lectura (RNF-GAM-06): no calcula ni concede nada.
// - Conjuntos: campañas publicadas en datos abiertos con la misma condición que /datos (sqlDatosPublicados) y al menos un
//   aporte aceptado de la persona. Descargas: campana_estadisticas.downloads_count de esos conjuntos; cuentan el conjunto
//   completo, por eso el texto dice «de los conjuntos donde participaste» y nunca las atribuye a tus aportes.
// - Metas cumplidas: campañas con aportes aceptados tuyos cuyos aceptados de todas las personas llegaron a la meta.
// - Dona: aportes aceptados por temática (misma expresión que el mapa de aportes) y por tipo de dato.
// - Calificaciones (2026-12-17, tercera gráfica): aceptados por estrellas (aportes.calificacion, 1 a 5) y su promedio.
// - Una temática lleva enElMapa si el mapa de Mis aportes la dibuja en su vista general (elegirParaElMapa, la misma regla),
//   para enlazar a ella acercada. Los anónimos no llevan user_id: no aparecen (RN-GAM-26).

import { pool } from "@/lib/db";
import { campanasConDestacadosDe } from "@/lib/aportes/destacados";
import { sqlDatosPublicados } from "@/lib/campanas/datos-abiertos";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { ESTRELLAS_MAXIMAS, type CalificacionDeAporte } from "@/lib/aportes/calificacion";
import { elegirParaElMapa, ordenarTematicas } from "./mapa-de-aportes-geometria";
import type { EstadoDelAporteEnElMapa } from "./mapa-de-aportes-tipos";
import type { DatosDeImpacto, PorcionDeImpacto } from "./tu-impacto-tipos";

const ESTADOS: ReadonlySet<string> = new Set<EstadoDelAporteEnElMapa>(["aceptado", "pendiente", "rechazado"]);

type FilaDeAporte = { id: number; campaign_id: number; file_type: string; status: string; calificacion: number | null; tematica: string };

function porcionesOrdenadas(cuentas: Map<string, number>, enElMapa?: ReadonlySet<string>): PorcionDeImpacto[] {
  return [...cuentas.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
    .map(([nombre, aceptados]) => ({ nombre, aceptados, ...(enElMapa ? { enElMapa: enElMapa.has(nombre) } : {}) }));
}

/** Tu impacto. null si falla (se loguea el error): el Resumen sigue sin esta sección. */
export async function obtenerTuImpacto(usuarioId: number | string): Promise<DatosDeImpacto | null> {
  try {
    const [aportesR, publicadosR, metasR, conDestacados] = await Promise.all([
      pool.query<FilaDeAporte>(
        `SELECT a.id, a.campaign_id, a.file_type, a.status, a.calificacion,
                COALESCE(NULLIF(c.tematica, ''), c.tag, '') AS tematica
           FROM aportes a JOIN campanas c ON c.id = a.campaign_id
          WHERE a.user_id = $1
          ORDER BY a.submitted_at DESC, a.id DESC`,
        [usuarioId],
      ),
      pool.query<{ conjuntos: number; descargas: number }>(
        `SELECT COUNT(*)::int AS conjuntos, COALESCE(SUM(e.downloads_count), 0)::int AS descargas
           FROM campanas c
           LEFT JOIN campana_estadisticas e ON e.campana_id = c.id
          WHERE ${sqlDatosPublicados("c")}
            AND EXISTS (SELECT 1 FROM aportes a WHERE a.campaign_id = c.id AND a.user_id = $1 AND a.status = 'aceptado')`,
        [usuarioId],
      ),
      pool.query<{ metas: number }>(
        `SELECT COUNT(*)::int AS metas
           FROM campanas c
          WHERE c.goal_contributions > 0
            AND EXISTS (SELECT 1 FROM aportes a WHERE a.campaign_id = c.id AND a.user_id = $1 AND a.status = 'aceptado')
            AND (SELECT COUNT(*) FROM aportes t WHERE t.campaign_id = c.id AND t.status = 'aceptado') >= c.goal_contributions`,
        [usuarioId],
      ),
      campanasConDestacadosDe(Number(usuarioId)).catch(() => []),
    ]);

    const filas = aportesR.rows.filter((f) => ESTADOS.has(f.status));
    const aceptados = filas.filter((f) => f.status === "aceptado");

    // Las campañas del mapa, con la misma forma mínima que usa su regla de selección.
    const porCampana = new Map<number, { id: number; tematica: string; aportes: { estado: EstadoDelAporteEnElMapa; calificacion: CalificacionDeAporte | null }[] }>();
    for (const f of filas) {
      const campana = porCampana.get(Number(f.campaign_id)) ?? { id: Number(f.campaign_id), tematica: f.tematica, aportes: [] };
      campana.aportes.push({ estado: f.status as EstadoDelAporteEnElMapa, calificacion: (f.calificacion as CalificacionDeAporte | null) ?? null });
      porCampana.set(campana.id, campana);
    }
    // Como en el mapa: la campaña con el aporte más reciente primero (filas ya vienen de la más reciente a la más antigua).
    const campanas = [...porCampana.values()];
    const { nombres: dibujadas } = elegirParaElMapa(campanas, ordenarTematicas(campanas));
    const enElMapa = new Set(dibujadas);

    const tematicas = new Map<string, number>();
    const tipos = new Map<string, number>();
    for (const f of aceptados) {
      tematicas.set(f.tematica, (tematicas.get(f.tematica) ?? 0) + 1);
      const tipo = (NOMBRE_DE_TIPO as Record<string, string>)[f.file_type] ?? f.file_type;
      tipos.set(tipo, (tipos.get(tipo) ?? 0) + 1);
    }

    const porEstrellas = new Map<number, number>();
    for (const f of aceptados) {
      const e = Number(f.calificacion);
      if (Number.isInteger(e) && e >= 1 && e <= ESTRELLAS_MAXIMAS) porEstrellas.set(e, (porEstrellas.get(e) ?? 0) + 1);
    }
    const calificados = [...porEstrellas.values()].reduce((suma, v) => suma + v, 0);
    const puntos = [...porEstrellas.entries()].reduce((suma, [e, v]) => suma + e * v, 0);

    return {
      conjuntos: publicadosR.rows[0]?.conjuntos ?? 0,
      descargas: publicadosR.rows[0]?.descargas ?? 0,
      metasCumplidas: metasR.rows[0]?.metas ?? 0,
      destacados: {
        aportes: conDestacados.reduce((suma, c) => suma + c.aportes, 0),
        campanas: conDestacados.map((c) => ({ id: c.campanaId, nombre: c.nombre })),
      },
      aceptados: aceptados.length,
      porTematica: porcionesOrdenadas(tematicas, enElMapa),
      porTipo: porcionesOrdenadas(tipos),
      porCalificacion: Array.from({ length: ESTRELLAS_MAXIMAS }, (_, i) => ESTRELLAS_MAXIMAS - i).map((estrellas) => ({
        estrellas,
        aportes: porEstrellas.get(estrellas) ?? 0,
      })),
      promedio: calificados > 0 ? Math.round((puntos / calificados) * 10) / 10 : null,
    };
  } catch (error) {
    console.error("[tu-impacto] No se pudo leer el impacto:", error);
    return null;
  }
}
