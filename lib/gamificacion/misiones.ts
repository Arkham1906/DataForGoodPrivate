// Misiones de cada persona (2026-11-04; SRS v1.3: RF-GAM-40 a 45, 75). El catálogo sale de lib/datos/misiones.json y
// cada periodo elige al azar unas cuantas para cada persona (elegirMisiones): solo salen las que hoy se pueden cumplir.
// actualizarMisiones() recalcula el avance desde aportes, favoritos e inscripciones y, si una misión se completa, concede
// su recompensa, si la tiene, en la misma transacción: no hay nada que reclamar y no depende de que la persona entre (RF-GAM-75). La
// clave de idempotencia y el UNIQUE de mision_instancias evitan contarla o premiarla dos veces (RF-GAM-08, 42).
//
// Periodos de calendario en Tepic (diaria: el día; semanal: lunes a domingo), como la racha; una cuenta existente se
// ancla en su siguiente inicio de sesión o actividad; la recompensa se entrega al completarse. Los periodos que ya
// existían (bloques de 24 h y 7 días desde el primer inicio de sesión) terminan como estaban (periodoEn). Los aportes anónimos no tienen user_id: no cuentan (RF-GAM-43).
//
// Misiones de inicio (2026-11-18; SRS v1.4: RF-GAM-103, RN-GAM-41): se asignan todas, una sola vez, en el periodo
// «inicio» (la semana de bienvenida). Al terminar la semana ya no se pueden completar, aunque se acepte después un
// aporte enviado dentro de ella (CA-GAM-95).
//
// Recompensas (2026-11-19; SRS v1.4: RF-GAM-122, tabla 4.6): al asignar una misión se guarda en
// mision_instancias.recompensa lo que dará. (Las difíciles con sorteo se retiraron el 2026-12-04.) La EXP se concede al completarla. Un objeto queda registrado como pendiente
// de entregar (recompensa_entregada_en NULL) y, al terminar, entregarObjetosDeMisiones() lo mete al inventario o lo deja
// para la ventana «ya tienes el máximo» (lib/gamificacion/inventario.ts, 2026-11-19). `presente` dice si la persona
// provocó el cambio (enviar, guardar, inscribirse) o llegó sin ella (aceptaron su aporte): decide si un potenciador se
// activa ya o se guarda hasta que vuelva (RF-GAM-33).

import { requisitoDeMision, type RequisitoDelAporte } from "./uno-mas";
import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { SELECCION_DE_MISIONES } from "./catalogos";
import { evaluarProgresoDe } from "./evaluacion";
import { entregarObjetosDeMisiones } from "./inventario";
import { APARICION_DE_LA_SORPRESA, GRUPO_DE_LA_SORPRESA, elegirSorpresa, esMisionSorpresa, misionSorpresaDe } from "./misiones-sorpresa";
import type { RanuraDeObjeto } from "./objetos-avatar";
import { OBJETOS_DE_SORPRESA } from "./objetos-avatar-servidor";
import {
  DURACION_MS,
  type PeriodicidadSorteada,
  avanceDeMision,
  cuandoCuenta,
  elegirMisiones,
  periodoEn,
  recompensaDesde,
  textoDeRecompensa,
  tipoDeRecompensa,
  type CondicionDeMision,
  type CuandoCuenta,
  type ContextoDeSeleccion,
  type DatosParaMisiones,
  type MedidaDeMision,
  type Periodicidad,
  type Periodo,
  type RecompensaDeMision,
} from "./misiones-reglas";
import { TEXTOS } from "./textos";

// El historial se pagina de 10 en 10 en la pantalla (HistorialDeMisiones); este tope solo protege la consulta.
const LIMITE_DEL_HISTORIAL = 500;

type FilaDeMision = {
  id: number;
  clave: string;
  nombre: string;
  periodicidad: Periodicidad;
  grupo: string | null;
  condicion: CondicionDeMision;
  recompensa: unknown;
  activa: boolean;
};

/** Lo que da una instancia: lo guardado al asignarla o, en las asignadas antes del 19 nov, lo del catálogo. */
function recompensaDeInstancia(deInstancia: unknown, delCatalogo: unknown): RecompensaDeMision {
  return recompensaDesde(deInstancia ?? delCatalogo);
}

