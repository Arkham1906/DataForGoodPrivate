// Dashboard del revisor de aportes (2026-11-13, a pedido del usuario): lo que lleva arriba /revisiones.
// Server-only, solo lectura. Cuenta únicamente las campañas donde la persona es revisora ACEPTADA
// (campana_revisores.estado = 'aceptado'), igual que la lista de /revisiones:
// - Por revisar: aportes 'pendiente' de esas campañas que no han terminado, sin los propios (como GET /api/revisiones),
//   con el más antiguo.
// - Tus decisiones: aportes de esas campañas que decidió ella (aportes.first_pass_by_user_id, reviewed_at):
//   aceptados, rechazados, hoy y en 7 días (hora de Tepic), mediana del tiempo de respuesta en 30 días y
//   estrellas que dio (1 a 5; solo los aceptados llevan calificación desde el 2026-11-07).
// - Aportes revisados (2026-12-08, a pedido del usuario): los que ACEPTÓ, como la pestaña «Aportes revisados» de
//   Gerard (BANDEJAS_DE_REVISION.revisados), en total y en el periodo elegido (por reviewed_at, días de Tepic;
//   condicionDePeriodo de lib/series-de-tiempo.ts). Los rechazados tienen su propia pestaña y no cuentan aquí.
// - Actividad: sus decisiones (aceptados y rechazados) por día, semana, mes o año del periodo que elige en la pantalla
//   (2026-11-22; antes, siempre los últimos 14 días): serieDeTiempo() de lib/series-de-tiempo.ts, en hora de Tepic.
// Si una consulta falla devuelve null y la pantalla muestra la lista sin el dashboard.

import { pool } from "@/lib/db";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import type { Periodo, SerieDeTiempo } from "@/lib/periodo";
import {
  condicionDePeriodo,
  parametrosDelPeriodo,
  serieDeMediana,
  serieDeTiempo,
  type PuntoDeMediana,
} from "@/lib/series-de-tiempo";
import { ESTADOS_TERMINADOS } from "@/lib/campanas/terminada";
import { esTipo, type TipoDeDato } from "@/lib/campanas/sistema-opciones";

export type DashboardDelRevisor = {
  campanas: number;
  porRevisar: number;
  /** ISO del pendiente más antiguo de todas sus campañas, o null sin pendientes. */
  pendienteMasAntiguo: string | null;
  aceptados: number;
  rechazados: number;
  /** Aportes que aceptó, de siempre (la pestaña «Aportes revisados» cuenta lo mismo). */
  revisados: number;
  /** Aportes que aceptó dentro del periodo elegido en la pantalla. */
  revisadosEnPeriodo: number;
  hoy: number;
  semana: number;
  /** Mediana, en segundos, de envío → decisión en los últimos 30 días; null sin decisiones. */
  medianaDeRespuesta: number | null;
  /** Promedio de estrellas que dio a los aceptados; null sin calificaciones. */
  promedioDeEstrellas: number | null;
  /** Cuántos aceptados calificó con 1, 2, 3, 4 y 5 estrellas (índice 0 = 1 estrella). */
  porEstrellas: number[];
  /** Aceptados y rechazados (en ese orden) por cubeta del periodo. */
  actividad: SerieDeTiempo;
  distribucion: {
    aceptados: number;
    rechazados: number;
    pendientes: number;
  };
  respuestaPorPeriodo: PuntoDeMediana[];
  porCampana: { id: number; nombre: string; revisados: number }[];
  antiguedadPendientes: { clave: "0-3" | "4-7" | "8-15" | "16-30" | "mas-30"; cantidad: number }[];
  actividadDiaria: { desde: string; hasta: string; dias: { dia: string; aceptados: number; rechazados: number }[] };
  porTipo: { tipo: TipoDeDato; cantidad: number }[];
};

