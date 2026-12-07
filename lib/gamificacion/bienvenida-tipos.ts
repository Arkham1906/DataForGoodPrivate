// Tipos de la semana de bienvenida (2026-12-05; RF-GAM-106; lienzo «9. Semana de bienvenida»). Sin imports de
// servidor: los usan el menú lateral, Inicio y la celebración.

/** La semana de quien tiene la sesión, solo mientras dura. */
export type SemanaDeBienvenida = {
  /** Día en curso, de 1 a `dias` (24 horas desde el primer inicio de sesión cada uno). */
  dia: number;
  dias: number;
  /** ISO del final: primer inicio de sesión + `dias`. */
  finEn: string;
  /** Lo que suma al factor de EXP (0.5 = +50 %). */
  bonificacion: number;
  /** Misiones de la primera semana completadas y en total. */
  completadas: number;
  totalMisiones: number;
  /** Si ya vio la celebración de bienvenida (Inicio no repite el saludo mientras está pendiente). */
  celebrada: boolean;
};

/** Celebración única al empezar la semana: la semana y las misiones de la primera semana con su EXP. */
export type CelebracionDeBienvenida = SemanaDeBienvenida & {
  misiones: { clave: string; nombre: string; exp: number }[];
};