async function contextoDeSeleccion(client: Pick<PoolClient, "query">, intereses: string[]): Promise<ContextoDeSeleccion> {
  const tiposR = await client.query<{ tipo: string }>(
    `SELECT DISTINCT t.tipo FROM campana_tipos t JOIN campanas c ON c.id = t.campana_id WHERE c.status = 'activa'`,
  );
  const campanasR = await client.query<{ tematica: string }>(
    `SELECT c.tematica FROM campanas c WHERE c.status = 'activa'`,
  );
  return {
    tiposDisponibles: new Set(tiposR.rows.map((t) => t.tipo)),
    hayCampanasDeInteres: campanasR.rows.some((c) => intereses.includes(c.tematica)),
  };
}

/**
 * Misión sorpresa de una semana nueva (2026-12-04): decide si sale y cuál, y la guarda como una instancia más, sin
 * quitar ninguna de las semanales. Devuelve su clave, o null si esta semana no sale. Las semanas sin sorpresa que
 * cuentan para la segura son las seguidas, justo antes de esta (solo las que la persona ya tuvo).
 */
async function asignarSorpresa(
  client: Pick<PoolClient, "query">,
  usuarioId: number | string,
  semanal: { inicio: number; fin: number },
  misiones: readonly FilaDeMision[],
  contexto: ContextoDeSeleccion,
): Promise<string | null> {
  const historial = await client.query<{ con_sorpresa: boolean }>(
    `SELECT BOOL_OR(m.grupo = $3) AS con_sorpresa
       FROM mision_instancias i JOIN misiones m ON m.id = i.mision_id
      WHERE i.usuario_id = $1 AND m.periodicidad = 'semanal' AND i.periodo_inicio < to_timestamp($2 / 1000.0)
      GROUP BY i.periodo_inicio ORDER BY i.periodo_inicio DESC LIMIT $4`,
    [usuarioId, semanal.inicio, GRUPO_DE_LA_SORPRESA, APARICION_DE_LA_SORPRESA.semanasParaGarantizar],
  );
  let semanasSinSorpresa = 0;
  for (const semana of historial.rows) {
    if (semana.con_sorpresa) break;
    semanasSinSorpresa++;
  }
  const poseidosR = await client.query<{ clave: string }>(
    `SELECT o.clave FROM usuario_objetos uo JOIN objetos o ON o.id = uo.objeto_id WHERE uo.usuario_id = $1`,
    [usuarioId],
  );
  const elegida = elegirSorpresa({
    semilla: `${usuarioId}:sorpresa:${semanal.inicio}`,
    semanasSinSorpresa,
    poseidos: new Set(poseidosR.rows.map((o) => o.clave)),
    contexto,
  });
  const fila = elegida && misiones.find((m) => m.clave === elegida.clave && m.activa);
  if (!elegida || !fila) return null;
  const { rowCount } = await client.query(
    `INSERT INTO mision_instancias (usuario_id, mision_id, periodo_inicio, periodo_fin, objetivo, recompensa)
      VALUES ($1, $2, to_timestamp($3 / 1000.0), to_timestamp($4 / 1000.0), $5, $6::jsonb)
      ON CONFLICT (usuario_id, mision_id, periodo_inicio) DO NOTHING`,
    [usuarioId, fila.id, semanal.inicio, semanal.fin, elegida.condicion.objetivo, JSON.stringify({ tipo: "sorpresa" })],
  );
  return rowCount ? elegida.clave : null;
}

