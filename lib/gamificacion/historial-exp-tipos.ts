// Contrato del historial de EXP (2026-11-14; SRS v1.3: RF-GAM-03, 07, 37 a 39; descuento por reporte, A1 de la
// propuesta v1.4). Lo arma lib/gamificacion/historial-exp.ts en el servidor y lo pintan la página /progreso/historial
// y components/gamificacion/HistorialDeExp.tsx. Sin imports de servidor.

import type { TipoDeAporte } from "./exp-reglas";
import { OPCIONES_DE_PERIODO, periodoDesde, type ClaveDePeriodo, type Periodo } from "../periodo";

/** Tipos que ve la persona. «ajuste» reúne los ajustes administrativos (ajuste_admin y el retirado ajuste_calidad). */
export type TipoDeMovimiento = "aporte" | "mision" | "bono" | "descuento" | "ajuste";

/** Filtros de la lista. «descuento» solo se ofrece si la persona tiene alguno (decisión del 2026-11-14). */
export type FiltroDeMovimientos = "todos" | "aporte" | "mision" | "bono" | "descuento";

export const FILTROS_DE_MOVIMIENTOS: readonly FiltroDeMovimientos[] = ["todos", "aporte", "mision", "bono", "descuento"];

/** Orden de la lista (2026-12-17, pedido del Dr.: más opciones de filtro). */
export type OrdenDeMovimientos = "recientes" | "antiguos" | "exp";
export const ORDENES_DE_MOVIMIENTOS: { valor: OrdenDeMovimientos; etiqueta: string }[] = [
  { valor: "recientes", etiqueta: "Más recientes" },
  { valor: "antiguos", etiqueta: "Más antiguos" },
  { valor: "exp", etiqueta: "Más EXP" },
];

/** Calificación mínima del aporte: «altos» = Sobresaliente (4) o más; «excepcional» = solo Excepcional (5). */
export type CalificacionDeFiltro = "altos" | "excepcional";

/** Periodos que se ofrecen en el historial (de lib/periodo; sin «Hoy», que casi nunca tiene más de un movimiento). */
export const PERIODOS_DEL_HISTORIAL: { clave: ClaveDePeriodo; etiqueta: string }[] = OPCIONES_DE_PERIODO.filter((o) =>
  (["semana", "30d", "mes", "90d", "anio", "historico", "personalizado"] as ClaveDePeriodo[]).includes(o.clave),
);

/**
 * Todo lo que filtra y ordena la lista (2026-12-17, lienzo «EXP: más opciones de filtro», opción A). Vive en la URL
 * de /progreso/historial para que se pueda recargar y compartir; lo que vale lo que hay por defecto no se escribe.
 * Calificación, tipo de dato y potenciador son solo de aportes: con otro tipo se descartan.
 */
export type OpcionesDeMovimientos = {
  filtro: FiltroDeMovimientos;
  periodo: Periodo;
  campana: number | null;
  calificacion: CalificacionDeFiltro | null;
  tipoDeDato: TipoDeAporte | null;
  potenciador: boolean;
  orden: OrdenDeMovimientos;
};

export const OPCIONES_POR_DEFECTO: OpcionesDeMovimientos = {
  filtro: "todos",
  periodo: { clave: "historico", desde: null, hasta: null },
  campana: null,
  calificacion: null,
  tipoDeDato: null,
  potenciador: false,
  orden: "recientes",
};

const TIPOS_DE_DATO_DEL_FILTRO = new Set<string>(["foto", "video", "audio", "documento", "texto"]);
type Lectura = Record<string, string | string[] | undefined> | URLSearchParams;
function leer(parametros: Lectura, clave: string): string | undefined {
  if (parametros instanceof URLSearchParams) return parametros.get(clave) ?? undefined;
  const valor = parametros[clave];
  return Array.isArray(valor) ? valor[0] : valor;
}

/** Deja solo lo que tiene sentido junto: los filtros de aportes se quitan con otro tipo. */
export function normalizarOpciones(o: OpcionesDeMovimientos): OpcionesDeMovimientos {
  return o.filtro === "aporte" ? o : { ...o, calificacion: null, tipoDeDato: null, potenciador: false };
}

/** Las opciones pedidas en la URL; lo que no se reconoce cae en su valor por defecto. */
export function opcionesDesde(parametros: Lectura): OpcionesDeMovimientos {
  const filtro = leer(parametros, "filtro");
  const campana = Number(leer(parametros, "campana"));
  const calificacion = leer(parametros, "calificacion");
  const dato = leer(parametros, "dato");
  const orden = leer(parametros, "orden");
  const periodoPedido = periodoDesde(
    { periodo: leer(parametros, "periodo"), desde: leer(parametros, "desde"), hasta: leer(parametros, "hasta") },
    "historico",
  );
  const periodo = PERIODOS_DEL_HISTORIAL.some((p) => p.clave === periodoPedido.clave) ? periodoPedido : OPCIONES_POR_DEFECTO.periodo;
  return normalizarOpciones({
    filtro: filtro && (FILTROS_DE_MOVIMIENTOS as readonly string[]).includes(filtro) ? (filtro as FiltroDeMovimientos) : "todos",
    periodo,
    campana: Number.isSafeInteger(campana) && campana > 0 ? campana : null,
    calificacion: calificacion === "altos" || calificacion === "excepcional" ? calificacion : null,
    tipoDeDato: dato && TIPOS_DE_DATO_DEL_FILTRO.has(dato) ? (dato as TipoDeAporte) : null,
    potenciador: leer(parametros, "potenciador") === "1",
    orden: ORDENES_DE_MOVIMIENTOS.some((x) => x.valor === orden) ? (orden as OrdenDeMovimientos) : "recientes",
  });
}

