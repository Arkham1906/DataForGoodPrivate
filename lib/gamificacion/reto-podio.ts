// Podio del Reto del día (2026-12-04; lienzo «6. Reto del día» aprobado el mismo día; patch 14). SOLO SERVIDOR.
// Documento: claude/reto-podio-implementacion.md.
//
// v2 (2026-12-06, lienzo «14. Reto del día v2»): el podio ordena por MISIONES con aporte aceptado antes del cierre; empate:
// mejor promedio de estrellas y luego quien llegó antes a esa cantidad. Un reto queda CONFIRMADO (racha de retos, medalla
// Retador) cuando tiene 3 misiones con aporte aceptado. Un aporte rechazado solo deja de contar (se avisa).
// Reglas de la v1 que siguen:
//   - El podio de un día se cierra UNA sola vez, a las 12:00 (Tepic) del día siguiente (lib/datos/reto-del-dia.json), y ya no
//     cambia. Entran los retos confirmados antes de esa hora; los que se aceptan después no entran al podio (la racha y la
//     medalla Retador, en el patch 15, sí los contarán).
//   - La tabla muestra «Nombre I.», nunca EXP (RF-GAM-91). Quien se ocultó de líderes no aparece ni ve su ventana (RF-GAM-95).
//     Cada persona ve su lugar, nunca «cuánto le falta» (RF-GAM-93).
//   - El cierre es perezoso e idempotente: lo hace la primera lectura posterior a las 12:00 (`cerrarPodiosPendientes`).