/** Nunca lanza: un fallo aquí no debe tumbar el aporte; la siguiente actividad de la persona lo recalcula. */
export async function actualizarMisiones(
  usuarioId: number | string,
  instantes: (Date | string)[] = [],
  opciones: { permitirBajar?: boolean; presente?: boolean } = {},
): Promise<void> {
  const completadas: { nombre: string; recompensa: RecompensaDeMision; sorpresa: string | null }[] = [];
  let sorpresaNueva = false;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bloqueo = await client.query(`SELECT 1 FROM usuario_progreso WHERE usuario_id = $1 FOR UPDATE`, [usuarioId]);
    if (bloqueo.rows.length === 0) {
      await client.query("ROLLBACK");
      return;
    }
    await client.query(
      `UPDATE usuarios SET primer_inicio_sesion_en = date_trunc('second', NOW())
        WHERE id = $1 AND primer_inicio_sesion_en IS NULL`,
      [usuarioId],
    );
    const anclaR = await client.query<{ ancla: number; intereses: string[] }>(
      `SELECT (EXTRACT(EPOCH FROM primer_inicio_sesion_en) * 1000)::float8 AS ancla, intereses FROM usuarios WHERE id = $1`,
      [usuarioId],
    );
    const ancla = Math.floor(anclaR.rows[0].ancla);
    const intereses = anclaR.rows[0].intereses;
    const { rows: misiones } = await client.query<FilaDeMision>(
      `SELECT id, clave, nombre, periodicidad, grupo, condicion, recompensa, activa FROM misiones`,
    );
    const misionPorId = new Map(misiones.map((m) => [m.id, m]));

    // El periodo vigente y, si se aceptó un aporte tarde, el periodo en que se envió. Los que ya tiene la persona se
    // respetan: así no se enciman con los de calendario.
    const puntos = [Date.now(), ...instantes.map((i) => new Date(i).getTime())];
    const existentesR = await client.query<{ periodicidad: Periodicidad; inicio: number; fin: number }>(
      `SELECT DISTINCT m.periodicidad, (EXTRACT(EPOCH FROM i.periodo_inicio) * 1000)::float8 AS inicio,
              (EXTRACT(EPOCH FROM i.periodo_fin) * 1000)::float8 AS fin
        FROM mision_instancias i JOIN misiones m ON m.id = i.mision_id
        WHERE i.usuario_id = $1 AND i.periodo_fin > to_timestamp($2 / 1000.0)`,
      [usuarioId, Math.min(...puntos) - 2 * DURACION_MS.semanal],
    );
    const existentes = (periodicidad: Periodicidad): Periodo[] =>
      existentesR.rows.filter((f) => f.periodicidad === periodicidad).map((f) => ({ inicio: Math.round(f.inicio), fin: Math.round(f.fin) }));
    const periodos = new Map<string, { periodicidad: Periodicidad } & Periodo>();
    for (const periodicidad of ["diaria", "semanal", "inicio"] as const) {
      for (const punto of puntos) {
        const periodo = periodoEn(ancla, punto, periodicidad, existentes(periodicidad));
        if (periodo) periodos.set(`${periodicidad}:${periodo.inicio}`, { periodicidad, ...periodo });
      }
    }

    const leerInstancias = () =>
      client.query<{
        id: string;
        mision_id: number;
        inicio: number;
        fin: number;
        objetivo: number;
        progreso: number;
        completada: boolean;
        recompensa: unknown;
      }>(
        `SELECT id::text AS id, mision_id, (EXTRACT(EPOCH FROM periodo_inicio) * 1000)::float8 AS inicio,
                (EXTRACT(EPOCH FROM periodo_fin) * 1000)::float8 AS fin, objetivo, progreso,
                (completada_en IS NOT NULL) AS completada, recompensa
          FROM mision_instancias WHERE usuario_id = $1 AND periodo_inicio >= to_timestamp($2 / 1000.0)`,
        [usuarioId, Math.min(...puntos) - 2 * DURACION_MS.semanal],
      );
    const clavesDe = (filas: { mision_id: number; inicio: number }[], periodicidad: Periodicidad, inicio: number) =>
      filas
        .filter((f) => Math.round(f.inicio) === inicio && misionPorId.get(f.mision_id)?.periodicidad === periodicidad)
        .map((f) => misionPorId.get(f.mision_id)?.clave ?? "");

    // Un periodo se sortea una sola vez: con instancias, ya no cambia aunque cambie el catálogo.
    const previas = await leerInstancias();
    let contexto: ContextoDeSeleccion | null = null;
    for (const { periodicidad, inicio, fin } of periodos.values()) {
      // Las diarias ya asignadas pueden terminar su periodo. Las nuevas se generan en el reto.
      if (periodicidad === "diaria" || clavesDe(previas.rows, periodicidad, inicio).length > 0) continue;
      // Las sorpresa no entran al sorteo normal: tienen su propia regla (asignarSorpresa).
      const activas = misiones.filter((m) => m.activa && m.periodicidad === periodicidad && m.grupo !== GRUPO_DE_LA_SORPRESA);
      // Las de inicio no se sortean: salen todas (RF-GAM-103).
      if (periodicidad !== "inicio") contexto ??= await contextoDeSeleccion(client, intereses);
      const elegidas =
        periodicidad === "inicio" || !contexto
          ? activas
          : elegirMisiones(activas, {
              semilla: `${usuarioId}:${periodicidad}:${inicio}`,
              cuantas: SELECCION_DE_MISIONES[periodicidad as PeriodicidadSorteada],
              contexto,
              // Las del periodo anterior (el que terminó cuando empezó este), para no repetirlas.
              anteriores: new Set(
                previas.rows
                  .filter((f) => Math.round(f.fin) === inicio && misionPorId.get(f.mision_id)?.periodicidad === periodicidad)
                  .map((f) => misionPorId.get(f.mision_id)?.clave ?? ""),
              ),
            });
      for (const mision of elegidas) {
        // Lo que dará se fija al asignarla.
        const recompensa: RecompensaDeMision = recompensaDesde(mision.recompensa);
        await client.query(
          `INSERT INTO mision_instancias (usuario_id, mision_id, periodo_inicio, periodo_fin, objetivo, recompensa)
            VALUES ($1, $2, to_timestamp($3 / 1000.0), to_timestamp($4 / 1000.0), $5, $6::jsonb)
            ON CONFLICT (usuario_id, mision_id, periodo_inicio) DO NOTHING`,
          [usuarioId, mision.id, inicio, fin, mision.condicion.objetivo, recompensa ? JSON.stringify(recompensa) : null],
        );
      }
      // Misión sorpresa: la 4.ª semanal de la semana, si le toca (2026-12-04).
      if (periodicidad === "semanal" && contexto && (await asignarSorpresa(client, usuarioId, { inicio, fin }, misiones, contexto))) {
        sorpresaNueva = true;
      }
    }

    const aportesR = await client.query<{
      tipo: string;
      status: string;
      enviado: number;
      dia: string;
      campana_id: number;
      tematica: string;
      cuota: number;
      calificacion: number | null;
      caracteres: number;
    }>(
      `SELECT a.file_type AS tipo, a.status, (EXTRACT(EPOCH FROM a.submitted_at) * 1000)::float8 AS enviado,
              to_char(a.submitted_at AT TIME ZONE $2, 'YYYY-MM-DD') AS dia,
              a.campaign_id AS campana_id, c.tematica, c.quota_per_user AS cuota, a.calificacion,
              -- En un aporte de texto, «description» es solo el título: cuenta lo que se escribió.
              GREATEST(char_length(a.description), COALESCE(a.caracteres_texto, 0)) AS caracteres
        FROM aportes a
        JOIN campanas c ON c.id = a.campaign_id
        WHERE a.user_id = $1`,
      [usuarioId, ZONA_DE_CAMPANAS],
    );
    const guardadasR = await client.query<{ instante: number }>(
      `SELECT (EXTRACT(EPOCH FROM created_at) * 1000)::float8 AS instante FROM campanas_guardadas WHERE usuario_id = $1`,
      [usuarioId],
    );
    const inscripcionesR = await client.query<{ instante: number }>(
      `SELECT (EXTRACT(EPOCH FROM aceptada_en) * 1000)::float8 AS instante FROM campana_inscripciones WHERE usuario_id = $1`,
      [usuarioId],
    );
    const datos: DatosParaMisiones = {
      aportes: aportesR.rows.map((a) => ({
        tipo: a.tipo,
        aceptado: a.status === "aceptado",
        enviadoEn: a.enviado,
        dia: a.dia,
        campanaId: a.campana_id,
        tematica: a.tematica,
        cuota: a.cuota,
        estrellas: a.status === "aceptado" ? a.calificacion : null,
        caracteres: a.caracteres,
        deInteres: intereses.includes(a.tematica),
      })),
      guardadas: guardadasR.rows.map((g) => g.instante),
      inscripciones: inscripcionesR.rows.map((i) => i.instante),
    };

    const instancias = await leerInstancias();
    for (const instancia of instancias.rows) {
      const mision = misionPorId.get(instancia.mision_id);
      if (!mision || instancia.completada) continue;
      const periodo = periodos.get(`${mision.periodicidad}:${Math.round(instancia.inicio)}`);
      if (!periodo) continue;
      // Terminada la semana de bienvenida, las de inicio ya no avanzan (RF-GAM-103, CA-GAM-95).
      if (mision.periodicidad === "inicio" && Date.now() >= periodo.fin) continue;
      const avance = Math.min(avanceDeMision(mision.condicion, datos, periodo), instancia.objetivo);
      // El avance solo sube, salvo tras un descuento por reporte (2026-11-13, A1): ahí baja en las misiones que aún no
      // se completan. Una misión completada no se toca (su recompensa ya se entregó).
      if (avance === instancia.progreso || (avance < instancia.progreso && !opciones.permitirBajar)) continue;
      if (avance < instancia.objetivo) {
        await client.query(`UPDATE mision_instancias SET progreso = $2 WHERE id = $1`, [instancia.id, avance]);
        continue;
      }

      const recompensa = recompensaDeInstancia(instancia.recompensa, mision.recompensa);
      const exp = recompensa?.tipo === "exp" ? recompensa.cantidad : 0;
      // La sorpresa da su objeto aquí mismo, en la transacción: no hay inventario ni «máximo» que decidir.
      const sorpresa = recompensa?.tipo === "sorpresa" ? misionSorpresaDe(mision.clave) : undefined;
      // La EXP se entrega aquí. Un objeto queda pendiente (recompensa_entregada_en NULL) y lo entrega
      // entregarObjetosDeMisiones al terminar. Se guarda lo que dio, también en las asignadas antes del 19 nov.
      await client.query(
        `UPDATE mision_instancias
          SET progreso = $2, completada_en = NOW(), recompensa_entregada_en = CASE WHEN $3 THEN NOW() END,
              recompensa = COALESCE(recompensa, $4::jsonb)
          WHERE id = $1`,
        [instancia.id, avance, exp > 0 || Boolean(sorpresa), recompensa ? JSON.stringify(recompensa) : null],
      );
      if (sorpresa) {
        await client.query(
          `INSERT INTO usuario_objetos (usuario_id, objeto_id, clave_idempotencia)
            SELECT $1, o.id, 'sorpresa:' || $2::text FROM objetos o WHERE o.clave = $3
            ON CONFLICT DO NOTHING`,
          [usuarioId, instancia.id, sorpresa.objeto],
        );
      }
      if (exp > 0) {
        await client.query(
          `INSERT INTO exp_movimientos (usuario_id, tipo, exp, motivo, mision_instancia_id, clave_idempotencia)
            VALUES ($1, 'mision', $2, $3, $4, $5)`,
          [usuarioId, exp, `Misión: ${mision.nombre}`, instancia.id, `mision:${instancia.id}`],
        );
      }
      await client.query(
        `UPDATE usuario_progreso
          SET exp_total = exp_total + $2, misiones_completadas = misiones_completadas + 1, actualizado_en = NOW()
          WHERE usuario_id = $1`,
        [usuarioId, exp],
      );
      completadas.push({ nombre: mision.nombre, recompensa, sorpresa: sorpresa?.quien ?? null });
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`Error actualizando las misiones del usuario ${usuarioId}`, error);
    return;
  } finally {
    client.release();
  }

  // Las misiones completadas son requisito de rango y su EXP mide Energía de Impacto (RF-GAM-18, 47).
  if (completadas.length > 0) await evaluarProgresoDe(usuarioId);
  // Protectores y potenciadores de las difíciles: al inventario si caben; si no, a la ventana.
  if (completadas.some((c) => c.recompensa && c.recompensa.tipo !== "exp")) {
    await entregarObjetosDeMisiones(usuarioId, { presente: opciones.presente ?? false });
  }

  if (sorpresaNueva) {
    await notificar({
      usuarioId: Number(usuarioId),
      tipo: "mision_sorpresa",
      titulo: TEXTOS.misiones.sorpresa.avisoTitulo,
      mensaje: TEXTOS.misiones.sorpresa.aviso,
      enlace: "/progreso/misiones",
    });
  }

  for (const { nombre, recompensa, sorpresa } of completadas) {
    if (sorpresa) {
      await notificar({
        usuarioId: Number(usuarioId),
        tipo: "mision_completada",
        titulo: TEXTOS.misiones.sorpresa.completadaTitulo,
        mensaje: TEXTOS.misiones.sorpresa.completada(sorpresa),
        enlace: "/progreso/avatar",
      });
      continue;
    }
    const texto = textoDeRecompensa(recompensa);
    await notificar({
      usuarioId: Number(usuarioId),
      tipo: "mision_completada",
      titulo: TEXTOS.avisos.misionCompletadaTitulo,
      mensaje: texto ? `${nombre}: ${TEXTOS.misiones.ganaste(texto)}.` : TEXTOS.avisos.misionSinRecompensa(nombre),
      enlace: "/progreso/misiones",
    });
  }
}

