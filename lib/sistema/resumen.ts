// Resumen de la pantalla de inicio del SuperUsuario, /sistema (2026-11-22, a pedido del usuario: "un dashboard con
// resumen, que tenga niveles de información"). Lo que no dan los dashboards de cada área:
// - las cifras clave del periodo comparadas con el periodo anterior equivalente (periodoAnterior);
// - las cifras de moderación del periodo (reportes y sanciones); los reportes pendientes salen de pendientesDelPanel()
//   (lib/pendientes/del-panel.ts), la misma cuenta que el menú.
// Hasta el 2026-12-13 también armaba "Requiere atención" (los pendientes agrupados por tipo y si faltaban
// supervisores); se quitó del inicio a pedido del usuario porque se repetía con el menú y /sistema/pendientes.
// El resto del inicio sale de obtenerDashboardDeUsuarios, obtenerDashboardDeAportes y obtenerDashboardDeCampanas.
// Nunca lanza: si una consulta falla, esa parte queda en ceros y se registra el error.

import { pool } from "@/lib/db";
import type { Periodo } from "@/lib/periodo";
import { condicionDePeriodo, limitesDelPeriodo } from "@/lib/series-de-tiempo";
import { pendientesDelPanel } from "@/lib/pendientes/del-panel";
import { type Pendiente } from "@/lib/pendientes/tipos";

export type Rango = { desde: string; hasta: string };

/** Una cifra del periodo y la del periodo anterior (null en el histórico, que no tiene anterior). */
export type Comparada = { actual: number; anterior: number | null };

export type ResumenDelSistema = {
  /** El periodo elegido y el anterior con el que se compara; null en el histórico. */
  rango: Rango | null;
  anterior: Rango | null;
  usuariosNuevos: Comparada;
  aportesRecibidos: Comparada;
  /** Aprobados entre revisados de los aportes enviados en el periodo, en porcentaje (null si no se revisó ninguno). */
  tasaDeAprobacion: { actual: number | null; anterior: number | null };
  campanasNuevas: Comparada;
  moderacion: {
    reportesRecibidos: Comparada;
    reportesPendientes: number;
    sancionesAplicadas: Comparada;
    supervisores: number;
    sancionesPorTipo: { etiqueta: string; valor: number }[];
    reportesPorTipo: { etiqueta: string; valor: number }[];
  };
};

/* ── fechas ─────────────────────────────────────────────────────────────── */

function aFecha(dia: string): Date {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function aTexto(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

function sumarDias(dia: string, dias: number): string {
  const f = aFecha(dia);
  f.setUTCDate(f.getUTCDate() + dias);
  return aTexto(f);
}

/** El mismo día `meses` atrás; si ese mes es más corto, su último día (31 de marzo → 28 o 29 de febrero). */
function restarMeses(dia: string, meses: number): string {
  const [a, m, d] = dia.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m - 1 - meses + 1, 0)).getUTCDate();
  return aTexto(new Date(Date.UTC(a, m - 1 - meses, Math.min(d, ultimo))));
}

/**
 * El periodo anterior equivalente: ayer para hoy; la semana pasada hasta el mismo día; el mes pasado del 1 al mismo
 * día; el año pasado del 1 de enero al mismo día; para fechas específicas, los mismos días justo antes. El histórico
 * no tiene anterior.
 */
export function periodoAnterior(periodo: Periodo, rango: Rango): Rango | null {
  switch (periodo.clave) {
    case "historico":
      return null;
    case "hoy":
      return { desde: sumarDias(rango.desde, -1), hasta: sumarDias(rango.hasta, -1) };
    case "semana":
      return { desde: sumarDias(rango.desde, -7), hasta: sumarDias(rango.hasta, -7) };
    case "mes":
      return { desde: restarMeses(rango.desde, 1), hasta: restarMeses(rango.hasta, 1) };
    case "anio":
      return { desde: restarMeses(rango.desde, 12), hasta: restarMeses(rango.hasta, 12) };
    default: {
      const dias = Math.round((aFecha(rango.hasta).getTime() - aFecha(rango.desde).getTime()) / 86_400_000) + 1;
      const hasta = sumarDias(rango.desde, -1);
      return { desde: sumarDias(hasta, -(dias - 1)), hasta };
    }
  }
}

/* ── consultas ──────────────────────────────────────────────────────────── */

const PRINCIPIO = "2000-01-01";

type FilaDePeriodo = {
  usuarios: number;
  aportes: number;
  aprobados: number;
  revisados: number;
  campanas: number;
  reportes: number;
  sanciones: number;
};

