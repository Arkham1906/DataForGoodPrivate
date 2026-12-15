// Qué muestra cada pestaña de la lista de campañas de supervisión (2026-11-25, a pedido del usuario: todo título
// lleva debajo qué se está viendo). Lo usan /supervision/campanas (ListaDeSupervision) y /supervisar (pestanas.tsx),
// que comparten los estados de campaña. Sin imports de servidor: lo leen componentes cliente.

export type PestanaDeSupervision = "pending" | "supervised" | "flagged" | "finished";
export const PESTANA_TODAS_DE_SUPERVISION = "todas";
export const PESTANA_POR_SUPERVISAR = "por-supervisar";
export type PestanaDeListaDeSupervision = PestanaDeSupervision | typeof PESTANA_TODAS_DE_SUPERVISION;

// Valores de las pestañas. El SuperUsuario conserva estos valores en ?pestana=.
export const VALOR_DE_PESTANA: Record<PestanaDeSupervision, string> = {
  pending: "",
  supervised: "supervisadas",
  flagged: "reportadas",
  finished: "finalizadas",
};

export function pestanaDeSupervision(valor: string | null | undefined): PestanaDeSupervision {
  const pestanas = Object.keys(VALOR_DE_PESTANA) as PestanaDeSupervision[];
  return pestanas.find((pestana) => VALOR_DE_PESTANA[pestana] === valor) ?? "pending";
}

export function pestanaDeListaDeSupervision(valor: string | null | undefined): PestanaDeListaDeSupervision {
  return !valor || valor === PESTANA_TODAS_DE_SUPERVISION ? PESTANA_TODAS_DE_SUPERVISION : pestanaDeSupervision(valor);
}

export const FILTROS_DE_LISTA_DE_SUPERVISION = ["q", "tematica", "etiqueta", "tipo", "ubicacion", "clasificacion", "orden"] as const;

export function pestanaDeListaRoot(valor: string | null): PestanaDeListaDeSupervision {
  return valor === null || valor === PESTANA_TODAS_DE_SUPERVISION ? PESTANA_TODAS_DE_SUPERVISION : pestanaDeSupervision(valor);
}

export function parametrosDeListaRoot(pestana: PestanaDeListaDeSupervision, pagina = 1, filtros?: Pick<URLSearchParams, "get">): string {
  const params = new URLSearchParams();
  const cantidad = filtros?.get("cantidad");
  if (cantidad) params.set("cantidad", cantidad);
  if (pestana !== "todas") params.set("pestana", pestana === "pending" ? PESTANA_POR_SUPERVISAR : VALOR_DE_PESTANA[pestana]);
  for (const clave of FILTROS_DE_LISTA_DE_SUPERVISION) {
    const valor = filtros?.get(clave);
    if (valor) params.set(clave, valor);
  }
  if (pagina > 1) params.set("pagina", String(pagina));
  return params.size ? `?${params}` : "";
}

export function parametrosDeListaDeSupervision(estado: string | null, pagina: number, filtros?: Pick<URLSearchParams, "get">): string {
  const parametros = new URLSearchParams();
  const cantidad = filtros?.get("cantidad");
  if (cantidad) parametros.set("cantidad", cantidad);
  const pestana = pestanaDeListaDeSupervision(estado);
  const valor = pestana === PESTANA_TODAS_DE_SUPERVISION ? "" : pestana === "pending" ? PESTANA_POR_SUPERVISAR : VALOR_DE_PESTANA[pestana];
  if (valor) parametros.set("estado", valor);
  for (const clave of FILTROS_DE_LISTA_DE_SUPERVISION) {
    const filtro = filtros?.get(clave);
    if (filtro) parametros.set(clave, filtro);
  }
  if (pagina > 1) parametros.set("pagina", String(pagina));
  return parametros.size ? `?${parametros}` : "";
}

export const DESCRIPCION_DE_PESTANA: Record<PestanaDeSupervision, string> = {
  pending: "Campañas que sus creadores enviaron a revisión. Abre una para aceptarla o rechazarla antes de que se publique.",
  supervised: "Campañas aceptadas que siguen en curso: activas, programadas o pausadas. Puedes pausarlas, reanudarlas o finalizarlas.",
  flagged: "Campañas que se rechazaron en la revisión o que recibieron reportes.",
  finished: "Campañas que ya terminaron. En las que quedan por decidir, elige si sus datos se publican como datos abiertos.",
};
