// Reto del día (2026-12-04; lienzo «6. Reto del día» aprobado el mismo día; patch 13: el núcleo). SOLO SERVIDOR.
// Documento: claude/reto-del-dia-implementacion.md.
//
// Una vez por día (de Tepic) se arma un reto de 3 pasos: aportar en tres campañas activas distintas, de tipos de dato y
// temáticas distintas cuando se puede. Quien lo empieza tiene 30 minutos (lib/datos/reto-del-dia.json) y, si cumple los
// tres pasos a tiempo, gana un potenciador. Cada paso lo cumple un aporte enviado con el reloj corriendo; un aporte cuenta
// para un solo paso. Los aportes anónimos no cuentan (RN-GAM-26): este módulo solo ve aportes de personas con sesión.
//   - Todos tienen el mismo reto, pero los pasos de cada persona se arman al empezar: si una campaña no le sirve (la creó
//     ella, está baneada, ya llegó a su cuota, el tipo ya no tiene lugar) se cambia por otra equivalente.
//   - El reloj es el de la base de datos (RNF-GAM-12): `vence_en` se fija con NOW() y se vence al leer.
//   - Sin culpa: si se acaba el tiempo solo se dice, no resta nada. La racha del reto y la medalla Retador quedan para el
//     patch 15.
//   - Cada paso cuenta al enviar el aporte y el potenciador llega al terminar. Que el reto «cuente» para el podio lo decide la
//     revisión: con los 3 aportes aceptados queda confirmado (patch 14; reto-podio.ts).

import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import { idsDeCampanasConBaneo } from "@/lib/campanas/baneos";
import { entregarPotenciadorDelReto } from "./inventario";
import { evaluarTrasConfirmar, marcarPodioVisto, reevaluarConfirmacion, ventanaDelPodio } from "./reto-podio";
import type {
  AvanceDelReto,
  CelebracionDelReto,
  MomentoDelReto,
  RecompensaDelReto,
  PasoDelReto,
  RetoDeHoy,
  RetoVisto,
  TipoDePaso,
} from "./reto-tipos";
import CONFIGURACION from "@/lib/datos/reto-del-dia.json";

type Consulta = Pick<PoolClient, "query">;

const MINUTOS = Number(CONFIGURACION.minutos);
const PASOS = Number(CONFIGURACION.pasos);

type Candidato = {
  campanaId: string;
  campana: string;
  tematica: string;
  tipo: TipoDePaso;
};
type PasoGuardado = {
  campanaId: string;
  campana: string;
  tipo: TipoDePaso;
  cumplidoEn: string | null;
  aporteId?: string | null;
};

