// Guía de la primera semana (2026-12-05; lienzo «9. Semana de bienvenida», tableros D y E): las misiones de inicio
// presentadas como 5 pasos. Sin imports de servidor.

import type { SemanaDeBienvenida } from "./bienvenida-tipos";

/** Orden de la guía. Las misiones cuentan en cualquier orden; esto solo decide cómo se muestran y cuál es «el paso actual». */
export const ORDEN_DE_LA_GUIA = ["i_guarda_campana", "i_inscripcion", "i_primer_aporte", "i_primer_aceptado", "i_dos_dias"] as const;

/** Posición de una misión de inicio en la guía; las que no están van al final, en su orden. */
export function posicionEnLaGuia(clave: string): number {
  const i = (ORDEN_DE_LA_GUIA as readonly string[]).indexOf(clave);
  return i === -1 ? ORDEN_DE_LA_GUIA.length : i;
}

export type PasoDeLaGuia = {
  id: string;
  clave: string;
  nombre: string;
  completada: boolean;
  progreso: number;
  objetivo: number;
  exp: number;
  /** Por qué importa, en una línea; vacío si la misión no tiene texto propio. */
  porQue: string;
  accion: { texto: string; href: string };
};

export type GuiaDePrimeraSemana = {
  pasos: PasoDeLaGuia[];
  /** Índice del paso actual: el primero sin completar; null con todos completados. */
  actual: number | null;
  expRecibida: number;
  expTotal: number;
  semana: SemanaDeBienvenida | null;
  /** Primeros Pasos, si ya la ganó (su imagen y su listón); null si no. */
  medalla: { imagen: string; liston: string } | null;
};