/**
 * Abre los periodos que tocan al leer: la renovación no necesita ningún proceso en segundo plano. Las de inicio solo
 * se buscan durante la semana de bienvenida (o si la cuenta aún no tiene ancla).
 */
export async function asegurarMisionesVigentes(usuarioId: number | string): Promise<void> {
  const { rows } = await pool.query<{ faltan: boolean }>(
    `SELECT EXISTS (
        -- Las diarias ya no se asignan aquí (salen en el Reto del día): si contaran, siempre «faltarían».
        SELECT 1 FROM (SELECT DISTINCT periodicidad FROM misiones WHERE activa AND periodicidad <> 'diaria') p
        WHERE (
          p.periodicidad <> 'inicio'
          OR EXISTS (
            SELECT 1 FROM usuarios u
            WHERE u.id = $1
              AND (u.primer_inicio_sesion_en IS NULL OR u.primer_inicio_sesion_en > NOW() - make_interval(secs => $2 / 1000.0))
          )
        )
        AND NOT EXISTS (
          SELECT 1 FROM mision_instancias i JOIN misiones m ON m.id = i.mision_id
          WHERE i.usuario_id = $1 AND m.periodicidad = p.periodicidad AND i.periodo_inicio <= NOW() AND i.periodo_fin > NOW()
        )
      ) AS faltan`,
    [usuarioId, DURACION_MS.inicio],
  );
  if (rows[0]?.faltan) await actualizarMisiones(usuarioId);
}

