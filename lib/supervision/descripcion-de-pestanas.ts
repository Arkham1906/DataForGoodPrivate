// Qué muestra cada pestaña de la lista de campañas de supervisión (2026-11-25, a pedido del usuario: todo título
// lleva debajo qué se está viendo). Lo usan /supervision/campanas (ListaDeSupervision) y /supervisar (pestanas.tsx),
// que comparten los estados de campaña. Sin imports de servidor: lo leen componentes cliente.

export type PestanaDeSupervision = "pending" | "supervised" | "flagged" | "finished";
export const PESTANA_TODAS_DE_SUPERVISION = "todas";
export const PESTANA_POR_SUPERVISAR = "por-supervisar";
export type PestanaDeListaDeSupervision = PestanaDeSupervision | typeof PESTANA_TODAS_DE_SUPERVISION;

// Valores del selector «Mostrar». El SuperUsuario también los usa en ?pestana=.
export const VALOR_DE_PESTANA: Record<PestanaDeSupervision, string> = {
  pending: "",
  supervised: "supervisadas",
  flagged: "reportadas",
  finished: "finalizadas",
};

export const VISTAS_DE_SUPERVISION = [
  { valor: VALOR_DE_PESTANA.pending, etiqueta: "Mostrar: por supervisar" },
  { valor: VALOR_DE_PESTANA.supervised, etiqueta: "Supervisadas" },
  { valor: VALOR_DE_PESTANA.flagged, etiqueta: "Reportadas o rechazadas" },
  { valor: VALOR_DE_PESTANA.finished, etiqueta: "Finalizadas" },
];

export function pestanaDeSupervision(valor: string | null | undefined): PestanaDeSupervision {
  const pestanas = Object.keys(VALOR_DE_PESTANA) as PestanaDeSupervision[];
  return pestanas.find((pestana) => VALOR_DE_PESTANA[pestana] === valor) ?? "pending";
}

export function pestanaDeListaDeSupervision(valor: string | null | undefined): PestanaDeListaDeSupervision {
  return !valor || valor === PESTANA_TODAS_DE_SUPERVISION ? PESTANA_TODAS_DE_SUPERVISION : pestanaDeSupervision(valor);
}

export function parametrosDeListaDeSupervision(estado: string | null, pagina: number): string {
  const parametros = new URLSearchParams();
  const pestana = pestanaDeListaDeSupervision(estado);
  const valor = pestana === PESTANA_TODAS_DE_SUPERVISION ? "" : pestana === "pending" ? PESTANA_POR_SUPERVISAR : VALOR_DE_PESTANA[pestana];
  if (valor) parametros.set("estado", valor);
  if (pagina > 1) parametros.set("pagina", String(pagina));
  return parametros.size ? `?${parametros}` : "";
}

export const DESCRIPCION_DE_PESTANA: Record<PestanaDeSupervision, string> = {
  pending: "Campañas que sus creadores enviaron a revisión. Abre una para aceptarla o rechazarla antes de que se publique.",
  supervised: "Campañas aceptadas que siguen en curso: activas, programadas o pausadas. Puedes pausarlas, reanudarlas o finalizarlas.",
  flagged: "Campañas que se rechazaron en la revisión o que recibieron reportes.",
  finished: "Campañas que ya terminaron. En las que quedan por decidir, elige si sus datos se publican como datos abiertos.",
};