import { pool } from "@/lib/db";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { evaluarProgresoDe } from "./evaluacion";
import { TEXTOS } from "./textos";
import { hoyEnTepic, ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import {
  SQL_PERSONA_ELEGIBLE,
  aLider,
  estaOcultoEnLideres,
} from "./clasificacion";
import { rachaDeRetos } from "./reto-racha";
import { LIDERES_POR_PAGINA, nombreParaMostrar, type Lider } from "./tipos";
import {
  HORA_DE_CIERRE,
  MISIONES_PARA_RECOMPENSA,
  type FilaDelPodio,
  type LineaDelPodio,
  type ResumenDelPodio,
} from "./reto-tipos";

type Consulta = Pick<import("pg").PoolClient, "query">;

/** Instante de cierre del podio de `d.fecha`: las 12:00 del día siguiente en Tepic. Constantes: no vienen de la persona. */
const sqlCierre = (alias: string) =>
  `(((${alias}.fecha + 1) + make_interval(hours => ${HORA_DE_CIERRE})) AT TIME ZONE '${ZONA_DE_CAMPANAS}')`;

// Una fila por misión. Las participaciones anteriores guardaban un único aporteId.
const revisionPorMision = `CROSS JOIN LATERAL (
  SELECT CASE WHEN bool_or(a.status = 'rechazado') THEN 'rechazado'
              WHEN count(*) = count(a.id) FILTER (WHERE a.status = 'aceptado') AND count(*) > 0 THEN 'aceptado'
              ELSE 'pendiente' END AS status,
         max(a.reviewed_at) AS reviewed_at, avg(a.calificacion) AS calificacion, count(*) AS cantidad
    FROM jsonb_array_elements_text(COALESCE(e->'aporteIds',
           CASE WHEN e->>'aporteId' IS NULL THEN '[]'::jsonb ELSE jsonb_build_array(e->>'aporteId') END)) id_aporte(valor)
    LEFT JOIN aportes a ON a.id = id_aporte.valor::int
) revision`;

export async function conteoDelReto(client: Consulta, participacionId: number) {
  const { rows } = await client.query<{ confirmadas: number; pendientes: number }>(
    `SELECT count(*) FILTER (WHERE revision.status='aceptado')::int AS confirmadas,
            count(*) FILTER (WHERE revision.status='pendiente')::int AS pendientes
       FROM reto_participaciones p CROSS JOIN LATERAL jsonb_array_elements(p.pasos) e
       ${revisionPorMision} WHERE p.id=$1 AND e->>'cumplidoEn' IS NOT NULL AND revision.cantidad > 0`, [participacionId]);
  return rows[0];
}

/**
 * Con 3 misiones de aporte aceptado el reto queda confirmado: `confirmado_en` = la hora en que se aceptó el tercero (o la
 * de cumplirlo, si ya lo estaba). Dentro de la transacción de quien llama. Devuelve "confirmado" solo la vez que lo confirma.
 */
export async function reevaluarConfirmacion(
  client: Consulta,
  participacionId: number,
): Promise<"confirmado" | null> {
  const bloqueo = await client.query(`SELECT id FROM reto_participaciones WHERE id=$1
    AND estado IN ('en_curso','terminado') AND confirmado_en IS NULL FOR UPDATE`, [participacionId]);
  if (!bloqueo.rowCount) return null;
  const tercero = await client.query<{ hora: string }>(
    `SELECT revision.reviewed_at AS hora FROM reto_participaciones p CROSS JOIN LATERAL jsonb_array_elements(p.pasos) e
     ${revisionPorMision} WHERE p.id=$1 AND e->>'cumplidoEn' IS NOT NULL AND revision.status='aceptado'
     ORDER BY revision.reviewed_at OFFSET $2 LIMIT 1`, [participacionId, MISIONES_PARA_RECOMPENSA - 1]);
  if (!tercero.rows[0]) return null;
  await client.query(`UPDATE reto_participaciones SET confirmado_en = COALESCE($2::timestamptz, NOW()) WHERE id = $1`, [
    participacionId,
    tercero.rows[0].hora,
  ]);
  return "confirmado";
}

/** Tras confirmar un reto cambia la racha de retos: se evalúa la medalla Retador. Nunca lanza. */
export async function evaluarTrasConfirmar(usuarioId: number): Promise<void> {
  try {
    await evaluarProgresoDe(usuarioId);
  } catch (error) {
    console.error(`Error evaluando la medalla Retador del usuario ${usuarioId}`, error);
  }
}

/** Una decisión sobre un aporte: si era de un reto terminado sin confirmar, se revisa. Nunca lanza: la revisión ya está guardada. */
export async function revisarRetoDelAporte(
  usuarioId: number,
  aporteId: string | number,
): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<{ id: number; rechazado: boolean }>(
      `SELECT p.id, EXISTS (SELECT 1 FROM aportes a WHERE a.id = $2::int AND a.status = 'rechazado') AS rechazado
         FROM reto_participaciones p
        WHERE p.usuario_id = $1 AND p.estado IN ('en_curso', 'terminado')
          AND (p.pasos @> jsonb_build_array(jsonb_build_object('aporteId', $2::text)) OR
               p.pasos @> jsonb_build_array(jsonb_build_object('aporteIds', jsonb_build_array($2::text))))`,
      [usuarioId, String(aporteId)],
    );
    const resultados: Array<"confirmado" | null> = [];
    for (const fila of rows) resultados.push(await reevaluarConfirmacion(client, fila.id));
    await client.query("COMMIT");
    // v2: un aporte rechazado solo deja de contar para el podio; se avisa una vez por aporte.
    if (rows.some((f) => f.rechazado)) {
      await notificar({
        usuarioId,
        tipo: "reto_no_confirmado",
        titulo: TEXTOS.reto.podio.aviso.rechazadoTitulo,
        mensaje: TEXTOS.reto.podio.aviso.rechazadoMensaje,
        enlace: "/inicio",
      });
    }
    if (resultados.includes("confirmado")) await evaluarTrasConfirmar(usuarioId);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`Error confirmando el reto del aporte ${aporteId}`, error);
  } finally {
    client.release();
  }
}

