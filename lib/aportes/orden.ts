import { ESTRELLAS_MAXIMAS } from "./calificacion";

export const ORDENES_POR_FECHA = [
  { value: "recientes", label: "Más recientes" },
  { value: "antiguos", label: "Más antiguos" },
] as const;

export const ORDENES_CON_CALIFICACION = [
  ...ORDENES_POR_FECHA,
  { value: "mayor-calificacion", label: "Mayor calificación" },
  { value: "menor-calificacion", label: "Menor calificación" },
] as const;

export const ORDENES_DE_MIS_APORTES = [
  ...ORDENES_CON_CALIFICACION,
  { value: "mas-exp", label: "Más EXP ganada" },
  { value: "menos-exp", label: "Menos EXP ganada" },
];

export type OrdenVisibleAlRevisor = typeof ORDENES_CON_CALIFICACION[number]["value"];

type AporteOrdenable = { submittedAt: string; calificacion?: number | null; expOtorgada?: number | null };

export function compararAportes<T extends AporteOrdenable>(a: T, b: T, orden: string, fechaDe: (aporte: T) => string = (aporte) => aporte.submittedAt): number {
  const recientesPrimero = Date.parse(fechaDe(b)) - Date.parse(fechaDe(a));
  const sinCalificacionAlFinal = ESTRELLAS_MAXIMAS + 1;
  switch (orden) {
    case "antiguos":
      return -recientesPrimero;
    case "mayor-calificacion":
      return (b.calificacion ?? 0) - (a.calificacion ?? 0) || recientesPrimero;
    case "menor-calificacion":
      return (a.calificacion ?? sinCalificacionAlFinal) - (b.calificacion ?? sinCalificacionAlFinal) || recientesPrimero;
    case "mas-exp":
      return (b.expOtorgada ?? 0) - (a.expOtorgada ?? 0) || recientesPrimero;
    case "menos-exp":
      return (a.expOtorgada ?? 0) - (b.expOtorgada ?? 0) || recientesPrimero;
    default:
      return recientesPrimero;
  }
}
