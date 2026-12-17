// Rutas de la moderación (reportes y sanciones) según la zona desde la que se modera (2026-10-13):
// el SuperUsuario en modo supervisor (/supervisar/...) o un usuario con rol de supervisor
// (/supervision/...). Sin imports de servidor: lo usan las pantallas y los componentes cliente
// de components/moderacion. Las mismas pantallas se muestran en las dos zonas.
// Desde el 2026-11-28 (a pedido del usuario: "reorganizar el sistema de sanciones") las sanciones del SuperUsuario
// ya no están en el modo supervisor: viven en Usuarios › Sanciones (/sanciones; Tickets y Apelaciones son pestañas de
// Usuarios al lado). La zona "supervisar" sigue diciendo qué sesión modera (la raíz).
// Desde el 2026-12-14 (a pedido del usuario: «quitar toda la sección de supervisor y que las funciones pasen
// directamente al SuperUsuario») ya no hay «Modo supervisor»: la zona "supervisar" apunta a la sección Campañas del
// panel (/sistema/campanas: Tablero, Listado, Por supervisar, Abandonadas, Historial y la ficha de cada campaña, con
// todas sus acciones) y los reportes de campañas y aportes van en Usuarios › Reportes de conducta
// (/reportes-y-apelaciones). Las rutas viejas /supervisar/... redirigen (next.config.ts).

import { CLAVES_DE_FILTROS_DEL_HISTORIAL, type FiltrosDelHistorial } from "@/lib/supervision/filtros-de-historial";

export type ZonaDeModeracion = "supervisar" | "supervision";

export const ZONAS_DE_MODERACION = new Set<string>(["supervisar", "supervision"]);
export const RUTA_DEL_HISTORIAL_DE_SUPERVISION = "/cuenta/historial-supervision";
export const PESTANA_HISTORIAL_DE_SUPERVISION = "historial";
export const PESTANA_ABANDONADAS_DE_SUPERVISION = "abandonadas";
export const RUTA_HISTORIAL_ROOT = "/sistema/campanas/historial";
export const RUTA_CAMPANAS_ABANDONADAS_ROOT = "/sistema/campanas/abandonadas";
export const RUTA_CAMPANAS_EN_CUSTODIA_ROOT = "/sistema/campanas/en-custodia";
/** Las campañas en revisión que espera el SuperUsuario (libres o tomadas por él), antes la pestaña «Por supervisar». */
export const RUTA_POR_SUPERVISAR_ROOT = "/sistema/campanas/por-supervisar";
/** La ficha de una campaña en el panel: datos, dictamen, supervisor, estado y datos abiertos (2026-12-14). */
export const rutaDeCampanaRoot = (campanaId: string) => `/sistema/campanas/${campanaId}`;
/** La bandeja de reportes del SuperUsuario: Reportes de conducta (2026-12-14). */
export const RUTA_REPORTES_ROOT = "/reportes-y-apelaciones";

export function consultaDeHistorialRoot(consulta: {
  q?: unknown; movimiento?: unknown; tematica?: unknown; orden?: unknown; pagina?: unknown; cantidad?: unknown;
}): URLSearchParams {
  const params = new URLSearchParams();
  for (const clave of ["q", "movimiento", "tematica", "orden", "pagina", "cantidad"] as const) {
    const valor = consulta[clave];
    if (typeof valor === "string" && valor) params.set(clave, valor);
  }
  return params;
}

export function rutaDelHistorialDeSupervision(pagina: number, enCampanas: boolean, filtros: Partial<FiltrosDelHistorial> = {}, soloAbandonadas = false): string {
  const ruta = enCampanas ? rutasDeModeracion("supervision").campanas : RUTA_DEL_HISTORIAL_DE_SUPERVISION;
  const params = new URLSearchParams();
  if (enCampanas) params.set("estado", soloAbandonadas ? PESTANA_ABANDONADAS_DE_SUPERVISION : PESTANA_HISTORIAL_DE_SUPERVISION);
  for (const clave of CLAVES_DE_FILTROS_DEL_HISTORIAL) {
    const valor = filtros[clave];
    if (valor) params.set(clave, valor);
  }
  if (pagina > 1) params.set("pagina", String(pagina));
  return params.size ? `${ruta}?${params}` : ruta;
}