/** Cierra el podio de una fecha una sola vez; si otro proceso ya lo cerró, no hace nada. */
async function cerrarPodio(fecha: string): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const marca = await client.query(
      `INSERT INTO reto_podio_cierres (fecha) VALUES ($1) ON CONFLICT (fecha) DO NOTHING RETURNING fecha`,
      [fecha],
    );
    if (!marca.rowCount) return void (await client.query("ROLLBACK"));
    // v2: misiones con aporte aceptado antes del cierre; empate: estrellas, luego quien llegó antes a esa cantidad.
    const dentro = await client.query(
      `INSERT INTO reto_podio (fecha, usuario_id, orden, segundos, misiones, estrellas)
       SELECT $1::date, x.usuario_id,
              ROW_NUMBER() OVER (ORDER BY x.misiones DESC, x.estrellas DESC NULLS LAST, x.llegada, x.usuario_id),
              0, x.misiones, x.estrellas
         FROM (SELECT p.usuario_id, COUNT(*)::int AS misiones, ROUND(AVG(revision.calificacion), 2) AS estrellas,
                      MAX((e->>'cumplidoEn')::timestamptz) AS llegada
                 FROM reto_participaciones p
                 JOIN reto_dia d ON d.fecha = p.fecha
                 CROSS JOIN LATERAL jsonb_array_elements(p.pasos) e
                 ${revisionPorMision}
                WHERE p.fecha = $1 AND p.estado IN ('en_curso', 'terminado') AND e->>'cumplidoEn' IS NOT NULL
                  AND revision.status = 'aceptado' AND revision.reviewed_at < ${sqlCierre("d")}
                GROUP BY p.usuario_id) x`,
      [fecha],
    );
    await client.query(
      `UPDATE reto_podio_cierres SET participantes = $2 WHERE fecha = $1`,
      [fecha, dentro.rowCount ?? 0],
    );
    await client.query("COMMIT");
    await avisarDelPodio(fecha);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** Avisa a quien quedó en el podio, con el lugar entre quienes aparecen. Solo si el cierre es de hoy (no avisa de días viejos). */
async function avisarDelPodio(fecha: string): Promise<void> {
  try {
    const { rows } = await pool.query<{ usuario_id: number; lugar: number; de: number }>(
      `WITH r AS (
         SELECT p.usuario_id, (ROW_NUMBER() OVER (ORDER BY p.orden))::int AS lugar, (COUNT(*) OVER ())::int AS de
           FROM reto_podio p JOIN usuarios u ON u.id = p.usuario_id
          WHERE p.fecha = $1 AND ${SQL_PERSONA_ELEGIBLE}
       )
       SELECT r.* FROM r JOIN reto_dia d ON d.fecha = $1 WHERE ${sqlCierre("d")} > NOW() - interval '24 hours'`,
      [fecha],
    );
    const A = TEXTOS.reto.podio.aviso;
    await Promise.all(
      rows.map((r) =>
        notificar({
          usuarioId: r.usuario_id,
          tipo: "reto_podio",
          titulo: A.podioTitulo,
          mensaje: r.lugar <= 3 ? A.podioCorona(r.lugar, TEXTOS.reto.podio.hora) : A.podioMensaje(r.lugar, r.de),
          enlace: "/progreso/leaderboard?categoria=reto",
        }),
      ),
    );
  } catch (error) {
    console.error(`Error avisando del podio del ${fecha}`, error);
  }
}

/** Solo herramientas de prueba (lib/gamificacion/pruebas.ts): cierra el podio de esa fecha sin esperar a las 12:00 del día siguiente. */
export async function cerrarPodioAhora(fecha: string): Promise<void> {
  await cerrarPodio(fecha);
}

/** Cierra los podios cuya hora ya pasó y siguen abiertos. Nunca lanza. */
export async function cerrarPodiosPendientes(): Promise<void> {
  try {
    const { rows } = await pool.query<{ fecha: string }>(
      `SELECT d.fecha::text AS fecha FROM reto_dia d
        WHERE ${sqlCierre("d")} <= NOW() AND NOT EXISTS (SELECT 1 FROM reto_podio_cierres c WHERE c.fecha = d.fecha)
        ORDER BY d.fecha`,
    );
    for (const { fecha } of rows) await cerrarPodio(fecha);
  } catch (error) {
    console.error("Error cerrando el podio del reto del día", error);
  }
}

