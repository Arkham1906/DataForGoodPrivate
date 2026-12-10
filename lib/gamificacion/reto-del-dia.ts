// Reto del día. SOLO SERVIDOR.
// v1 (2026-12-04, claude/reto-del-dia-implementacion.md): 3 pasos en 30 minutos.
// v2 (2026-12-06; lienzo «14. Reto del día v2»; decisiones en claude/decisiones-reto-v2-2026-12-06.md), a pedido del
// Doctor y del responsable:
//   - La persona pulsa «Empezar» cuando quiera, los 7 días. Tiene 6 horas (lib/datos/reto-del-dia.json), sin pasar de la
//     medianoche de Tepic: solo cuenta lo de ese día. Una vez al día.
//   - Siempre hay 3 misiones a la vista («envía una foto a X») y cualquiera se puede completar; la que se completa se
//     sustituye por otra, sin fin (ajuste del responsable, 2026-12-06). Salen de sus
//     subtemáticas (usuario_etiquetas) o temáticas (usuarios.intereses) cuando hay campañas de ellas; si no, de cualquiera.
//     Hasta dos misiones por campaña, respetando las cuotas de participación.
//   - Solo 3 al día dan EXP y cuentan para el rango (2026-12-09): son las primeras en salir, al azar entre las más
//     exigentes (reto-del-dia.json, deRango). «Cambiar» una de ellas da otra igual. Las demás cuentan para el podio.
//   - Un aporte enviado con el reloj corriendo cumple la misión por hacer de su campaña y su tipo. Al completar 3, la
//     persona elige potenciador o protector (recompensa = 'por_elegir' hasta que elige; inventario.ts).
//   - Al acabarse el tiempo: 'terminado' si completó al menos una, 'vencido' si ninguna. El podio (reto-podio.ts) cuenta las
//     misiones cuyo aporte se aceptó.
// El reloj es el de la base (RNF-GAM-12). Los aportes anónimos no cuentan (RN-GAM-26): solo se llama desde /api/aportes.