/** Campañas activas con un tipo de dato que aún admite aportes, y que sirven a esta persona (0: sin persona). */
async function candidatos(
  client: Consulta,
  usuarioId: number,
): Promise<Candidato[]> {
  const baneadas =
    usuarioId > 0 ? [...(await idsDeCampanasConBaneo(usuarioId))] : [];
  const { rows } = await client.query<{
    id: string;
    name: string;
    tematica: string;
    tipo: TipoDePaso;
  }>(
    `SELECT c.id::text AS id, c.name, c.tematica, t.tipo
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
  return rows.map((r) => ({
    campanaId: r.id,
    campana: r.name,
    tematica: r.tematica,
    tipo: r.tipo,
  }));
}

/** Generador con semilla (mulberry32): el mismo día arma el mismo reto aunque dos servidores lo calculen a la vez. */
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

function mezclar<T>(lista: T[], rnd: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Elige hasta PASOS candidatos: campañas distintas siempre; tipos y temáticas distintos mientras se pueda. */
function elegir(
  lista: Candidato[],
  rnd: () => number,
  ya: Candidato[] = [],
): Candidato[] {
  const elegidos: Candidato[] = [...ya];
  const mezclados = mezclar(lista, rnd);
  const exigencias: Array<(c: Candidato, e: Candidato[]) => boolean> = [
    (c, e) =>
      e.every(
        (x) =>
          x.campanaId !== c.campanaId &&
          x.tipo !== c.tipo &&
          x.tematica !== c.tematica,
      ),
    (c, e) => e.every((x) => x.campanaId !== c.campanaId && x.tipo !== c.tipo),
    (c, e) => e.every((x) => x.campanaId !== c.campanaId),
  ];
  for (const cumple of exigencias) {
    for (const c of mezclados) {
      if (elegidos.length >= PASOS) break;
      if (cumple(c, elegidos)) elegidos.push(c);
    }
  }
  return elegidos.slice(0, PASOS);
}

/** El reto de la fecha: lo arma la primera vez que alguien lo pide. null si hoy no hay con qué armarlo. */
async function asegurarReto(
  client: Consulta,
  fecha: string,
): Promise<{ pasos: Candidato[]; minutos: number } | null> {
  const existente = await client.query<{ pasos: Candidato[]; minutos: number }>(
    `SELECT pasos, minutos FROM reto_dia WHERE fecha = $1`,
    [fecha],
  );
  if (existente.rows[0]) return existente.rows[0];
  const pasos = elegir(await candidatos(client, 0), azar(`reto:${fecha}`));
  if (pasos.length < PASOS) return null;
  await client.query(
    `INSERT INTO reto_dia (fecha, pasos, minutos) VALUES ($1, $2::jsonb, $3) ON CONFLICT (fecha) DO NOTHING`,
    [fecha, JSON.stringify(pasos), MINUTOS],
  );
  const { rows } = await client.query<{ pasos: Candidato[]; minutos: number }>(
    `SELECT pasos, minutos FROM reto_dia WHERE fecha = $1`,
    [fecha],
  );
  return rows[0] ?? null;
}

/**
 * Los pasos de esta persona: los del reto que le sirven y, por cada uno que no, otro equivalente. null si no hay con qué
 * completar los tres (entonces hoy no hay reto para ella).
 */
async function pasosParaLaPersona(
  client: Consulta,
  usuarioId: number,
  reto: { pasos: Candidato[] },
  fecha: string,
): Promise<PasoGuardado[] | null> {
  const disponibles = await candidatos(client, usuarioId);
  const sirve = (p: Candidato) =>
    disponibles.some((c) => c.campanaId === p.campanaId && c.tipo === p.tipo);
  const propios = reto.pasos.filter(sirve);
  let elegidos: Candidato[] = propios.map(
    (p) =>
      disponibles.find(
        (c) => c.campanaId === p.campanaId && c.tipo === p.tipo,
      ) ?? p,
  );
  if (elegidos.length < PASOS) {
    elegidos = elegir(
      disponibles,
      azar(`reto:${fecha}:${usuarioId}`),
      elegidos,
    );
  }
  if (elegidos.length < PASOS) return null;
  return elegidos.map((c) => ({
    campanaId: c.campanaId,
    campana: c.campana,
    tipo: c.tipo,
    cumplidoEn: null,
  }));
}

type Participacion = {
  id: number;
  estado: "pendiente" | "en_curso" | "terminado" | "vencido";
  pasos: PasoGuardado[];
  segundos_restantes: number | null;
  segundos_totales: number | null;
  recompensa: RecompensaDelReto | null;
  ventana_vista_en: string | null;
};

const COLUMNAS = `id, estado, pasos, segundos_totales, recompensa, ventana_vista_en,
  CASE WHEN estado = 'en_curso' THEN GREATEST(0, CEIL(EXTRACT(EPOCH FROM (vence_en - NOW()))))::int END AS segundos_restantes`;

/** Vence las participaciones cuyo reloj llegó a cero (de cualquier fecha). */
async function vencerLasAgotadas(
  client: Consulta,
  usuarioId: number,
): Promise<void> {
  await client.query(
    `UPDATE reto_participaciones SET estado = 'vencido' WHERE usuario_id = $1 AND estado = 'en_curso' AND vence_en <= NOW()`,
    [usuarioId],
  );
}

async function leerParticipacion(
  client: Consulta,
  usuarioId: number,
  fecha: string,
): Promise<Participacion | null> {
  const { rows } = await client.query<Participacion>(
    `SELECT ${COLUMNAS} FROM reto_participaciones WHERE usuario_id = $1 AND fecha = $2`,
    [usuarioId, fecha],
  );
  return rows[0] ?? null;
}

const aPasos = (pasos: PasoGuardado[]): PasoDelReto[] =>
  pasos.map((p) => ({
    campanaId: p.campanaId,
    campana: p.campana,
    tipo: p.tipo,
    cumplidoEn: p.cumplidoEn,
  }));
const contarCumplidos = (pasos: PasoGuardado[]) =>
  pasos.filter((p) => p.cumplidoEn).length;

/** El reto de hoy para esta persona, con lo que la pantalla necesita. Nunca lanza: sin datos, «sin reto». */
export async function retoDeHoy(usuarioId: number): Promise<RetoDeHoy> {
  const fecha = hoyEnTepic();
  const vacio: RetoDeHoy = {
    fecha,
    estado: "sin_reto",
    minutos: MINUTOS,
    pasos: [],
    cumplidos: 0,
    segundosRestantes: null,
    segundosTotales: null,
    recompensa: null,
  };
  try {
    await vencerLasAgotadas(pool, usuarioId);
    const reto = await asegurarReto(pool, fecha);
    if (!reto) return vacio;
    const participacion = await leerParticipacion(pool, usuarioId, fecha);
    if (participacion && participacion.estado !== "pendiente") {
      return {
        fecha,
        estado: participacion.estado,
        minutos: reto.minutos,
        pasos: aPasos(participacion.pasos),
        cumplidos: contarCumplidos(participacion.pasos),
        segundosRestantes: participacion.segundos_restantes,
        segundosTotales: participacion.segundos_totales,
        recompensa: participacion.recompensa,
      };
    }
    const pasos = await pasosParaLaPersona(pool, usuarioId, reto, fecha);
    if (!pasos) return vacio;
    return {
      ...vacio,
      estado: "disponible",
      minutos: reto.minutos,
      pasos: aPasos(pasos),
    };
  } catch (error) {
    console.error(
      `Error leyendo el reto del día del usuario ${usuarioId}`,
      error,
    );
    return vacio;
  }
}

/** «Empezar»: arma los pasos de la persona y arranca su reloj. Si ya empezó, devuelve cómo va (no reinicia el tiempo). */
export async function empezarReto(usuarioId: number): Promise<RetoDeHoy> {
  const fecha = hoyEnTepic();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await vencerLasAgotadas(client, usuarioId);
    const reto = await asegurarReto(client, fecha);
    if (reto) {
      await client.query(
        `INSERT INTO reto_participaciones (fecha, usuario_id) VALUES ($1, $2) ON CONFLICT (fecha, usuario_id) DO NOTHING`,
        [fecha, usuarioId],
      );
      const bloqueada = await client.query<{ estado: string }>(
        `SELECT estado FROM reto_participaciones WHERE fecha = $1 AND usuario_id = $2 FOR UPDATE`,
        [fecha, usuarioId],
      );
      if (bloqueada.rows[0]?.estado === "pendiente") {
        const pasos = await pasosParaLaPersona(client, usuarioId, reto, fecha);
        if (pasos) {
          await client.query(
            `UPDATE reto_participaciones
                SET estado = 'en_curso', pasos = $3::jsonb, iniciado_en = NOW(), vence_en = NOW() + make_interval(mins => $4::int),
                    ventana_vista_en = COALESCE(ventana_vista_en, NOW())
              WHERE fecha = $1 AND usuario_id = $2`,
            [fecha, usuarioId, JSON.stringify(pasos), reto.minutos],
          );
        }
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(
      `Error empezando el reto del día del usuario ${usuarioId}`,
      error,
    );
  } finally {
    client.release();
  }
  return retoDeHoy(usuarioId);
}

/** «Más tarde»: la ventana no vuelve a salir hoy; el reto sigue disponible en Inicio. */
export async function dejarElRetoParaDespues(usuarioId: number): Promise<void> {
  await marcarRetoVisto(usuarioId, [
    { fecha: hoyEnTepic(), momento: "ventana" },
  ]);
}

/**
 * Un aporte recién enviado cuenta para el primer paso sin cumplir que sea de su campaña y de su tipo. Con el último paso
 * la persona termina: se guarda lo que tardó y se entrega el potenciador. `forzar` (solo herramientas de prueba) cumple el
 * siguiente paso sin importar la campaña. Nunca lanza: el reto no puede estorbar a un aporte ya guardado.
 * Devuelve el paso que cumplió el aporte (para «Aporte enviado», RF-GAM-105); null si no cumplió ninguno.
 */
export async function avanzarReto(
  usuarioId: number,
  aporte:
    | { id: string | number; campanaId: string | number; tipo: string }
    | "forzar",
): Promise<AvanceDelReto | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<{
      id: number;
      fecha: string;
      pasos: PasoGuardado[];
      vencido: boolean;
    }>(
      `SELECT id, fecha::text AS fecha, pasos, (vence_en <= NOW()) AS vencido
         FROM reto_participaciones WHERE usuario_id = $1 AND estado = 'en_curso'
         ORDER BY fecha DESC LIMIT 1 FOR UPDATE`,
      [usuarioId],
    );
    const fila = rows[0];
    if (!fila) {
      await client.query("ROLLBACK");
      return null;
    }
    if (fila.vencido) {
      await client.query(
        `UPDATE reto_participaciones SET estado = 'vencido' WHERE id = $1`,
        [fila.id],
      );
      await client.query("COMMIT");
      return null;
    }
    const indice =
      aporte === "forzar"
        ? fila.pasos.findIndex((p) => !p.cumplidoEn)
        : fila.pasos.findIndex(
            (p) =>
              !p.cumplidoEn &&
              p.campanaId === String(aporte.campanaId) &&
              p.tipo === aporte.tipo,
          );
    if (indice < 0) {
      await client.query("ROLLBACK");
      return null;
    }
    const pasos = fila.pasos.map((p, i) =>
      i === indice
        ? {
            ...p,
            cumplidoEn: new Date().toISOString(),
            aporteId: aporte === "forzar" ? null : String(aporte.id),
          }
        : p,
    );
    const cumplidos = contarCumplidos(pasos);
    if (cumplidos < pasos.length) {
      await client.query(
        `UPDATE reto_participaciones SET pasos = $2::jsonb WHERE id = $1`,
        [fila.id, JSON.stringify(pasos)],
      );
      await client.query("COMMIT");
      return { cumplidos, total: pasos.length, terminado: false };
    }
    const recompensa = await entregarPotenciadorDelReto(
      client,
      usuarioId,
      `reto:${fila.fecha}:${usuarioId}`,
    );
    await client.query(
      `UPDATE reto_participaciones
          SET pasos = $2::jsonb, estado = 'terminado', terminado_en = NOW(), recompensa = $3,
              segundos_totales = GREATEST(0, CEIL(EXTRACT(EPOCH FROM (NOW() - iniciado_en))))::int
        WHERE id = $1`,
      [fila.id, JSON.stringify(pasos), recompensa],
    );
    // Si quien revisa ya había aceptado los 3 aportes (o rechazado alguno), la confirmación queda al terminar.
    const confirmacion = await reevaluarConfirmacion(client, fila.id);
    await client.query("COMMIT");
    if (confirmacion === "confirmado") await evaluarTrasConfirmar(usuarioId);
    return { cumplidos, total: pasos.length, terminado: true };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(
      `Error avanzando el reto del día del usuario ${usuarioId}`,
      error,
    );
    return null;
  } finally {
    client.release();
  }
}

/** Lo del reto que va a la cola de celebraciones: los resultados sin ver y, si toca, la ventana de hoy. */
export async function celebracionesDelReto(
  usuarioId: number,
): Promise<CelebracionDelReto[]> {
  try {
    await vencerLasAgotadas(pool, usuarioId);
    const { rows } = await pool.query<{
      fecha: string;
      estado: "terminado" | "vencido";
      pasos: PasoGuardado[];
      segundos_totales: number | null;
      recompensa: RecompensaDelReto | null;
      minutos: number;
    }>(
      `SELECT p.fecha::text AS fecha, p.estado, p.pasos, p.segundos_totales, p.recompensa, d.minutos
         FROM reto_participaciones p JOIN reto_dia d ON d.fecha = p.fecha
        WHERE p.usuario_id = $1 AND p.estado IN ('terminado', 'vencido') AND p.celebrado_en IS NULL
        ORDER BY p.fecha DESC LIMIT 2`,
      [usuarioId],
    );
    const salida: CelebracionDelReto[] = [];
    // «Así quedó el podio» del reto de ayer va primero: es lo más viejo y antecede al reto de hoy.
    const podio = await ventanaDelPodio(usuarioId);
    if (podio) {
      salida.push({
        momento: podio.coronaHasta ? "corona" : "podio",
        fecha: podio.fecha,
        minutos: 0,
        pasos: [],
        segundosTotales: podio.yo?.segundos ?? null,
        recompensa: null,
        podio,
      });
    }
    salida.push(...rows.reverse().map((r) => ({
      momento: r.estado,
      fecha: r.fecha,
      minutos: r.minutos,
      pasos: aPasos(r.pasos),
      segundosTotales: r.segundos_totales,
      recompensa: r.recompensa,
    })));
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
          minutos: hoy.minutos,
          pasos: hoy.pasos,
          segundosTotales: null,
          recompensa: null,
        });
      }
    }
    return salida;
  } catch (error) {
    console.error(
      `Error leyendo las celebraciones del reto del usuario ${usuarioId}`,
      error,
    );
    return [];
  }
}

/** Marca vistos los pasos del reto cerrados. Solo los de la persona y solo los que seguían pendientes. */
export async function marcarRetoVisto(
  usuarioId: number,
  vistos: RetoVisto[],
): Promise<void> {
  for (const visto of vistos) {
    if (visto.momento === "podio" || visto.momento === "corona") {
      await marcarPodioVisto(usuarioId, visto.fecha);
    } else if (visto.momento === "ventana") {
      // La fila nace aquí si «Más tarde» llega antes que «Empezar»; solo si el reto de esa fecha existe.
      await pool.query(
        `INSERT INTO reto_participaciones (fecha, usuario_id, ventana_vista_en)
           SELECT d.fecha, $2, NOW() FROM reto_dia d WHERE d.fecha = $1
         ON CONFLICT (fecha, usuario_id) DO UPDATE SET ventana_vista_en = COALESCE(reto_participaciones.ventana_vista_en, NOW())`,
        [visto.fecha, usuarioId],
      );
    } else {
      const momento: Exclude<MomentoDelReto, "podio" | "corona" | "ventana"> = visto.momento;
      await pool.query(
        `UPDATE reto_participaciones SET celebrado_en = NOW()
          WHERE usuario_id = $1 AND fecha = $2 AND estado = $3 AND celebrado_en IS NULL`,
        [usuarioId, visto.fecha, momento],
      );
    }
  }
}
