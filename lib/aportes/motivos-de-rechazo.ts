// Motivos que se ofrecen en una lista al rechazar un aporte (también se puede redactar uno). Sin imports de
// servidor: lo usan las pantallas cliente del creador y del revisor. Los de "Reportar aporte" están en
// MOTIVOS_DE_REPORTE_DE_APORTE (lib/reportes/motivos.ts) desde el 2026-11-07.

import { OTRO_MOTIVO } from "@/lib/reportes/motivos";

export const MOTIVOS_DE_RECHAZO = [
  "Contenido borroso o ilegible",
  "No corresponde a la campaña",
  "Datos incompletos",
  "Contenido duplicado",
  "Contenido inapropiado",
  OTRO_MOTIVO,
];

const MOTIVOS_VALIDOS = new Set<string>(MOTIVOS_DE_RECHAZO);

/** Devuelve el motivo final; "Otro" requiere texto propio. */
export function resolverMotivoDeRechazo(seleccionado: string, propio: string): string | null {
  const texto = propio.trim();
  if (seleccionado === OTRO_MOTIVO) return texto || null;
  if (seleccionado && !MOTIVOS_VALIDOS.has(seleccionado)) return null;
  return texto || seleccionado || null;
}
