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
