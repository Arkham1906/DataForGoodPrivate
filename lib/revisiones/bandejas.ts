type Decision = "aceptado" | "rechazado";

export const RUTA_DE_AMONESTACIONES = "/revisiones/amonestaciones";

export const BANDEJAS_DE_REVISION = {
  todos: { titulo: "Todos los aportes", pendientes: true, decisiones: ["aceptado", "rechazado"], vacio: "Aún no tienes aportes en tus campañas de revisión." },
  "por-revisar": { titulo: "Aportes por revisar", pendientes: true, decisiones: [], vacio: "No tienes aportes por revisar." },
  revisados: { titulo: "Aportes revisados", pendientes: false, decisiones: ["aceptado"], vacio: "Aún no has aceptado aportes como revisor." },
  rechazados: { titulo: "Aportes rechazados", pendientes: false, decisiones: ["rechazado"], vacio: "Aún no has rechazado aportes como revisor." },
} satisfies Record<string, { titulo: string; pendientes: boolean; decisiones: Decision[]; vacio: string }>;

export type BandejaDeRevision = keyof typeof BANDEJAS_DE_REVISION;

export function esBandejaDeRevision(valor: string | null): valor is BandejaDeRevision {
  return valor !== null && Object.hasOwn(BANDEJAS_DE_REVISION, valor);
}

export function rutaDeBandejaDeRevision(bandeja: BandejaDeRevision) {
  return `/revisiones/aportes/${bandeja}`;
}