export async function obtenerDashboardDelRevisor(
  usuarioId: number | string,
  periodo: Periodo,
): Promise<DashboardDelRevisor | null> {
  const terminados = [...ESTADOS_TERMINADOS];
  try {
    const [
      campanasR,
      pendientesR,
      decisionesR,
      estrellasR,
      actividadR,
      distribucionR,
      respuestaR,
      campanasConRevisionesR,
      antiguedadR,
      actividadDiariaR,
      tiposR,
    ] = await Promise.all([
      pool.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total FROM campana_revisores WHERE usuario_id = $1 AND estado = 'aceptado'`,
        [usuarioId],
      ),
      pool.query<{ pendientes: number; mas_antiguo: Date | null }>(
        `SELECT COUNT(a.id)::int AS pendientes, MIN(a.submitted_at) AS mas_antiguo
           FROM campana_revisores cr
           JOIN campanas c ON c.id = cr.campana_id
           JOIN aportes a ON a.campaign_id = c.id AND a.status = 'pendiente' AND a.user_id IS DISTINCT FROM cr.usuario_id
          WHERE cr.usuario_id = $1 AND cr.estado = 'aceptado' AND NOT (c.status = ANY($2::text[]))`,
        [usuarioId, terminados],
      ),
      pool.query<{
        aceptados: number;
        rechazados: number;
        en_periodo: number;
        hoy: number;
        semana: number;
        mediana: number | null;
        promedio: number | null;
      }>(
        `SELECT COUNT(*) FILTER (WHERE a.status = 'aceptado')::int AS aceptados,
                COUNT(*) FILTER (WHERE a.status = 'rechazado')::int AS rechazados,
                COUNT(*) FILTER (WHERE a.status = 'aceptado' AND ${condicionDePeriodo("a.reviewed_at", "$3", "$4")})::int AS en_periodo,
                COUNT(*) FILTER (WHERE (a.reviewed_at AT TIME ZONE $2)::date = (NOW() AT TIME ZONE $2)::date)::int AS hoy,
                COUNT(*) FILTER (WHERE a.reviewed_at >= NOW() - INTERVAL '7 days')::int AS semana,
                percentile_cont(0.5) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM a.reviewed_at - a.submitted_at))
                  FILTER (WHERE a.reviewed_at >= NOW() - INTERVAL '30 days') AS mediana,
                AVG(a.calificacion) FILTER (WHERE a.status = 'aceptado' AND a.calificacion IS NOT NULL)::float8 AS promedio
           FROM aportes a
           JOIN campana_revisores cr ON cr.campana_id = a.campaign_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
          WHERE a.first_pass_by_user_id = $1 AND a.status IN ('aceptado', 'rechazado') AND a.reviewed_at IS NOT NULL`,
        [usuarioId, ZONA_DE_CAMPANAS, ...parametrosDelPeriodo(periodo)],
      ),
      pool.query<{ calificacion: number; total: number }>(
        `SELECT a.calificacion, COUNT(*)::int AS total
           FROM aportes a
           JOIN campana_revisores cr ON cr.campana_id = a.campaign_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
          WHERE a.first_pass_by_user_id = $1 AND a.status = 'aceptado' AND a.calificacion BETWEEN 1 AND 5
          GROUP BY a.calificacion`,
        [usuarioId],
      ),
      serieDeTiempo({
        fuente: `SELECT a.reviewed_at AS t, a.status AS s
                   FROM aportes a
                   JOIN campana_revisores cr ON cr.campana_id = a.campaign_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
                  WHERE a.first_pass_by_user_id = $1 AND a.status IN ('aceptado', 'rechazado') AND a.reviewed_at IS NOT NULL`,
        parametros: [usuarioId],
        series: ["aceptado", "rechazado"],
        periodo,
      }),
      pool.query<{ aceptados: number; rechazados: number; pendientes: number }>(
        `SELECT COUNT(*) FILTER (WHERE a.status = 'aceptado')::int AS aceptados,
                COUNT(*) FILTER (WHERE a.status = 'rechazado')::int AS rechazados,
                (SELECT COUNT(*)::int
                   FROM campana_revisores cr_p
                   JOIN campanas c_p ON c_p.id = cr_p.campana_id
                   JOIN aportes a_p ON a_p.campaign_id = c_p.id
                  WHERE cr_p.usuario_id = $1 AND cr_p.estado = 'aceptado'
                    AND a_p.status = 'pendiente' AND a_p.user_id IS DISTINCT FROM cr_p.usuario_id
                    AND NOT (c_p.status = ANY($2::text[]))) AS pendientes
           FROM aportes a
           JOIN campana_revisores cr ON cr.campana_id = a.campaign_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
          WHERE a.first_pass_by_user_id = $1 AND a.status IN ('aceptado', 'rechazado')
            AND ${condicionDePeriodo("a.reviewed_at", "$3", "$4")}`,
        [usuarioId, terminados, ...parametrosDelPeriodo(periodo)],
      ),
      serieDeMediana({
        fuente: `SELECT a.reviewed_at AS t,
                        EXTRACT(EPOCH FROM a.reviewed_at - a.submitted_at) AS v
                   FROM aportes a
                   JOIN campana_revisores cr ON cr.campana_id = a.campaign_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
                  WHERE a.first_pass_by_user_id = $1 AND a.status IN ('aceptado', 'rechazado')
                    AND a.reviewed_at IS NOT NULL`,
        parametros: [usuarioId],
        periodo,
      }),
      pool.query<{ id: number; nombre: string; revisados: number }>(
        `SELECT c.id, c.name AS nombre, COUNT(*)::int AS revisados
           FROM aportes a
           JOIN campana_revisores cr ON cr.campana_id = a.campaign_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
           JOIN campanas c ON c.id = a.campaign_id
          WHERE a.first_pass_by_user_id = $1 AND a.status IN ('aceptado', 'rechazado')
            AND ${condicionDePeriodo("a.reviewed_at", "$2", "$3")}
          GROUP BY c.id, c.name
          ORDER BY revisados DESC, c.name ASC`,
        [usuarioId, ...parametrosDelPeriodo(periodo)],
      ),
      pool.query<{ clave: "0-3" | "4-7" | "8-15" | "16-30" | "mas-30"; cantidad: number }>(
        `SELECT clave, COUNT(*)::int AS cantidad
           FROM (
             SELECT CASE
                      WHEN EXTRACT(EPOCH FROM NOW() - a.submitted_at) <= 3 * 86400 THEN '0-3'
                      WHEN EXTRACT(EPOCH FROM NOW() - a.submitted_at) <= 7 * 86400 THEN '4-7'
                      WHEN EXTRACT(EPOCH FROM NOW() - a.submitted_at) <= 15 * 86400 THEN '8-15'
                      WHEN EXTRACT(EPOCH FROM NOW() - a.submitted_at) <= 30 * 86400 THEN '16-30'
                      ELSE 'mas-30'
                    END AS clave
               FROM campana_revisores cr
               JOIN campanas c ON c.id = cr.campana_id
               JOIN aportes a ON a.campaign_id = c.id
              WHERE cr.usuario_id = $1 AND cr.estado = 'aceptado'
                AND a.status = 'pendiente' AND a.user_id IS DISTINCT FROM cr.usuario_id
                AND NOT (c.status = ANY($2::text[]))
           ) pendientes
          GROUP BY clave`,
        [usuarioId, terminados],
      ),
      pool.query<{ dia: string; aceptados: number; rechazados: number }>(
        `SELECT to_char((a.reviewed_at AT TIME ZONE $2)::date, 'YYYY-MM-DD') AS dia,
                COUNT(*) FILTER (WHERE a.status = 'aceptado')::int AS aceptados,
                COUNT(*) FILTER (WHERE a.status = 'rechazado')::int AS rechazados
           FROM aportes a
           JOIN campana_revisores cr ON cr.campana_id = a.campaign_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
          WHERE a.first_pass_by_user_id = $1 AND a.status IN ('aceptado', 'rechazado')
            AND ${condicionDePeriodo("a.reviewed_at", "$3", "$4")}
          GROUP BY (a.reviewed_at AT TIME ZONE $2)::date
          ORDER BY dia`,
        [usuarioId, ZONA_DE_CAMPANAS, ...parametrosDelPeriodo(periodo)],
      ),
      pool.query<{ file_type: string; cantidad: number }>(
        `SELECT a.file_type, COUNT(*)::int AS cantidad
           FROM aportes a
           JOIN campana_revisores cr ON cr.campana_id = a.campaign_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
          WHERE a.first_pass_by_user_id = $1 AND a.status IN ('aceptado', 'rechazado')
            AND ${condicionDePeriodo("a.reviewed_at", "$2", "$3")}
          GROUP BY a.file_type
          ORDER BY cantidad DESC, a.file_type`,
        [usuarioId, ...parametrosDelPeriodo(periodo)],
      ),
    ]);

    const pendientes = pendientesR.rows[0];
    const decisiones = decisionesR.rows[0];
    const distribucion = distribucionR.rows[0];
    const clavesAntiguedad = ["0-3", "4-7", "8-15", "16-30", "mas-30"] as const;
    const cantidadesAntiguedad = new Map(antiguedadR.rows.map((fila) => [fila.clave, Number(fila.cantidad)]));
    const diasActividad = actividadDiariaR.rows.map((fila) => ({
      dia: fila.dia,
      aceptados: Number(fila.aceptados),
      rechazados: Number(fila.rechazados),
    }));
    const porTipo = tiposR.rows.flatMap((fila) => {
      const tipo = esTipo(fila.file_type);
      return tipo ? [{ tipo, cantidad: Number(fila.cantidad) }] : [];
    });
    const desdeActividad =
      periodo.clave === "historico" ? diasActividad[0]?.dia ?? parametrosDelPeriodo(periodo)[1] : parametrosDelPeriodo(periodo)[0];
    const porEstrellas = [0, 0, 0, 0, 0];
    for (const fila of estrellasR.rows) porEstrellas[Number(fila.calificacion) - 1] = Number(fila.total);

    return {
      campanas: Number(campanasR.rows[0]?.total ?? 0),
      porRevisar: Number(pendientes?.pendientes ?? 0),
      pendienteMasAntiguo: pendientes?.mas_antiguo ? new Date(pendientes.mas_antiguo).toISOString() : null,
      aceptados: Number(decisiones?.aceptados ?? 0),
      rechazados: Number(decisiones?.rechazados ?? 0),
      revisados: Number(decisiones?.aceptados ?? 0),
      revisadosEnPeriodo: Number(decisiones?.en_periodo ?? 0),
      hoy: Number(decisiones?.hoy ?? 0),
      semana: Number(decisiones?.semana ?? 0),
      medianaDeRespuesta: decisiones?.mediana == null ? null : Number(decisiones.mediana),
      promedioDeEstrellas: decisiones?.promedio == null ? null : Number(decisiones.promedio),
      porEstrellas,
      actividad: actividadR,
      distribucion: {
        aceptados: Number(distribucion?.aceptados ?? 0),
        rechazados: Number(distribucion?.rechazados ?? 0),
        pendientes: Number(distribucion?.pendientes ?? 0),
      },
      respuestaPorPeriodo: respuestaR,
      porCampana: campanasConRevisionesR.rows.map((fila) => ({
        id: Number(fila.id),
        nombre: fila.nombre,
        revisados: Number(fila.revisados),
      })),
      antiguedadPendientes: clavesAntiguedad.map((clave) => ({ clave, cantidad: cantidadesAntiguedad.get(clave) ?? 0 })),
      actividadDiaria: {
        desde: desdeActividad,
        hasta: parametrosDelPeriodo(periodo)[1],
        dias: diasActividad,
      },
      porTipo,
    };
  } catch (error) {
    console.error("No se pudo armar el dashboard del revisor", error);
    return null;
  }
}
