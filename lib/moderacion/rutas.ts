// Rutas de la moderación (reportes y sanciones) según la zona desde la que se modera (2026-10-13):
// el SuperUsuario en modo supervisor (/supervisar/...) o un usuario con rol de supervisor
// (/supervision/...). Sin imports de servidor: lo usan las pantallas y los componentes cliente
// de components/moderacion. Las mismas pantallas se muestran en las dos zonas.

export type ZonaDeModeracion = "supervisar" | "supervision";

export const ZONAS_DE_MODERACION = new Set<string>(["supervisar", "supervision"]);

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
    sanciones: `${base}/sanciones`,
    /** Dar un aviso o banear; con `reportes` confirma los reportes de esa clave. */
    sancionar: (usuarioId: string, reportes?: string) =>
      `${base}/sanciones/${usuarioId}${reportes ? `?reportes=${encodeURIComponent(reportes)}` : ""}`,
    /** Ficha de una campaña: la del panel para el SuperUsuario, la pública de la app para un supervisor. */
    campana: (campanaId: string) => (zona === "supervisar" ? `/sistema/campanas/${campanaId}` : `/campanas/${campanaId}`),
    /** Ficha de supervisión de una campaña reportada, conservando el caso para sancionarlo desde ahí. */
    campanaReportada: (campanaId: string, reportes?: string) =>
      `/${zona}/${campanaId}${reportes ? `?reportes=${encodeURIComponent(reportes)}` : ""}`,
  };
}

/**
 * Pestañas de arriba, iguales en las dos zonas: Dashboard / Campañas / Reportes / Sanciones; el dashboard es lo
 * primero que se abre (/supervision desde el 2026-11-13; /supervisar desde el 2026-11-26, que antes no lo tenía).
 */
export function pestanasDeModeracion(zona: ZonaDeModeracion) {
  const r = rutasDeModeracion(zona);
  return [
    { href: r.dashboard, etiqueta: "Dashboard" },
    { href: r.campanas, etiqueta: "Campañas" },
    { href: r.reportes, etiqueta: "Reportes" },
    { href: r.sanciones, etiqueta: "Sanciones" },
  ];
}