export function rutaDeCampanaDelHistorial(id: string, pagina: number, enCampanas: boolean, filtros: Partial<FiltrosDelHistorial> = {}, soloAbandonadas = false): string {
  const base = enCampanas ? "/supervision" : RUTA_DEL_HISTORIAL_DE_SUPERVISION;
  const consulta = rutaDelHistorialDeSupervision(pagina, enCampanas, filtros, soloAbandonadas).split("?")[1];
  return `${base}/${id}${consulta ? `?${consulta}` : ""}`;
}

/** Nombre visible del caso; los nombres de rutas y datos conservan «reportes». */
export function nombreDeReporte(zona: ZonaDeModeracion, cantidad: number): string {
  return zona === "supervision"
    ? cantidad === 1 ? "amonestación" : "amonestaciones"
    : cantidad === 1 ? "reporte" : "reportes";
}

export function rutasDeModeracion(zona: ZonaDeModeracion) {
  const base = `/${zona}`;
  return {
    /**
     * La primera pestaña, el dashboard: /supervision (2026-11-13). El SuperUsuario, desde el 2026-12-14, en el Tablero de
     * Campañas (antes /supervisar/dashboard).
     */
    dashboard: zona === "supervision" ? base : "/sistema/campanas/dashboard",
    /** Las listas de campañas: en /supervision su propia pestaña; el SuperUsuario, «Por supervisar» de Campañas. */
    campanas: zona === "supervision" ? `${base}/campanas` : RUTA_POR_SUPERVISAR_ROOT,
    reportes: zona === "supervision" ? `${base}/reportes` : `${RUTA_REPORTES_ROOT}?tipo=contenido`,
    reportesResueltos: zona === "supervision" ? `${base}/reportes?estado=resueltos` : `${RUTA_REPORTES_ROOT}?tipo=contenido&vista=resueltos`,
    /** El SuperUsuario en /sanciones (2026-11-28; antes /supervisar/sanciones); el supervisor en /supervision/sanciones. */
    sanciones: zona === "supervisar" ? "/sanciones" : `${base}/sanciones`,
    /** Dar un aviso o banear; con `reportes` confirma los reportes de esa clave. */
    sancionar: (usuarioId: string, reportes?: string) =>
      `${zona === "supervisar" ? "" : base}/sanciones/${usuarioId}${reportes ? `?reportes=${encodeURIComponent(reportes)}` : ""}`,
    /** Un aporte reportado (solo lectura, con «Elegir sanción» y «Descartar»): el del SuperUsuario, en Reportes de conducta. */
    aporteReportado: (aporteId: string) =>
      zona === "supervisar" ? `${RUTA_REPORTES_ROOT}/aportes/${aporteId}` : `${base}/reportes/aportes/${aporteId}`,
    /** Ficha de una campaña: la del panel para el SuperUsuario, la pública de la app para un supervisor. */
    campana: (campanaId: string) => (zona === "supervisar" ? `/sistema/campanas/${campanaId}` : `/campanas/${campanaId}`),
    /** Ficha de supervisión de una campaña reportada, conservando el caso para sancionarlo desde ahí. */
    campanaReportada: (campanaId: string, reportes?: string) =>
      `${zona === "supervisar" ? rutaDeCampanaRoot(campanaId) : `/${zona}/${campanaId}`}${reportes ? `?reportes=${encodeURIComponent(reportes)}` : ""}`,
  };
}

/**
 * Las dos zonas comparten Tablero y Campañas.
 */
export function pestanasDeModeracion(zona: ZonaDeModeracion) {
  const r = rutasDeModeracion(zona);
  return [
    { href: r.dashboard, etiqueta: "Tablero" },
    { href: r.campanas, etiqueta: "Campañas" },
    { href: r.reportes, etiqueta: zona === "supervision" ? "Amonestaciones" : "Reportes" },
  ];
}
