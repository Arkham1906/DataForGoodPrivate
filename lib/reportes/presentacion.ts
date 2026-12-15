export type EstadoDeCaso = "pendiente" | "esperando" | "resuelto" | "registrado";
export function estadoDeCaso(caso: { enTicket?: boolean; reportes: { estado: string }[] }): EstadoDeCaso {
  if (caso.enTicket) return "esperando";
  return caso.reportes.some((r) => r.estado === "pendiente") ? "pendiente" : "resuelto";
}
export function resultadoComunicable(estado: string | null): string | null {
  if (estado === "descartado") return "El reporte fue revisado y descartado.";
  if (estado === "sancionado") return "El reporte fue atendido por moderación.";
  return null;
}