// ---------------------------------------------------------------------------------------------------
// Pantalla /progreso/misiones.
// ---------------------------------------------------------------------------------------------------

export type MisionVigente = {
  id: string;
  nombre: string;
  mide: MedidaDeMision;
  progreso: number;
  objetivo: number;
  completada: boolean;
  /** «20 EXP», «1 protector»; null sin recompensa. */
  recompensa: string | null;
  /** Para el ícono de la recompensa. */
  tipoDeRecompensa: "exp" | "potenciador" | "protector" | null;
  /** Misión sorpresa (2026-12-04); null en las demás. */
  sorpresa: DatosDeLaSorpresa | null;
  /** Qué pasó con el objeto (protector o potenciador) de una misión completada; null si no da objeto o no se completó. */
  objeto: "pendiente" | "entregada" | "cambiada" | "perdida" | null;
  /** «Envía…» cuenta al enviar; «Logra…» al aceptarse (RF-GAM-43). */
  cuenta: CuandoCuenta;
  /**
   * Pide algo más que enviar: una calificación mínima («Sobresaliente»), una descripción larga o una campaña de tu interés.
   * Un aporte cualquiera no basta para completarla, así que no se marca «a N aportes» (2026-11-30). El tipo de dato
   * («foto», «audio») no cuenta: el nombre de la misión ya lo dice.
   */
  exigeFiltro: boolean;
  /** Lo que el próximo aporte debe tener para avanzarla (tipo de dato o algo nuevo); null si cuenta cualquiera. */
  requisito: RequisitoDelAporte | null;
  clave: string;
};

