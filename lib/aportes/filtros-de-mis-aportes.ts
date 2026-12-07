import type { ContributionStatus } from "@/types";

export const SIN_TEMATICA_DE_APORTE = "Sin temática";

export const FILTROS_DE_CALIFICACION = {
  excepcionales: { titulo: "Excepcionales", minimo: 5 },
  sobresalientes: { titulo: "Sobresalientes o más", minimo: 4 },
} as const;

export type FiltroDeCalificacion = keyof typeof FILTROS_DE_CALIFICACION;
export const CLAVES_DE_CALIFICACION = Object.keys(FILTROS_DE_CALIFICACION) as FiltroDeCalificacion[];

export function coincideLaCalificacion(
  filtro: FiltroDeCalificacion,
  estado: ContributionStatus,
  calificacion: number | null | undefined,
): boolean {
  return estado === "aceptado" && (calificacion ?? 0) >= FILTROS_DE_CALIFICACION[filtro].minimo;
}
