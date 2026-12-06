// Datos nuevos del Resumen de Mi progreso (2026-11-29; decisiones del responsable del 28 nov, lienzo «Resumen con mejoras»):
// lo que el Resumen necesita y que no traen obtenerResumenDeProgreso(), obtenerMisiones() ni obtenerPantallaDeMedallas().
// Solo lectura y solo de la persona con sesión. Cada dato se pide por separado y, si falla, queda en su valor vacío (se
// loguea): el Resumen se ve igual, sin ese dato.
//
// - EXP de la semana (calendario de Tepic, lunes a domingo, como las misiones semanales): suma neta de exp_movimientos.
// - Lo que suma un aporte (parametros_gamificacion vigente): «una foto suma de 20 a 40» y lo mínimo que da cualquiera.
//   Sin potenciador: el potenciador es temporal y el texto no debe prometerlo.
// - Campañas para el botón «Aportar»: las mismas «para ti» de /inicio (sus temáticas o su ubicación, sin las
//   populares de otras), en su orden de relevancia y sin las que la persona ya llenó su cuota (el botón no debe llevar a
//   «ya no puedes enviar»). Desde el 2026-12-03 van varias, con sus tipos de dato y si la persona ya aportó ahí o en esa
//   temática: el encabezado elige la primera que sirve para la «misión lista» (campanaCumpleRequisito, uno-mas.ts) y
//   explica por qué la sugiere. La cifra de aportantes de hoy no elige la campaña; solo decide si se dice.
// - Aportantes de hoy (norma social local): personas distintas que enviaron un aporte hoy a esa campaña, sin contar los
//   invalidados, los marcados como inapropiados ni los rechazados. Solo el número agregado, nunca quiénes.

import { pool } from "@/lib/db";
import { ahoraEnZona, ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { CAMPANAS_PARA_TI, campanasParaTi } from "@/lib/usuarios/inicio";
import { leerParametros } from "./parametros";
import { UMBRAL_DE_APORTANTES_HOY, expMinimaPorAporte, expPorAporteDe, type CampanaParaElRequisito } from "./uno-mas";

/** Cuántas campañas candidatas se mandan al encabezado. */
const CAMPANAS_CANDIDATAS = 8;

export type CampanaSugerida = CampanaParaElRequisito & {
  id: string;
  nombre: string;
  tematica: string;
  /** Por qué es «para ti»: su temática está en tus intereses o está en tu zona. */
  motivo: "interes" | "estado" | "popular";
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
  /** Campañas donde puede aportar, en orden de relevancia; vacío si no hay. */
  campanas: CampanaSugerida[];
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

/** Las campañas donde la persona todavía puede enviar: sin las que ya llenaron su cuota por persona (como en /aportar). */
async function conCuotaLibre(usuarioId: number | string, campanaIds: number[]): Promise<Set<number>> {
  const { rows } = await pool.query<{ id: number }>(
    `SELECT c.id
       FROM campanas c
      WHERE c.id = ANY($1::int[])
        AND (SELECT COUNT(*) FROM aportes a WHERE a.campaign_id = c.id AND a.user_id = $2) < c.quota_per_user`,
    [campanaIds, usuarioId],
  );
  return new Set(rows.map((r) => r.id));
}

/** Tipos de dato de cada campaña y si la persona ya aportó en ella o en su temática (para el requisito de la misión). */
async function datosParaElRequisito(usuarioId: number | string, campanaIds: number[]): Promise<Map<number, CampanaParaElRequisito>> {
  const { rows } = await pool.query<{ id: number; tipos: string[]; ya_aportaste: boolean; tematica_ya_aportada: boolean }>(
    `SELECT c.id,
            -- Solo los tipos donde la persona todavía puede enviar (2026-12-03), con las mismas reglas que el envío
            -- (lib/aportes/comun.ts): cupo total del tipo (enviados cuenta los no rechazados) y tope por persona del
            -- tipo (cuenta todos sus aportes de ese tipo, como aportesDeLaPersonaPorTipo).
            COALESCE((SELECT array_agg(ct.tipo ORDER BY ct.orden) FROM campana_tipos ct
                       WHERE ct.campana_id = c.id
                         AND (ct.limite IS NULL OR ct.enviados < ct.limite)
                         AND (ct.cuota_por_persona IS NULL
                              OR (SELECT COUNT(*) FROM aportes a
                                   WHERE a.campaign_id = c.id AND a.user_id = $2 AND a.file_type = ct.tipo) < ct.cuota_por_persona)),
                     '{}') AS tipos,
            EXISTS (SELECT 1 FROM aportes a WHERE a.campaign_id = c.id AND a.user_id = $2) AS ya_aportaste,
            EXISTS (SELECT 1 FROM aportes a JOIN campanas o ON o.id = a.campaign_id
                     WHERE a.user_id = $2
                       AND lower(COALESCE(NULLIF(o.tematica, ''), o.tag)) = lower(COALESCE(NULLIF(c.tematica, ''), c.tag))) AS tematica_ya_aportada
       FROM campanas c
      WHERE c.id = ANY($1::int[])`,
    [campanaIds, usuarioId],
  );
  return new Map(rows.map((r) => [r.id, { tipos: r.tipos, yaAportaste: r.ya_aportaste, tematicaYaAportada: r.tematica_ya_aportada }]));
}

async function campanasSugeridas(usuario: Usuario, zona: Zona): Promise<CampanaSugerida[]> {
  try {
    const todas = await campanasParaTi(usuario, CAMPANAS_PARA_TI, { zona, sinPopulares: true });
    const libres = todas.length > 0 ? await conCuotaLibre(usuario.id, todas.map((c) => Number(c.id))) : new Set<number>();
    const candidatas = todas.filter((c) => libres.has(Number(c.id))).slice(0, CAMPANAS_CANDIDATAS);
    if (candidatas.length === 0) return [];
    const ids = candidatas.map((c) => Number(c.id));
    const [hoy, requisito] = await Promise.all([
      aportantesDeHoy(ids).catch((error) => {
        console.error("Error leyendo los aportantes de hoy", error);
        return new Map<number, number>();
      }),
      datosParaElRequisito(usuario.id, ids),
    ]);
    // Sin ningún tipo con lugar, el botón «Aportar» llevaría a una página donde no se puede enviar: se quita.
    return candidatas.flatMap((c) => {
      const personas = hoy.get(Number(c.id)) ?? 0;
      const datos = requisito.get(Number(c.id));
      if (!datos || datos.tipos.length === 0) return [];
      return {
        ...datos,
        id: c.id,
        nombre: c.nombre,
        tematica: c.tematica,
        motivo: c.motivo,
        aportaronHoy: personas >= UMBRAL_DE_APORTANTES_HOY ? personas : null,
      } satisfies CampanaSugerida;
    });
  } catch (error) {
    console.error("Error eligiendo las campañas sugeridas del Resumen", error);
    return [];
  }
}

export async function obtenerExtrasDelResumen(usuario: Usuario, zona: Zona): Promise<ExtrasDelResumen> {
  const [semana, exp, campanas] = await Promise.all([expDeLaSemana(usuario.id), expDeLosAportes(), campanasSugeridas(usuario, zona)]);
  return { expDeLaSemana: semana, ...exp, campanas, minutosParaMedianoche: minutosParaMedianoche() };
}