/**
 * Lo que sabe el navegador de una misión sorpresa. Sin completar: la pista y el lugar del avatar, nunca el objeto
 * (RNF-GAM-14). Completada: el objeto, que ya es suyo.
 */
export type DatosDeLaSorpresa = {
  pista: string;
  ranura: RanuraDeObjeto;
  descubierto: { clave: string; quien: string } | null;
};

export type GrupoDeMisiones = {
  /** «27 oct, 08:15 → 28 oct, 08:15»; null sin misiones. */
  periodo: string | null;
  /** «16 h 05 min». */
  seRenuevanEn: string | null;
  misiones: MisionVigente[];
};

export type MisionCompletada = {
  id: string;
  clave: string;
  nombre: string;
  periodicidad: Periodicidad;
  periodo: string;
  completadaEn: string;
  recompensa: string | null;
  /** Misión sorpresa: con el objeto que dio («los Lentes»), o sin él si venció sin completarse. */
  sorpresa: { quien: string | null; vencida: boolean; progreso: number; objetivo: number } | null;
};

export type DatosDeMisiones = {
  total: number;
  /** Misiones de la semana de bienvenida; sin misiones fuera de ella (RF-GAM-103). */
  inicio: GrupoDeMisiones;
  diarias: GrupoDeMisiones;
  semanales: GrupoDeMisiones;
  historial: MisionCompletada[];
};

const FECHA_Y_HORA = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: ZONA_DE_CAMPANAS,
});
const FECHA = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: ZONA_DE_CAMPANAS });