/** Las opciones como parámetros de URL, sin los valores por defecto. */
export function parametrosDe(o: OpcionesDeMovimientos): URLSearchParams {
  const p = new URLSearchParams();
  if (o.filtro !== "todos") p.set("filtro", o.filtro);
  if (o.periodo.clave === "personalizado" && o.periodo.desde && o.periodo.hasta) {
    p.set("desde", o.periodo.desde);
    p.set("hasta", o.periodo.hasta);
  } else if (o.periodo.clave !== "historico") p.set("periodo", o.periodo.clave);
  if (o.campana !== null) p.set("campana", String(o.campana));
  if (o.calificacion) p.set("calificacion", o.calificacion);
  if (o.tipoDeDato) p.set("dato", o.tipoDeDato);
  if (o.potenciador) p.set("potenciador", "1");
  if (o.orden !== "recientes") p.set("orden", o.orden);
  return p;
}

/** Hay algo más que el tipo: periodo, campaña, filtros de aportes u otro orden. */
export function hayFiltrosExtra(o: OpcionesDeMovimientos): boolean {
  return (
    o.periodo.clave !== "historico" || o.campana !== null || o.calificacion !== null || o.tipoDeDato !== null || o.potenciador || o.orden !== "recientes"
  );
}

/** Movimientos por página. Decisión del 2026-11-14: páginas numeradas de 10 (1 = los 10 más recientes, 2 = los 10
 *  anteriores…), en lugar de una lista que crece hacia abajo. */
export const MOVIMIENTOS_POR_PAGINA = 10;

export type MovimientoDeExp = {
  id: string;
  tipo: TipoDeMovimiento;
  /** Negativa en los descuentos. */
  exp: number;
  /** ISO. */
  creadoEn: string;
  /** Texto guardado con el movimiento; respaldo cuando falta la entidad relacionada (campaña o misión borradas). */
  motivo: string | null;
  campana: { id: number; nombre: string } | null;
  /** Aportes y descuentos: tipo de dato y calificación del aporte (del movimiento; sobreviven aunque el aporte se borre). */
  tipoDeDato: TipoDeAporte | null;
  calificacion: number | null;
  /** Aportes y descuentos: el aporte, si todavía existe (para enlazar a su detalle). */
  aporte: { id: number; enviadoEn: string | null } | null;
  /** Aportes: cómo se calculó, con lo que guardó el movimiento (RF-GAM-07). null si faltan datos (movimientos viejos). */
  calculo: {
    base: number;
    multCalidad: number;
    factor: number;
    bonificacionPotenciador: number;
    /** Semana de bienvenida (RF-GAM-106); 0 si no aplicó. */
    bonificacionBienvenida: number;
    multCampana: number;
  } | null;
  /** Aportes: si después un reporte lo descontó. */
  descontado: { id: string; en: string } | null;
  /** Descuentos: el movimiento original que devuelven. */
  original: { id: string; en: string; exp: number } | null;
  mision: { nombre: string; periodicidad: string; periodoInicio: string; periodoFin: string } | null;
  /** Bonos de cuota: la cuota y la EXP de referencia, con las reglas de la versión de parámetros con que se calculó. */
  bono: { cuota: number; expReferencia: number; porcentaje: number | null; minimo: number | null; maximo: number | null } | null;
};

export type PaginaDeMovimientos = {
  movimientos: MovimientoDeExp[];
  /** EXP de cada día que aparece en la página, completo aunque la página corte el día (clave: AAAA-MM-DD en la zona de la app). */
  totalesPorDia: Record<string, number>;
  /** Página mostrada, de 1 a `paginas` (1 si no hay movimientos). */
  pagina: number;
  paginas: number;
  /** Movimientos del filtro en total, en todas las páginas. */
  total: number;
  /** EXP de todos los movimientos del filtro (2026-12-17: «N movimientos · +X EXP con estos filtros»). */
  sumaExp: number;
};

export type ReglasDeExp = {
  expBase: Record<TipoDeAporte, number>;
  multiplicadores: { calificacion: number; multiplicador: number }[];
  bonificacionPotenciador: number;
  /** Semana de bienvenida de la versión vigente; null si no hay. */
  bienvenida: { bonificacion: number; dias: number } | null;
  factorMaximo: number;
  bono: { porcentaje: number; minimo: number; maximo: number; cuotaMinima: number };
};

export type HistorialDeExp = {
  /** EXP acumulada (usuario_progreso.exp_total), la misma que usan los rangos. */
  total: number;
  /** Suma de los movimientos por origen. descuentos es ≤ 0. */
  desglose: { aportes: number; misiones: number; bonos: number; descuentos: number; ajustes: number };
  hayDescuentos: boolean;
  hayAjustes: boolean;
  hayMovimientos: boolean;
  /** Aportes aceptados cuya EXP todavía no se registra (exp_otorgada NULL; la da el barrido de recompensas.ts). */
  enCamino: number;
  pagina: PaginaDeMovimientos;
  /** Opciones con que se pidió la primera página (las de la URL). */
  opciones: OpcionesDeMovimientos;
  /** Campañas donde la persona tiene movimientos, para el filtro de campaña. */
  campanas: { id: number; nombre: string }[];
  /** null si no hay parámetros vigentes: la página omite «Cómo se calcula». */
  reglas: ReglasDeExp | null;
};