/** Fecha del último podio cerrado, o null si aún no hay ninguno. */
export async function ultimoPodioCerrado(): Promise<string | null> {
  const { rows } = await pool.query<{ fecha: string }>(
    `SELECT fecha::text AS fecha FROM reto_podio_cierres ORDER BY fecha DESC LIMIT 1`,
  );
  return rows[0]?.fecha ?? null;
}

/** El podio cerrado de una fecha sin quien se ocultó: las 3 primeras personas y el lugar de `usuarioId`. */
export async function resumenDelPodio(
  fecha: string,
  usuarioId: number,
): Promise<ResumenDelPodio> {
  const { rows } = await pool.query<{
    id: number;
    nombre: string;
    apellidos: string;
    misiones: number;
    lugar: number;
    de: number;
  }>(
    `WITH r AS (
       SELECT p.usuario_id, COALESCE(p.misiones, 0) AS misiones, (ROW_NUMBER() OVER (ORDER BY p.orden))::int AS lugar, (COUNT(*) OVER ())::int AS de
         FROM reto_podio p JOIN usuarios u ON u.id = p.usuario_id
        WHERE p.fecha = $1 AND ${SQL_PERSONA_ELEGIBLE}
     )
     SELECT u.id, u.nombre, u.apellidos, r.misiones, r.lugar, r.de
       FROM r JOIN usuarios u ON u.id = r.usuario_id
      WHERE r.lugar <= 3 OR r.usuario_id = $2
      ORDER BY r.lugar`,
    [fecha, usuarioId],
  );
  const filas: FilaDelPodio[] = rows.map((f) => ({
    usuarioId: f.id,
    nombre: nombreParaMostrar(f.nombre, f.apellidos),
    lugar: f.lugar,
    misiones: f.misiones,
    esYo: f.id === usuarioId,
  }));
  const yo = filas.find((f) => f.esYo);
  return {
    fecha,
    de: rows[0]?.de ?? 0,
    lideres: filas.filter((f) => f.lugar <= 3),
    yo: yo ? { lugar: yo.lugar, misiones: yo.misiones } : null,
    racha: (await rachaDeRetos(pool, usuarioId)).actual,
  };
}

/**
 * «Así quedó el podio»: la ventana del último podio cerrado para quien terminó ese reto, entró y aún no la ve. Solo del
 * último cierre (no se acumulan días sin abrir la app). null si no toca o la persona no aparece (se ocultó).
 */
export async function ventanaDelPodio(
  usuarioId: number,
): Promise<ResumenDelPodio | null> {
  await cerrarPodiosPendientes();
  const { rows } = await pool.query<{ fecha: string; corona_vigente: boolean; dias_desde_cierre: number }>(
    `SELECT c.fecha::text AS fecha, ${sqlCierre("c")} > NOW() - interval '24 hours' AS corona_vigente,
            ($2::date - (c.fecha + 1))::int AS dias_desde_cierre
       FROM reto_podio_cierres c
       JOIN reto_participaciones p ON p.fecha = c.fecha AND p.usuario_id = $1
      WHERE c.fecha = (SELECT MAX(fecha) FROM reto_podio_cierres)
        AND p.estado = 'terminado' AND p.podio_visto_en IS NULL
        AND EXISTS (SELECT 1 FROM reto_podio rp WHERE rp.fecha = c.fecha AND rp.usuario_id = $1)`,
    [usuarioId, hoyEnTepic()],
  );
  if (!rows[0]) return null;
  const resumen = await resumenDelPodio(rows[0].fecha, usuarioId);
  if (!resumen.yo) return null;
  // El top 3 ve la celebración de la corona en lugar de la ventana del podio (si su corona sigue vigente).
  if (resumen.yo.lugar <= 3 && rows[0].corona_vigente) {
    return { ...resumen, coronaHasta: rows[0].dias_desde_cierre <= 0 ? "manana" : "hoy" };
  }
  return resumen;
}

