export const ESTADOS_DEL_HISTORIAL = {
  supervisadas: { titulo: "Supervisadas", etiqueta: "Supervisada", tono: "ok" },
  rechazadas: { titulo: "Rechazadas", etiqueta: "Rechazada por ti", tono: "danger" },
  dejadas: { titulo: "Dejadas de supervisar", etiqueta: "Dejada de supervisar", tono: "warn" },
  finalizadas: { titulo: "Finalizadas", etiqueta: "Finalizada", tono: "info" },
} as const;

export type EstadoDelHistorial = keyof typeof ESTADOS_DEL_HISTORIAL;
export type FiltroDelHistorial = EstadoDelHistorial | "";

export function filtroDelHistorial(valor: unknown): FiltroDelHistorial {
  return typeof valor === "string" && Object.hasOwn(ESTADOS_DEL_HISTORIAL, valor) ? valor as EstadoDelHistorial : "";
}

export type ConsultaDelHistorial = { filtro?: unknown; q?: unknown; tematica?: unknown };
export const CLAVES_DE_FILTROS_DEL_HISTORIAL = ["filtro", "q", "tematica"] as const;

export type FiltrosDelHistorial = {
  filtro: FiltroDelHistorial;
  q: string;
  tematica: string;
};

export function filtrosDelHistorial(consulta: ConsultaDelHistorial = {}): FiltrosDelHistorial {
  return {
    filtro: filtroDelHistorial(consulta.filtro),
    q: typeof consulta.q === "string" ? consulta.q.slice(0, 100).trim() : "",
    tematica: typeof consulta.tematica === "string" ? consulta.tematica.slice(0, 120).trim() : "",
  };
}