export function textoDeTiempoRestante(ms: number): string {
  const minutos = Math.max(0, Math.ceil(ms / 60_000));
  const dias = Math.floor(minutos / 1440);
  const horas = Math.floor((minutos % 1440) / 60);
  if (dias > 0) return `${dias} ${dias === 1 ? "día" : "días"} ${horas} h`;
  return `${horas} h ${String(minutos % 60).padStart(2, "0")} min`;
}

function grupoDe(filas: FilaVigente[], periodicidad: Periodicidad): GrupoDeMisiones {
  const delGrupo = filas.filter((f) => f.periodicidad === periodicidad);
  const primera = delGrupo[0];
  return {
    periodo: primera ? `${FECHA_Y_HORA.format(primera.inicio)} → ${FECHA_Y_HORA.format(primera.fin)}` : null,
    seRenuevanEn: primera ? textoDeTiempoRestante(primera.fin - Date.now()) : null,
    misiones: delGrupo.map((f) => {
      const recompensa = recompensaDeInstancia(f.recompensa_instancia, f.recompensa);
      const daObjeto = recompensa?.tipo === "potenciador" || recompensa?.tipo === "protector";
      const sorpresa = f.grupo === GRUPO_DE_LA_SORPRESA ? misionSorpresaDe(f.clave) : undefined;
      const objetoDeLaSorpresa = sorpresa ? OBJETOS_DE_SORPRESA.find((o) => o.clave === sorpresa.objeto) : undefined;
      return {
        id: f.id,
        nombre: f.nombre,
        mide: f.condicion.mide,
        progreso: f.progreso,
        objetivo: f.objetivo,
        completada: f.completada,
        recompensa: textoDeRecompensa(recompensa),
        tipoDeRecompensa: tipoDeRecompensa(recompensa),
        sorpresa:
          sorpresa && objetoDeLaSorpresa
            ? {
                pista: sorpresa.pista,
                ranura: objetoDeLaSorpresa.ranura,
                // El nombre del objeto solo viaja cuando ya lo ganó.
                descubierto: f.completada ? { clave: objetoDeLaSorpresa.clave, quien: sorpresa.quien } : null,
              }
            : null,
        objeto: daObjeto && f.completada ? (f.recompensa_resultado ?? "pendiente") : null,
        cuenta: cuandoCuenta(f.condicion),
        exigeFiltro:
          (f.condicion.minEstrellas ?? 0) > 0 || (f.condicion.minCaracteres ?? 0) > 0 || f.condicion.soloDeInteres === true,
        requisito: requisitoDeMision(f.condicion),
        // El nombre de la clave de una sorpresa dice el objeto: al navegador solo llega una genérica.
        clave: sorpresa ? GRUPO_DE_LA_SORPRESA : f.clave,
      };
    }),
  };
}

type FilaVigente = {
  id: string;
  nombre: string;
  periodicidad: Periodicidad;
  condicion: CondicionDeMision;
  recompensa: unknown;
  recompensa_instancia: unknown;
  recompensa_resultado: "entregada" | "cambiada" | "perdida" | null;
  grupo: string | null;
  progreso: number;
  objetivo: number;
  completada: boolean;
  inicio: number;
  fin: number;
  clave : string;
};

const SQL_DE_VIGENTES = `SELECT i.id::text AS id, m.clave, m.nombre, m.periodicidad, m.condicion, m.recompensa,
        i.recompensa AS recompensa_instancia, i.recompensa_resultado, m.grupo, i.progreso, i.objetivo,
        (i.completada_en IS NOT NULL) AS completada,
        (EXTRACT(EPOCH FROM i.periodo_inicio) * 1000)::float8 AS inicio,
        (EXTRACT(EPOCH FROM i.periodo_fin) * 1000)::float8 AS fin
  FROM mision_instancias i JOIN misiones m ON m.id = i.mision_id
  WHERE i.usuario_id = $1 AND i.periodo_inicio <= NOW() AND i.periodo_fin > NOW()
  ORDER BY m.id`;

/**
 * Las misiones vigentes, de los tres grupos, sin crear las que falten ni leer el historial: «Aporte enviado»
 * (RF-GAM-105) las lee antes y después del envío para saber cuáles completó.
 */
export async function misionesVigentesDe(usuarioId: number | string): Promise<MisionVigente[]> {
  const { rows } = await pool.query<FilaVigente>(SQL_DE_VIGENTES, [usuarioId]);
  return (["inicio", "diaria", "semanal"] as const).flatMap((p) => grupoDe(rows, p).misiones);
}