import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { hoyEnTepic, ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { idsDeCampanasConBaneo } from "@/lib/campanas/baneos";
import { opcionesDeRecompensaDelReto } from "./inventario";
import { conteoDelReto, evaluarTrasConfirmar, marcarPodioVisto, reevaluarConfirmacion, ventanaDelPodio } from "./reto-podio";
import {
  MISIONES_DE_RANGO,
  MISIONES_PARA_RECOMPENSA,
  MISIONES_POR_CAMPANA,
  type AvanceDelReto,
  type CelebracionDelReto,
  type MomentoDelReto,
  type RecompensaDelReto,
  type PasoDelReto,
  type RetoDeHoy,
  type RetoVisto,
  type TipoDePaso,
} from "./reto-tipos";
import CATALOGO from "@/lib/datos/misiones.json";
import CONFIGURACION from "@/lib/datos/reto-del-dia.json";

type Consulta = Pick<PoolClient, "query">;

const MINUTOS = Number(CONFIGURACION.minutos);
const VISIBLES = Number(CONFIGURACION.visibles);

type Candidato = {
  tematica: string;
  cupo: number;
  campanaId: string;
  campana: string;
  tipo: TipoDePaso;
  /** 2: comparte una subtemática con la persona; 1: es de una de sus temáticas; 0: ninguna. */
  afinidad: number;
};
type PasoGuardado = {
  tematica?: string;
  titulo?: string;
  objetivo?: number;
  aporteIds?: string[];
  exp?: number;
  clave?: string;
  minCaracteres?: number;
  rango?: boolean;
  campanaId: string;
  campana: string;
  tipo: TipoDePaso;
  cumplidoEn: string | null;
  aporteId?: string | null;
};

/** Las guardadas antes del tope no traen `rango`: las del catálogo contaban todas. */
const esDeRango = (p: PasoGuardado) => p.rango ?? Boolean(p.titulo);

/** Campañas activas con un tipo de dato que aún admite aportes de esta persona, con su afinidad. */
async function candidatos(client: Consulta, usuarioId: number): Promise<Candidato[]> {
  const baneadas = [...(await idsDeCampanasConBaneo(usuarioId))];
  const { rows } = await client.query<{ id: string; name: string; tipo: TipoDePaso; tematica: string; cupo: number; afinidad: number }>(
    `SELECT c.id::text AS id, c.name, t.tipo, c.tematica,
            LEAST(c.quota_per_user - (SELECT COUNT(*) FROM aportes a WHERE a.campaign_id=c.id AND a.user_id=$1),
                  t.limite - t.enviados,
                  t.cuota_por_persona - (SELECT COUNT(*) FROM aportes a WHERE a.campaign_id=c.id AND a.user_id=$1 AND a.file_type=t.tipo)) AS cupo,
            CASE
              WHEN EXISTS (SELECT 1 FROM campana_etiquetas ce JOIN usuario_etiquetas ue ON ue.etiqueta_id = ce.etiqueta_id
                            WHERE ce.campana_id = c.id AND ue.usuario_id = $1) THEN 2
              WHEN lower(c.tematica) IN (SELECT lower(x) FROM usuarios u, jsonb_array_elements_text(COALESCE(u.intereses, '[]'::jsonb)) x
                                          WHERE u.id = $1) THEN 1
              ELSE 0
            END AS afinidad
       FROM campanas c
       JOIN campana_tipos t ON t.campana_id = c.id
      WHERE c.status = 'activa'
        AND c.creator_id <> $1
        AND NOT (c.id = ANY($2::int[]))
        AND (t.limite IS NULL OR t.enviados < t.limite)
        AND (SELECT COUNT(*) FROM aportes a WHERE a.campaign_id = c.id AND a.user_id = $1) < c.quota_per_user
        AND (t.cuota_por_persona IS NULL
             OR (SELECT COUNT(*) FROM aportes a WHERE a.campaign_id = c.id AND a.user_id = $1 AND a.file_type = t.tipo) < t.cuota_por_persona)
      ORDER BY c.id, t.orden`,
    [usuarioId, baneadas],
  );
  return rows.map((r) => ({ campanaId: r.id, campana: r.name, tipo: r.tipo, tematica: r.tematica, cupo: Number(r.cupo), afinidad: Number(r.afinidad) }));
}

/** Generador con semilla (mulberry32): la misma persona, el mismo día y el mismo turno dan la misma misión. */
function azar(semilla: string): () => number {
  let h = 1779033703 ^ semilla.length;
  for (let i = 0; i < semilla.length; i++) {
    h = Math.imul(h ^ semilla.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * La siguiente misión: de una campaña con menos de MISIONES_POR_CAMPANA en este reto y, si se puede, de otra campaña que
 * las por hacer y la última cumplida. Primero las de más afinidad. null si ya no hay ninguna.
 */
function siguienteMision(disponibles: Candidato[], pasos: PasoGuardado[], rnd: () => number, evitar?: PasoGuardado): Candidato | null {
  const porCampana = new Map<string, number>();
  for (const p of pasos) porCampana.set(p.campanaId, (porCampana.get(p.campanaId) ?? 0) + 1);
  // Variedad: que no se repita la campaña de las por hacer ni la última cumplida, mientras se pueda.
  const repetidas = new Set(pasos.filter((p) => !p.cumplidoEn).map((p) => p.campanaId));
  const ultima = [...pasos].reverse().find((p) => p.cumplidoEn)?.campanaId;
  if (ultima) repetidas.add(ultima);
  const validas = disponibles.filter(
    (c) =>
      (porCampana.get(c.campanaId) ?? 0) < MISIONES_POR_CAMPANA &&
      !pasos.some((p) => !p.cumplidoEn && p.campanaId === c.campanaId && p.tipo === c.tipo) &&
      !(evitar && evitar.campanaId === c.campanaId && evitar.tipo === c.tipo),
  );
  if (validas.length === 0) return null;
  const mejorDe = (lista: Candidato[]) => {
    const mejor = Math.max(...lista.map((c) => c.afinidad));
    return lista.filter((c) => c.afinidad === mejor);
  };
  // Primero variedad con la mejor afinidad posible; si no hay otra campaña, se repite la de más afinidad.
  const variadas = validas.filter((c) => !repetidas.has(c.campanaId));
  const lista = variadas.length > 0 ? mejorDe(variadas) : mejorDe(validas);
  return lista[Math.floor(rnd() * lista.length)];
}

/** Completa las misiones por hacer hasta VISIBLES. */
function rellenar(disponibles: Candidato[], pasos: PasoGuardado[], semilla: string, evitar?: PasoGuardado): PasoGuardado[] {
  const salida = [...pasos];
  let turno = 0;
  while (salida.filter((p) => !p.cumplidoEn).length < VISIBLES) {
    const c = siguienteMision(disponibles, salida, azar(`${semilla}:${salida.length}:${turno++}`), evitar);
    if (!c) break;
    const deRango = salida.filter(esDeRango).length < MISIONES_DE_RANGO;
    const posibles = CATALOGO.misiones.filter((m) => m.activa && m.periodicidad === "diaria" &&
      ["formato", "cantidad", "interes", "detalle"].includes(m.grupo) && m.condicion.objetivo <= c.cupo &&
      (!m.condicion.tipos || m.condicion.tipos.includes(c.tipo)) && (!m.condicion.soloDeInteres || c.afinidad > 0));
    const exigentes = deRango ? posibles.filter((m) => CONFIGURACION.deRango.plantillas.includes(m.clave)) : [];
    const plantillas = exigentes.length > 0 ? exigentes : posibles;
    const elegir = azar(`${semilla}:plantilla:${salida.length}:${turno}`);
    const m = plantillas[Math.floor(elegir() * plantillas.length)];
    salida.push({ campanaId: c.campanaId, campana: c.campana, tipo: c.tipo, tematica: c.tematica,
      titulo: m?.nombre, clave: m?.clave, minCaracteres: m?.condicion.minCaracteres, objetivo: m?.condicion.objetivo ?? 1, rango: deRango && Boolean(m), exp: deRango ? (m?.recompensa?.cantidad ?? 0) : 0, cumplidoEn: null });
  }
  return salida;
}

/** Las misiones por hacer que ya no le sirven (cuota llena, campaña cerrada) se quitan; luego se rellena. */
function depurar(disponibles: Candidato[], pasos: PasoGuardado[], semilla: string): PasoGuardado[] {
  const sirve = (p: PasoGuardado) => disponibles.some((c) => c.campanaId === p.campanaId && c.tipo === p.tipo && c.cupo >= (p.objetivo ?? 1) - (p.aporteIds?.length ?? 0));
  return rellenar(disponibles, pasos.filter((p) => p.cumplidoEn || sirve(p)), semilla);
}

/** La fila de la fecha: la ancla del podio. Siempre existe desde que alguien la pide. */
async function asegurarDia(client: Consulta, fecha: string): Promise<void> {
  await client.query(
    `INSERT INTO reto_dia (fecha, pasos, minutos) VALUES ($1, '[]'::jsonb, $2) ON CONFLICT (fecha) DO NOTHING`,
    [fecha, MINUTOS],
  );
}

type Participacion = {
  id: number;
  estado: "pendiente" | "en_curso" | "terminado" | "vencido";
  pasos: PasoGuardado[];
  segundos_restantes: number | null;
  recompensa: RecompensaDelReto | null;
  ventana_vista_en: string | null;
  hasta: string | null;
};

const COLUMNAS = `id, estado, pasos, recompensa, ventana_vista_en,
  to_char(vence_en AT TIME ZONE '${ZONA_DE_CAMPANAS}', 'HH24:MI') AS hasta,
  CASE WHEN estado = 'en_curso' THEN GREATEST(0, CEIL(EXTRACT(EPOCH FROM (vence_en - NOW()))))::int END AS segundos_restantes`;

/** El fin del tiempo de quien empieza ahora: 6 horas, sin pasar de la medianoche de Tepic. */
const SQL_VENCE = `LEAST(NOW() + make_interval(hours => ${Number(CONFIGURACION.horas)}),
  ((NOW() AT TIME ZONE '${ZONA_DE_CAMPANAS}')::date + 1)::timestamp AT TIME ZONE '${ZONA_DE_CAMPANAS}')`;

/** Acaba los retos cuyo tiempo llegó a cero (de cualquier fecha): terminado con al menos una misión, vencido sin ninguna. */
async function vencerLasAgotadas(client: Consulta, usuarioId: number): Promise<void> {
  await client.query(
    `UPDATE reto_participaciones
        SET estado = CASE WHEN EXISTS (SELECT 1 FROM jsonb_array_elements(pasos) e WHERE e->>'cumplidoEn' IS NOT NULL)
                          THEN 'terminado' ELSE 'vencido' END,
            terminado_en = vence_en
      WHERE usuario_id = $1 AND estado = 'en_curso' AND vence_en <= NOW()`,
    [usuarioId],
  );
}

async function leerParticipacion(client: Consulta, usuarioId: number, fecha: string): Promise<Participacion | null> {
  const { rows } = await client.query<Participacion>(
    `SELECT ${COLUMNAS} FROM reto_participaciones WHERE usuario_id = $1 AND fecha = $2`,
    [usuarioId, fecha],
  );
  return rows[0] ?? null;
}

/** Las cumplidas primero (en el orden en que se cumplieron) y al final las por hacer. */
const aPasos = (pasos: PasoGuardado[]): PasoDelReto[] =>
  [...pasos.filter((p) => p.cumplidoEn), ...pasos.filter((p) => !p.cumplidoEn)].map((p) => ({
    campanaId: p.campanaId,
    campana: p.campana,
    tipo: p.tipo,
    titulo: p.titulo, tematica: p.tematica, objetivo: p.objetivo ?? 1, avance: p.aporteIds?.length ?? Number(!!p.cumplidoEn),
    deRango: esDeRango(p), exp: p.exp ?? 0,
    cumplidoEn: p.cumplidoEn,
  }));
const contarCumplidos = (pasos: PasoGuardado[]) => pasos.filter((p) => p.cumplidoEn).length;

/** «22:15»: hasta qué hora tendría quien empieza ahora. */
async function hastaSiEmpiezaAhora(): Promise<string | null> {
  const { rows } = await pool.query<{ hasta: string }>(
    `SELECT to_char((${SQL_VENCE}) AT TIME ZONE '${ZONA_DE_CAMPANAS}', 'HH24:MI') AS hasta`,
  );
  return rows[0]?.hasta ?? null;
}

/** El reto de hoy para esta persona, con lo que la pantalla necesita. Nunca lanza: sin datos, «sin reto». */
export async function retoDeHoy(usuarioId: number): Promise<RetoDeHoy> {
  const fecha = hoyEnTepic();
  const vacio: RetoDeHoy = {
    fecha,
    estado: "sin_reto",
    minutos: MINUTOS,
    pasos: [],
    cumplidos: 0,
    hasta: null,
    segundosRestantes: null,
    segundosTotales: null,
    recompensa: null,
  };
  try {
    await vencerLasAgotadas(pool, usuarioId);
    await asegurarDia(pool, fecha);
    const participacion = await leerParticipacion(pool, usuarioId, fecha);
    if (participacion && participacion.estado !== "pendiente") {
      let pasos = participacion.pasos;
      // En curso: se quitan las misiones que ya no le sirven y se rellena (una campaña pudo cerrarse o llenarse).
      if (participacion.estado === "en_curso") {
        const depurados = depurar(await candidatos(pool, usuarioId), pasos, `reto:${fecha}:${usuarioId}`);
        if (JSON.stringify(depurados) !== JSON.stringify(pasos)) {
          await pool.query(`UPDATE reto_participaciones SET pasos = $2::jsonb WHERE id = $1 AND estado = 'en_curso' AND pasos = $3::jsonb`, [
            participacion.id,
            JSON.stringify(depurados), JSON.stringify(pasos),
          ]);
          pasos = depurados;
        }
      }
      return {
        fecha,
        estado: participacion.estado,
        ...(await conteoDelReto(pool, participacion.id)),
        minutos: MINUTOS,
        pasos: participacion.estado === "en_curso" ? aPasos(pasos) : aPasos(pasos.filter((p) => p.cumplidoEn)),
        cumplidos: contarCumplidos(pasos),
        hasta: participacion.hasta,
        segundosRestantes: participacion.segundos_restantes,
        segundosTotales: null,
        recompensa: participacion.recompensa,
      };
    }
    if ((await candidatos(pool, usuarioId)).length === 0) return vacio;
    return { ...vacio, estado: "disponible", hasta: await hastaSiEmpiezaAhora() };
  } catch (error) {
    console.error(`Error leyendo el reto del día del usuario ${usuarioId}`, error);
    return vacio;
  }
}

/** «Empezar»: arranca su reloj de 6 horas con sus dos primeras misiones. Si ya empezó, devuelve cómo va (no reinicia). */
export async function empezarReto(usuarioId: number): Promise<RetoDeHoy> {
  const fecha = hoyEnTepic();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await vencerLasAgotadas(client, usuarioId);
    await asegurarDia(client, fecha);
    await client.query(
      `INSERT INTO reto_participaciones (fecha, usuario_id) VALUES ($1, $2) ON CONFLICT (fecha, usuario_id) DO NOTHING`,
      [fecha, usuarioId],
    );
    const bloqueada = await client.query<{ estado: string }>(
      `SELECT estado FROM reto_participaciones WHERE fecha = $1 AND usuario_id = $2 FOR UPDATE`,
      [fecha, usuarioId],
    );
    if (bloqueada.rows[0]?.estado === "pendiente") {
      const pasos = rellenar(await candidatos(client, usuarioId), [], `reto:${fecha}:${usuarioId}`);
      if (pasos.length > 0) {
        await client.query(
          `UPDATE reto_participaciones
              SET estado = 'en_curso', pasos = $3::jsonb, iniciado_en = NOW(), vence_en = ${SQL_VENCE},
                  ventana_vista_en = COALESCE(ventana_vista_en, NOW())
            WHERE fecha = $1 AND usuario_id = $2`,
          [fecha, usuarioId, JSON.stringify(pasos)],
        );
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`Error empezando el reto del día del usuario ${usuarioId}`, error);
  } finally {
    client.release();
  }
  return retoDeHoy(usuarioId);
}

/** «Cambiar»: la misión por hacer número `cual` (0, 1 o 2 en pantalla) se cambia por otra (no vuelve la misma). */
export async function cambiarMision(usuarioId: number, cual = 0): Promise<RetoDeHoy> {
  const fecha = hoyEnTepic();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await vencerLasAgotadas(client, usuarioId);
    const { rows } = await client.query<{ id: number; pasos: PasoGuardado[] }>(
      `SELECT id, pasos FROM reto_participaciones WHERE usuario_id = $1 AND fecha = $2 AND estado = 'en_curso' FOR UPDATE`,
      [usuarioId, fecha],
    );
    const fila = rows[0];
    const porHacer = fila ? fila.pasos.map((p, i) => (p.cumplidoEn ? -1 : i)).filter((i) => i >= 0) : [];
    const indice = porHacer[Math.min(Math.max(0, Math.floor(cual)), porHacer.length - 1)] ?? -1;
    if (fila && indice >= 0) {
      const quitada = fila.pasos[indice];
      // La nueva ocupa el mismo lugar en pantalla.
      const resto = fila.pasos.filter((_, i) => i !== indice);
      const relleno = rellenar(await candidatos(client, usuarioId), resto, `reto:${fecha}:${usuarioId}:cambio:${Date.now()}`, quitada);
      const nueva = relleno.slice(resto.length);
      const pasos = [...fila.pasos.slice(0, indice), ...nueva, ...fila.pasos.slice(indice + 1)];
      // Sin otra misión posible se queda la que había.
      if (nueva.length > 0) {
        await client.query(`UPDATE reto_participaciones SET pasos = $2::jsonb WHERE id = $1`, [fila.id, JSON.stringify(pasos)]);
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`Error cambiando la misión del reto del usuario ${usuarioId}`, error);
  } finally {
    client.release();
  }
  return retoDeHoy(usuarioId);
}

/** «Más tarde»: la ventana no vuelve a salir hoy; el reto sigue disponible en Inicio. */
export async function dejarElRetoParaDespues(usuarioId: number): Promise<void> {
  await marcarRetoVisto(usuarioId, [{ fecha: hoyEnTepic(), momento: "ventana" }]);
}

/**
 * Un aporte recién enviado cumple la misión por hacer de su campaña y su tipo (la de ahora o la siguiente), y sale otra.
 * Con la tercera, la recompensa queda por elegir. `forzar` (solo herramientas de prueba) cumple la de ahora sin aportar.
 * Nunca lanza: el reto no puede estorbar a un aporte ya guardado. Devuelve lo que hizo el aporte (para «Aporte enviado»);
 * null si no cumplió ninguna.
 */
export async function avanzarReto(
  usuarioId: number,
  aporte: { id: string | number; campanaId: string | number; tipo: string; caracteres?: number } | "forzar",
): Promise<AvanceDelReto | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await vencerLasAgotadas(client, usuarioId);
    const { rows } = await client.query<{ id: number; fecha: string; pasos: PasoGuardado[]; recompensa: RecompensaDelReto | null }>(
      `SELECT id, fecha::text AS fecha, pasos, recompensa
         FROM reto_participaciones WHERE usuario_id = $1 AND estado = 'en_curso'
         ORDER BY fecha DESC LIMIT 1 FOR UPDATE`,
      [usuarioId],
    );
    const fila = rows[0];
    if (!fila) {
      await client.query("ROLLBACK");
      return null;
    }
    const indice =
      aporte === "forzar"
        ? fila.pasos.findIndex((p) => !p.cumplidoEn)
        : fila.pasos.findIndex((p) => !p.cumplidoEn && p.campanaId === String(aporte.campanaId) && p.tipo === aporte.tipo && (aporte.caracteres ?? 0) >= (p.minCaracteres ?? 0));
    if (indice < 0 || (aporte !== "forzar" && fila.pasos.some((p) => p.aporteId === String(aporte.id) || p.aporteIds?.includes(String(aporte.id))))) {
      await client.query("ROLLBACK");
      return null;
    }
    const paso = fila.pasos[indice];
    const ids = aporte === "forzar" ? [] : [...(paso.aporteIds ?? []), String(aporte.id)];
    const completo = aporte === "forzar" || ids.length >= (paso.objetivo ?? 1);
    const marcados = [...fila.pasos];
    // Tope diario: solo las de rango dan EXP y suman, y nunca más de MISIONES_DE_RANGO.
    const premia = completo && Boolean(paso.titulo) && esDeRango(paso) &&
      fila.pasos.filter((p) => p.cumplidoEn && esDeRango(p)).length < MISIONES_DE_RANGO;
    marcados[indice] = { ...paso, aporteIds: ids, exp: completo && !premia ? 0 : paso.exp, cumplidoEn: completo ? new Date().toISOString() : null };
    if (premia) {
      await client.query(`INSERT INTO exp_movimientos (usuario_id,tipo,exp,motivo,clave_idempotencia)
        VALUES ($1,'mision',$2,$3,$4)`, [usuarioId, paso.exp ?? 0, `Misión: ${paso.titulo}`,
        `reto:${fila.id}:${contarCumplidos(marcados)}`]);
      await client.query(`UPDATE usuario_progreso SET misiones_completadas = misiones_completadas + 1,
        exp_total = exp_total + $2, actualizado_en = NOW() WHERE usuario_id = $1`, [usuarioId, paso.exp ?? 0]);
    }
    const pasos = depurar(await candidatos(client, usuarioId), marcados, `reto:${fila.fecha}:${usuarioId}`);
    const cumplidos = contarCumplidos(pasos);
    const llegoALaRecompensa = cumplidos >= MISIONES_PARA_RECOMPENSA && fila.recompensa === null;
    await client.query(
      `UPDATE reto_participaciones SET pasos = $2::jsonb, recompensa = COALESCE(recompensa, $3::varchar) WHERE id = $1`,
      [fila.id, JSON.stringify(pasos), llegoALaRecompensa ? "por_elegir" : null],
    );
    // Si quien revisa ya había aceptado los aportes, el reto puede quedar confirmado (3 aceptadas).
    const confirmacion = await reevaluarConfirmacion(client, fila.id);
    await client.query("COMMIT");
    if (confirmacion === "confirmado" || premia) await evaluarTrasConfirmar(usuarioId);
    return completo ? { cumplidos, total: cumplidos, terminado: llegoALaRecompensa } : null;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`Error avanzando el reto del día del usuario ${usuarioId}`, error);
    return null;
  } finally {
    client.release();
  }
}

/** Lo del reto que va a la cola de celebraciones: el podio, la recompensa por elegir, los resultados y la invitación de hoy. */
export async function celebracionesDelReto(usuarioId: number): Promise<CelebracionDelReto[]> {
  try {
    await vencerLasAgotadas(pool, usuarioId);
    const salida: CelebracionDelReto[] = [];
    // «Así quedó el podio» del reto de ayer va primero: es lo más viejo y antecede al reto de hoy.
    const podio = await ventanaDelPodio(usuarioId);
    if (podio) {
      salida.push({
        momento: podio.coronaHasta ? "corona" : "podio",
        fecha: podio.fecha,
        minutos: 0,
        pasos: [],
        segundosTotales: null,
        recompensa: null,
        podio,
      });
    }
    // Completó 3 y aún no elige: la ventana para elegir potenciador o protector. Sale hasta que elija.
    const porElegir = await pool.query<{ fecha: string }>(
      `SELECT fecha::text AS fecha FROM reto_participaciones WHERE usuario_id = $1 AND recompensa = 'por_elegir' ORDER BY fecha DESC LIMIT 1`,
      [usuarioId],
    );
    if (porElegir.rows[0]) {
      salida.push({
        momento: "recompensa",
        fecha: porElegir.rows[0].fecha,
        minutos: MINUTOS,
        pasos: [],
        segundosTotales: null,
        recompensa: "por_elegir",
        opciones: await opcionesDeRecompensaDelReto(usuarioId),
      });
    }
    const { rows } = await pool.query<{ fecha: string; estado: "terminado" | "vencido"; pasos: PasoGuardado[]; recompensa: RecompensaDelReto | null }>(
      `SELECT p.fecha::text AS fecha, p.estado, p.pasos, p.recompensa
         FROM reto_participaciones p
        WHERE p.usuario_id = $1 AND p.estado IN ('terminado', 'vencido') AND p.celebrado_en IS NULL
        ORDER BY p.fecha DESC LIMIT 2`,
      [usuarioId],
    );
    salida.push(
      ...rows.reverse().map((r) => ({
        momento: r.estado,
        fecha: r.fecha,
        minutos: MINUTOS,
        pasos: aPasos(r.pasos.filter((p) => p.cumplidoEn)),
        segundosTotales: null,
        recompensa: r.recompensa,
      })),
    );
    const hoy = await retoDeHoy(usuarioId);
    // Cuentas nuevas (2026-12-05, a pedido del responsable): la ventana espera al primer aporte enviado, para no sumar
    // otra alerta a la bienvenida. La tarjeta de Inicio sigue disponible.
    const conAportes =
      hoy.estado === "disponible" &&
      (await pool.query(`SELECT 1 FROM aportes WHERE user_id = $1 LIMIT 1`, [usuarioId])).rows.length > 0;
    if (hoy.estado === "disponible" && conAportes) {
      const participacion = await leerParticipacion(pool, usuarioId, hoy.fecha);
      if (!participacion?.ventana_vista_en) {
        salida.push({
          momento: "ventana",
          fecha: hoy.fecha,
          minutos: MINUTOS,
          pasos: [],
          segundosTotales: null,
          recompensa: null,
          hasta: hoy.hasta,
        });
      }
    }
    return salida;
  } catch (error) {
    console.error(`Error leyendo las celebraciones del reto del usuario ${usuarioId}`, error);
    return [];
  }
}

/** Marca vistos los pasos del reto cerrados. Solo los de la persona y solo los que seguían pendientes. */
export async function marcarRetoVisto(usuarioId: number, vistos: RetoVisto[]): Promise<void> {
  for (const visto of vistos) {
    if (visto.momento === "podio" || visto.momento === "corona") {
      await marcarPodioVisto(usuarioId, visto.fecha);
    } else if (visto.momento === "recompensa") {
      // Se queda hasta que elija (elegirRecompensaDelReto): no hay nada que marcar.
    } else if (visto.momento === "ventana") {
      // La fila nace aquí si «Más tarde» llega antes que «Empezar». Solo la de hoy: no crea días que no existen.
      if (visto.fecha !== hoyEnTepic()) continue;
      await asegurarDia(pool, visto.fecha);
      await pool.query(
        `INSERT INTO reto_participaciones (fecha, usuario_id, ventana_vista_en) VALUES ($1, $2, NOW())
         ON CONFLICT (fecha, usuario_id) DO UPDATE SET ventana_vista_en = COALESCE(reto_participaciones.ventana_vista_en, NOW())`,
        [visto.fecha, usuarioId],
      );
    } else {
      const momento: Exclude<MomentoDelReto, "podio" | "corona" | "ventana" | "recompensa"> = visto.momento;
      await pool.query(
        `UPDATE reto_participaciones SET celebrado_en = NOW()
          WHERE usuario_id = $1 AND fecha = $2 AND estado = $3 AND celebrado_en IS NULL`,
        [usuarioId, visto.fecha, momento],
      );
    }
  }
}