/** Marca vista la ventana del podio de esa fecha (solo de la persona y solo una vez). */
export async function marcarPodioVisto(
  usuarioId: number,
  fecha: string,
): Promise<void> {
  await pool.query(
    `UPDATE reto_participaciones SET podio_visto_en = NOW() WHERE usuario_id = $1 AND fecha = $2 AND podio_visto_en IS NULL`,
    [usuarioId, fecha],
  );
}

/**
 * La línea de Inicio sobre el podio: del reto terminado más reciente de hoy o de ayer. null si no hay, si ya pasó de
 * ayer o si la persona se ocultó de líderes (RF-GAM-95).
 */
export async function lineaDelPodio(
  usuarioId: number,
): Promise<LineaDelPodio | null> {
  try {
    await cerrarPodiosPendientes();
    const hoy = hoyEnTepic();
    // v2: del reto más reciente de hoy o de ayer con alguna misión, cuántas tienen el aporte aceptado, pendiente o rechazado.
    const { rows } = await pool.query<{
      fecha: string;
      aceptadas: number;
      pendientes: number;
      cerrado: boolean;
      en_podio: boolean;
      dias: number;
    }>(
      `SELECT p.fecha::text AS fecha,
              COUNT(*) FILTER (WHERE revision.status = 'aceptado')::int AS aceptadas,
              COUNT(*) FILTER (WHERE revision.status = 'pendiente')::int AS pendientes,
              EXISTS (SELECT 1 FROM reto_podio_cierres c WHERE c.fecha = p.fecha) AS cerrado,
              EXISTS (SELECT 1 FROM reto_podio rp WHERE rp.fecha = p.fecha AND rp.usuario_id = p.usuario_id) AS en_podio,
              ($2::date - p.fecha)::int AS dias
         FROM reto_participaciones p
         CROSS JOIN LATERAL jsonb_array_elements(p.pasos) e
         ${revisionPorMision}
        WHERE p.usuario_id = $1 AND p.estado IN ('en_curso', 'terminado') AND p.fecha >= $2::date - 1
          AND e->>'cumplidoEn' IS NOT NULL AND revision.cantidad > 0
        GROUP BY p.fecha, p.usuario_id
        ORDER BY p.fecha DESC LIMIT 1`,
      [usuarioId, hoy],
    );
    const fila = rows[0];
    if (!fila || (await estaOcultoEnLideres(usuarioId))) return null;
    const base = { fecha: fila.fecha, cierraHoy: fila.dias > 0 };
    if (!fila.cerrado) {
      return { ...base, caso: fila.pendientes > 0 ? "en_revision" : fila.aceptadas > 0 ? "espera_cierre" : "rechazado" };
    }
    if (fila.en_podio) {
      const resumen = await resumenDelPodio(fila.fecha, usuarioId);
      return resumen.yo ? { ...base, caso: "en_podio", lugar: resumen.yo.lugar, de: resumen.de } : null;
    }
    return { ...base, caso: fila.aceptadas > 0 ? "tarde" : fila.pendientes > 0 ? "no_alcanzo" : "rechazado" };
  } catch (error) {
    console.error(
      `Error leyendo la línea del podio del usuario ${usuarioId}`,
      error,
    );
    return null;
  }
}

export type ClasificacionDelReto = {
  /** Fecha del reto cuyos resultados se muestran; null si todavía no se cierra ningún podio. */
  fecha: string | null;
  lideres: Lider[];
  total: number;
  /** Dónde quedó quien mira (sin «cuánto falta»: RF-GAM-93); null si no aparece. */
  yo: { lugar: number } | null;
  /** Hay un podio más reciente que aún no se cierra (sale a las 12:00). */
  haySiguiente: boolean;
};