/** null si falla (se loguea el error). */
export async function obtenerMisiones(usuarioId: number | string): Promise<DatosDeMisiones | null> {
  try {
    await asegurarMisionesVigentes(usuarioId);
    const [vigentesR, historialR, totalR] = await Promise.all([
      pool.query<FilaVigente>(SQL_DE_VIGENTES, [usuarioId]),
      pool.query<{
        id: string;
        nombre: string;
        periodicidad: Periodicidad;
        recompensa: unknown;
        recompensa_instancia: unknown;
        inicio: number;
        fin: number;
        completada: number;
        clave: string;
        progreso: number;
        objetivo: number;
        vencida: boolean;
      }>(
        // Además de las completadas, las sorpresa que vencieron sin abrirse (2026-12-04): «se fue sin abrir».
        `SELECT * FROM (SELECT i.id::text AS id, m.clave, m.nombre, m.periodicidad, m.recompensa, i.recompensa AS recompensa_instancia,
                i.progreso, i.objetivo, (i.completada_en IS NULL) AS vencida,
                (EXTRACT(EPOCH FROM i.periodo_inicio) * 1000)::float8 AS inicio,
                (EXTRACT(EPOCH FROM i.periodo_fin) * 1000)::float8 AS fin,
                (EXTRACT(EPOCH FROM COALESCE(i.completada_en, i.periodo_fin)) * 1000)::float8 AS completada
          FROM mision_instancias i JOIN misiones m ON m.id = i.mision_id
          WHERE i.usuario_id = $1
            AND (i.completada_en IS NOT NULL OR (m.grupo = $2 AND i.periodo_fin <= NOW()))
          UNION ALL
          SELECT concat('reto-', p.id, '-', paso.n), e->>'clave', concat(e->>'titulo', ' · ', e->>'campana'),
                 'diaria', NULL, CASE WHEN (e->>'exp')::int > 0 THEN jsonb_build_object('tipo','exp','cantidad',(e->>'exp')::int) END,
                 (e->>'objetivo')::int, (e->>'objetivo')::int, false,
                 extract(epoch from (e->>'cumplidoEn')::timestamptz)::float8 * 1000,
                 extract(epoch from (e->>'cumplidoEn')::timestamptz)::float8 * 1000,
                 extract(epoch from (e->>'cumplidoEn')::timestamptz)::float8 * 1000
            FROM reto_participaciones p CROSS JOIN LATERAL jsonb_array_elements(p.pasos) WITH ORDINALITY paso(e,n)
           WHERE p.usuario_id=$1 AND e->>'titulo' IS NOT NULL AND e->>'cumplidoEn' IS NOT NULL
          ) historial ORDER BY completada DESC, id DESC
          LIMIT ${LIMITE_DEL_HISTORIAL}`,
        [usuarioId, GRUPO_DE_LA_SORPRESA],
      ),
      pool.query<{ misiones_completadas: number }>(`SELECT misiones_completadas FROM usuario_progreso WHERE usuario_id = $1`, [usuarioId]),
    ]);

    return {
      total: totalR.rows[0]?.misiones_completadas ?? 0,
      inicio: grupoDe(vigentesR.rows, "inicio"),
      diarias: grupoDe(vigentesR.rows, "diaria"),
      semanales: grupoDe(vigentesR.rows, "semanal"),
      historial: historialR.rows.map((h) => ({
        id: h.id,
        nombre: h.nombre,
        periodicidad: h.periodicidad,
        periodo: `${FECHA.format(h.inicio)} – ${FECHA.format(h.fin)}`,
        completadaEn: FECHA_Y_HORA.format(h.completada),
        recompensa: textoDeRecompensa(
          recompensaDeInstancia(h.recompensa_instancia, h.recompensa),
        ),
        clave: esMisionSorpresa(h.clave) ? GRUPO_DE_LA_SORPRESA : h.clave,
        sorpresa: esMisionSorpresa(h.clave)
          ? {
              quien: h.vencida ? null : (misionSorpresaDe(h.clave)?.quien ?? null),
              vencida: h.vencida,
              progreso: h.progreso,
              objetivo: h.objetivo,
            }
          : null,
      })),
    };
  } catch (error) {
    console.error("Error armando las misiones", error);
    return null;
  }
}
