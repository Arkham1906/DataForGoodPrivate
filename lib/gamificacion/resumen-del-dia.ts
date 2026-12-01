// Datos nuevos del Resumen de Mi progreso (2026-11-29; decisiones del responsable del 28 nov, lienzo «Resumen con mejoras»):
// lo que el Resumen necesita y que no traen obtenerResumenDeProgreso(), obtenerMisiones() ni obtenerPantallaDeMedallas().
// Solo lectura y solo de la persona con sesión. Cada dato se pide por separado y, si falla, queda en su valor vacío (se
// loguea): el Resumen se ve igual, sin ese dato.
//
// - EXP de la semana (calendario de Tepic, lunes a domingo, como las misiones semanales): suma neta de exp_movimientos.
// - Lo que suma un aporte (parametros_gamificacion vigente): «una foto suma de 20 a 40» y lo mínimo que da cualquiera.
//   Sin potenciador: el potenciador es temporal y el texto no debe prometerlo.
// - Campaña sugerida para el botón «Aportar»: las mismas «para ti» de /inicio (sus temáticas o su ubicación, sin las
//   populares de otras). Entre ellas, la primera con aportantes de hoy suficientes para decirlo; si ninguna llega, la
//   primera, sin la cifra.
// - Aportantes de hoy (norma social local): personas distintas que enviaron un aporte hoy a esa campaña, sin contar los
//   invalidados, los marcados como inapropiados ni los rechazados. Solo el número agregado, nunca quiénes.

import { pool } from "@/lib/db";
import { ahoraEnZona, ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { CAMPANAS_PARA_TI, campanasParaTi } from "@/lib/usuarios/inicio";
import { leerParametros } from "./parametros";
import { UMBRAL_DE_APORTANTES_HOY, expMinimaPorAporte, expPorAporteDe } from "./uno-mas";

export type CampanaSugerida = {
  id: string;
  nombre: string;
  /** Personas que aportaron hoy; null si son menos que el umbral (no se dice). */
  aportaronHoy: number | null;
};

export type ExtrasDelResumen = {
  /** EXP ganada de lunes a hoy; puede ser 0 o negativa si hubo descuentos. */
  expDeLaSemana: number;
  /** Lo que suma una foto, de la calificación más baja a la más alta; null si no hay parámetros. */
  expPorFoto: { minima: number; maxima: number } | null;
  /** Lo menos que da un aporte aceptado de cualquier tipo; 0 si no hay parámetros. */
  expMinimaPorAporte: number;
  campana: CampanaSugerida | null;
  /** Minutos que quedan del día en Tepic: lo que dura hoy para que la racha cuente. */
  minutosParaMedianoche: number;
};

type Usuario = { id: number | string; state: string | null; intereses: string[] };
type Zona = { estado: string; municipio: string } | null;

function minutosParaMedianoche(): number {
  const { hour, minute } = ahoraEnZona();
  return 24 * 60 - (hour * 60 + minute);
}

async function expDeLaSemana(usuarioId: number | string): Promise<number> {
  try {
    const { rows } = await pool.query<{ exp: number }>(
      `SELECT COALESCE(SUM(exp), 0)::int AS exp
         FROM exp_movimientos
        WHERE usuario_id = $1
          AND creado_en >= (date_trunc('week', NOW() AT TIME ZONE $2::text) AT TIME ZONE $2::text)`,
      [usuarioId, ZONA_DE_CAMPANAS],
    );
    return rows[0]?.exp ?? 0;
  } catch (error) {
    console.error("Error leyendo la EXP de la semana", error);
    return 0;
  }
}

async function expDeLosAportes(): Promise<Pick<ExtrasDelResumen, "expPorFoto" | "expMinimaPorAporte">> {
  try {
    const parametros = await leerParametros(pool);
    if (!parametros) return { expPorFoto: null, expMinimaPorAporte: 0 };
    return { expPorFoto: expPorAporteDe(parametros.valores, "foto"), expMinimaPorAporte: expMinimaPorAporte(parametros.valores) };
  } catch (error) {
    console.error("Error leyendo lo que suma un aporte", error);
    return { expPorFoto: null, expMinimaPorAporte: 0 };
  }
}

/** Personas distintas que aportaron hoy (en Tepic) a cada campaña. Una campaña sin aportes de hoy no aparece. */
async function aportantesDeHoy(campanaIds: number[]): Promise<Map<number, number>> {
  if (campanaIds.length === 0) return new Map();
  const { rows } = await pool.query<{ campana_id: number; personas: number }>(
    `SELECT a.campaign_id AS campana_id, COUNT(DISTINCT COALESCE(a.user_id::text, a.anonimo_id::text))::int AS personas
       FROM aportes a
      WHERE a.campaign_id = ANY($1::int[])
        AND a.invalidado_en IS NULL
        AND NOT a.inapropiado
        AND a.status <> 'rechazado'
        AND a.submitted_at >= (date_trunc('day', NOW() AT TIME ZONE $2::text) AT TIME ZONE $2::text)
      GROUP BY a.campaign_id`,
    [campanaIds, ZONA_DE_CAMPANAS],
  );
  return new Map(rows.map((r) => [r.campana_id, r.personas]));
}

async function campanaSugerida(usuario: Usuario, zona: Zona): Promise<CampanaSugerida | null> {
  try {
    const candidatas = await campanasParaTi(usuario, CAMPANAS_PARA_TI, { zona, sinPopulares: true });
    if (candidatas.length === 0) return null;
    const hoy = await aportantesDeHoy(candidatas.map((c) => Number(c.id))).catch((error) => {
      console.error("Error leyendo los aportantes de hoy", error);
      return new Map<number, number>();
    });
    const concurrida = candidatas.find((c) => (hoy.get(Number(c.id)) ?? 0) >= UMBRAL_DE_APORTANTES_HOY);
    const elegida = concurrida ?? candidatas[0];
    const personas = hoy.get(Number(elegida.id)) ?? 0;
    return { id: elegida.id, nombre: elegida.nombre, aportaronHoy: personas >= UMBRAL_DE_APORTANTES_HOY ? personas : null };
  } catch (error) {
    console.error("Error eligiendo la campaña sugerida del Resumen", error);
    return null;
  }
}

export async function obtenerExtrasDelResumen(usuario: Usuario, zona: Zona): Promise<ExtrasDelResumen> {
  const [semana, exp, campana] = await Promise.all([expDeLaSemana(usuario.id), expDeLosAportes(), campanaSugerida(usuario, zona)]);
  return { expDeLaSemana: semana, ...exp, campana, minutosParaMedianoche: minutosParaMedianoche() };
}
