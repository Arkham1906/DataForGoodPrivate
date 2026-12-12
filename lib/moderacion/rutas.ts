// Rutas de la moderación (reportes y sanciones) según la zona desde la que se modera (2026-10-13):
// el SuperUsuario en modo supervisor (/supervisar/...) o un usuario con rol de supervisor
// (/supervision/...). Sin imports de servidor: lo usan las pantallas y los componentes cliente
// de components/moderacion. Las mismas pantallas se muestran en las dos zonas.
// Desde el 2026-11-28 (a pedido del usuario: "reorganizar el sistema de sanciones") las sanciones del SuperUsuario
// ya no están en el modo supervisor: viven en Usuarios › Sanciones (/sanciones; Tickets y Apelaciones son pestañas de
// Usuarios al lado). La zona "supervisar" sigue diciendo qué sesión modera (la raíz).

import { CLAVES_DE_FILTROS_DEL_HISTORIAL, type FiltrosDelHistorial } from "@/lib/supervision/filtros-de-historial";

export type ZonaDeModeracion = "supervisar" | "supervision";

export const ZONAS_DE_MODERACION = new Set<string>(["supervisar", "supervision"]);
export const RUTA_DEL_HISTORIAL_DE_SUPERVISION = "/cuenta/historial-supervision";
export const PESTANA_HISTORIAL_DE_SUPERVISION = "historial";
export const PESTANA_ABANDONADAS_DE_SUPERVISION = "abandonadas";
export const RUTA_HISTORIAL_ROOT = "/supervisar/historial";
export const RUTA_CAMPANAS_ABANDONADAS_ROOT = "/supervisar/abandonadas";

export function consultaDeHistorialRoot(consulta: { q?: unknown; movimiento?: unknown; pagina?: unknown }): URLSearchParams {
  const params = new URLSearchParams();
  for (const clave of ["q", "movimiento", "pagina"] as const) {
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
     * La primera pestaña, el dashboard: /supervision (2026-11-13) y /supervisar/dashboard (2026-11-26, a pedido del
     * usuario: "lo mismo que se ve en el supervisor de usuario común"; /supervisar sigue siendo la lista de campañas).
     */
    dashboard: zona === "supervision" ? base : `${base}/dashboard`,
    /** Las listas de campañas (por supervisar, supervisadas...): en /supervision su propia pestaña desde el 2026-11-13. */
    campanas: zona === "supervision" ? `${base}/campanas` : base,
    reportes: `${base}/reportes`,
    reportesResueltos: `${base}/reportes?estado=resueltos`,
    /** El SuperUsuario en /sanciones (2026-11-28; antes /supervisar/sanciones); el supervisor en /supervision/sanciones. */
    sanciones: zona === "supervisar" ? "/sanciones" : `${base}/sanciones`,
    /** Dar un aviso o banear; con `reportes` confirma los reportes de esa clave. */
    sancionar: (usuarioId: string, reportes?: string) =>
      `${zona === "supervisar" ? "" : base}/sanciones/${usuarioId}${reportes ? `?reportes=${encodeURIComponent(reportes)}` : ""}`,
    /** Ficha de una campaña: la del panel para el SuperUsuario, la pública de la app para un supervisor. */
    campana: (campanaId: string) => (zona === "supervisar" ? `/sistema/campanas/${campanaId}` : `/campanas/${campanaId}`),
    /** Ficha de supervisión de una campaña reportada, conservando el caso para sancionarlo desde ahí. */
    campanaReportada: (campanaId: string, reportes?: string) =>
      `/${zona}/${campanaId}${reportes ? `?reportes=${encodeURIComponent(reportes)}` : ""}`,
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
