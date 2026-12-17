import { cantidadDeAportes } from "@/lib/campanas/paginacion";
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

export const ORDENES_DEL_HISTORIAL = [
  { value: "", label: "Más recientes" },
  { value: "antiguas", label: "Más antiguas" },
  { value: "nombre_asc", label: "Nombre: A a Z" },
  { value: "nombre_desc", label: "Nombre: Z a A" },
] as const;
type OrdenDelHistorial = typeof ORDENES_DEL_HISTORIAL[number]["value"];

export type ConsultaDelHistorial = { filtro?: unknown; q?: unknown; tematica?: unknown; orden?: unknown; cantidad?: unknown };
export const CLAVES_DE_FILTROS_DEL_HISTORIAL = ["filtro", "q", "tematica", "orden", "cantidad"] as const;

export type FiltrosDelHistorial = {
  cantidad?: string;
  filtro: FiltroDelHistorial;
  q: string;
  tematica: string;
  orden: OrdenDelHistorial;
};

export function filtrosDelHistorial(consulta: ConsultaDelHistorial = {}): FiltrosDelHistorial {
  return {
    ...(consulta.cantidad !== undefined ? { cantidad: String(cantidadDeAportes(consulta.cantidad)) } : {}),
    filtro: filtroDelHistorial(consulta.filtro),
    q: typeof consulta.q === "string" ? consulta.q.slice(0, 100).trim() : "",
    tematica: typeof consulta.tematica === "string" ? consulta.tematica.slice(0, 120).trim() : "",
    orden: ORDENES_DEL_HISTORIAL.find((opcion) => opcion.value === consulta.orden)?.value ?? "",
  };
}
