// Resumen del envío en la ventana «Aporte enviado» (RF-GAM-105; lienzo «10. Tarjeta al enviar», versión D aprobada
// el 2026-12-06: la ventana estándar de la app con un resumen corto debajo del texto). Lo que POST /api/aportes
// devuelve en `resumen` y pinta components/aportes/ResumenDelEnvio.tsx. Sin imports de servidor.

export type OrigenDeLaBonificacion = "potenciador" | "bienvenida" | "ambos";

/** Una línea del resumen. Máximo MAXIMO_DE_LINEAS, en este orden: racha, reto, misiones. */
export type LineaDelEnvio =
  | { tipo: "racha"; dia: number; crecio: boolean }
  | { tipo: "reto" }
  | { tipo: "mision"; id: string; nombre: string; recompensa: string | null };

export type ResumenDelEnvio = {
  /**
   * EXP que daría al aceptarse (★1 y ★5) con la bonificación vigente al enviar, la misma cuenta que
   * lib/gamificacion/recompensas.ts. null si este aporte no daría EXP (módulo sin lanzar, sin parámetros).
   */
  exp: { minimo: number; maximo: number; bonificacion: number; origen: OrigenDeLaBonificacion | null } | null;
  lineas: LineaDelEnvio[];
};

export const MAXIMO_DE_LINEAS = 3;