/** La tabla de «Reto del día»: el último podio cerrado, paginado, sin quien se ocultó. */
export async function obtenerClasificacionDelReto(opciones: {
  pagina?: number;
  porPagina?: number;
  /** Cuántas personas saltar; sustituye a `pagina` para pedir un tramo cualquiera. */
  desplazamiento?: number;
  usuarioId: number;
}): Promise<ClasificacionDelReto> {
  const vacio: ClasificacionDelReto = {
    fecha: null,
    lideres: [],
    total: 0,
    yo: null,
    haySiguiente: false,
  };
  try {
    await cerrarPodiosPendientes();
    const fecha = await ultimoPodioCerrado();
    const siguiente = await pool.query<{ hay: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM reto_dia d WHERE NOT EXISTS (SELECT 1 FROM reto_podio_cierres c WHERE c.fecha = d.fecha)) AS hay`,
    );
    const haySiguiente = !!siguiente.rows[0]?.hay;
    if (!fecha) return { ...vacio, haySiguiente };
    const pagina = Math.max(1, Math.floor(opciones.pagina ?? 1));
    const { rows } = await pool.query<{
      id: number;
      nombre: string;
      apellidos: string;
      avatar: string | null;
      avatar_foto: string | null;
      valor: number;
      lugar: number;
      total: number;
    }>(
      `WITH r AS (
         SELECT p.usuario_id, COALESCE(p.misiones, 0) AS misiones, (ROW_NUMBER() OVER (ORDER BY p.orden))::int AS lugar, (COUNT(*) OVER ())::int AS total
           FROM reto_podio p JOIN usuarios u ON u.id = p.usuario_id
          WHERE p.fecha = $1 AND ${SQL_PERSONA_ELEGIBLE}
       )
       SELECT u.id, u.nombre, u.apellidos, u.avatar, u.avatar_foto, r.misiones AS valor, r.lugar, r.total
         FROM r JOIN usuarios u ON u.id = r.usuario_id
        ORDER BY r.lugar
        LIMIT $2 OFFSET $3`,
      [fecha, opciones.porPagina ?? LIDERES_POR_PAGINA, opciones.desplazamiento ?? (pagina - 1) * LIDERES_POR_PAGINA],
    );
    const yo = await resumenDelPodio(fecha, opciones.usuarioId);
    return {
      fecha,
      lideres: rows.map((f) => aLider({ ...f, valor: f.valor }, "reto")),
      total: rows[0]?.total ?? yo.de,
      yo: yo.yo ? { lugar: yo.yo.lugar } : null,
      haySiguiente,
    };
  } catch (error) {
    console.error("Error leyendo la clasificación del reto del día", error);
    return vacio;
  }
}

/**
 * Quién lleva hoy la corona: las 3 primeras personas visibles del último podio cerrado, durante 24 horas desde su cierre
 * (hasta que se cierra el siguiente, que es a las 12:00 del día después). Respeta quien se ocultó (RF-GAM-95).
 */
export async function coronasVigentes(): Promise<Set<number>> {
  try {
    await cerrarPodiosPendientes();
    const { rows } = await pool.query<{ usuario_id: number }>(
      `WITH ultimo AS (
         SELECT c.fecha FROM reto_podio_cierres c JOIN reto_dia d ON d.fecha = c.fecha
          WHERE ${sqlCierre("d")} > NOW() - interval '24 hours' ORDER BY c.fecha DESC LIMIT 1
       ), r AS (
         SELECT p.usuario_id, (ROW_NUMBER() OVER (ORDER BY p.orden))::int AS lugar
           FROM reto_podio p JOIN ultimo ON ultimo.fecha = p.fecha JOIN usuarios u ON u.id = p.usuario_id
          WHERE ${SQL_PERSONA_ELEGIBLE}
       )
       SELECT usuario_id FROM r WHERE lugar <= 3`,
    );
    return new Set(rows.map((r) => r.usuario_id));
  } catch (error) {
    console.error("Error leyendo las coronas del reto del día", error);
    return new Set();
  }
}