/** Las cifras que se comparan, para un rango de días de Tepic. */
async function cifrasDelRango(desde: string, hasta: string): Promise<FilaDePeriodo> {
  const { rows } = await pool.query<FilaDePeriodo>(
    `SELECT
       (SELECT COUNT(*)::int FROM usuarios WHERE ${condicionDePeriodo("created_at", "$1", "$2")}) AS usuarios,
       (SELECT COUNT(*)::int FROM aportes WHERE ${condicionDePeriodo("submitted_at", "$1", "$2")}) AS aportes,
       (SELECT COUNT(*)::int FROM aportes WHERE status = 'aceptado' AND ${condicionDePeriodo("submitted_at", "$1", "$2")}) AS aprobados,
       (SELECT COUNT(*)::int FROM aportes WHERE status IN ('aceptado', 'rechazado') AND ${condicionDePeriodo("submitted_at", "$1", "$2")}) AS revisados,
       (SELECT COUNT(*)::int FROM campanas WHERE ${condicionDePeriodo("created_at", "$1", "$2")}) AS campanas,
       (SELECT COUNT(*)::int FROM reportes WHERE ${condicionDePeriodo("created_at", "$1", "$2")}) AS reportes,
       (SELECT COUNT(*)::int FROM sanciones WHERE ${condicionDePeriodo("aplicada_en", "$1", "$2")})
         + (SELECT COUNT(*)::int FROM campana_baneados WHERE ${condicionDePeriodo("created_at", "$1", "$2")}) AS sanciones`,
    [desde, hasta],
  );
  return rows[0];
}

const tasa = (aprobados: number, revisados: number) => (revisados > 0 ? Math.round((aprobados / revisados) * 100) : null);

const CERO: FilaDePeriodo = { usuarios: 0, aportes: 0, aprobados: 0, revisados: 0, campanas: 0, reportes: 0, sanciones: 0 };

async function seguro<T>(promesa: Promise<T>, siFalla: T, que: string): Promise<T> {
  try {
    return await promesa;
  } catch (error) {
    console.error(`Resumen del panel: no se pudo leer ${que}`, error);
    return siFalla;
  }
}

export async function obtenerResumenDelSistema(periodo: Periodo): Promise<ResumenDelSistema> {
  const limites = limitesDelPeriodo(periodo);
  const rango: Rango | null = limites.desde ? { desde: limites.desde, hasta: limites.hasta } : null;
  const anterior = rango ? periodoAnterior(periodo, rango) : null;

  const [actual, previo, supervisores, delPanel, sancionesPorTipo, reportesPorTipo] =
    await Promise.all([
      seguro(cifrasDelRango(rango?.desde ?? PRINCIPIO, limites.hasta), CERO, "las cifras del periodo"),
      anterior ? seguro(cifrasDelRango(anterior.desde, anterior.hasta), CERO, "las cifras del periodo anterior") : null,
      seguro(
        pool
          .query<{ n: number }>(`SELECT COUNT(DISTINCT usuario_id)::int AS n FROM usuario_roles WHERE rol = 'supervisor'`)
          .then((r) => r.rows[0]?.n ?? 0),
        0,
        "los supervisores",
      ),
      seguro<Pendiente[] | null>(pendientesDelPanel(), null, "los pendientes"),
      seguro(
        pool
          .query<{ etiqueta: string; valor: number }>(
            `SELECT CASE tipo WHEN 'STRIKE' THEN 'Avisos' WHEN 'SUSPENSION_TEMPORAL' THEN 'Suspensiones'
                              ELSE 'Baneos de la cuenta' END AS etiqueta,
                    COUNT(*)::int AS valor
               FROM sanciones WHERE ${condicionDePeriodo("aplicada_en", "$1", "$2")}
              GROUP BY 1
             UNION ALL
             SELECT 'Baneos en una campaña', COUNT(*)::int FROM campana_baneados
              WHERE ${condicionDePeriodo("created_at", "$1", "$2")}
             HAVING COUNT(*) > 0
             ORDER BY 2 DESC`,
            [rango?.desde ?? PRINCIPIO, limites.hasta],
          )
          .then((r) => r.rows),
        [],
        "las sanciones por tipo",
      ),
      seguro(
        pool
          .query<{ etiqueta: string; valor: number }>(
            `SELECT CASE tipo WHEN 'campana' THEN 'De campañas' ELSE 'De aportes' END AS etiqueta, COUNT(*)::int AS valor
               FROM reportes WHERE ${condicionDePeriodo("created_at", "$1", "$2")}
              GROUP BY 1 ORDER BY 2 DESC`,
            [rango?.desde ?? PRINCIPIO, limites.hasta],
          )
          .then((r) => r.rows),
        [],
        "los reportes por tipo",
      ),
    ]);

  // Reportes pendientes con la misma cuenta que el menú y /sistema/pendientes (lib/pendientes/del-panel.ts).
  const reportesPendientes = (delPanel ?? [])
    .filter((p) => p.tipo === "reportes")
    .reduce((suma, p) => suma + (p.cantidad ?? 1), 0);

  const comparada = (clave: keyof FilaDePeriodo): Comparada => ({ actual: actual[clave], anterior: previo ? previo[clave] : null });

  return {
    rango,
    anterior,
    usuariosNuevos: comparada("usuarios"),
    aportesRecibidos: comparada("aportes"),
    tasaDeAprobacion: {
      actual: tasa(actual.aprobados, actual.revisados),
      anterior: previo ? tasa(previo.aprobados, previo.revisados) : null,
    },
    campanasNuevas: comparada("campanas"),
    moderacion: {
      reportesRecibidos: comparada("reportes"),
      reportesPendientes,
      sancionesAplicadas: comparada("sanciones"),
      supervisores,
      sancionesPorTipo,
      reportesPorTipo,
    },
  };
}
