// La revisión ordinaria decide solo aportes pendientes. Excepcionalmente, el creador puede corregir
// una vez la decisión de un revisor mediante POST /api/aportes/[id]/corregir.
// Quien aportó puede corregir y reenviar un rechazo ordinario; una corrección del creador lo cierra.
// Sin imports de servidor: lo usan route handlers, lib/aportes/sanciones-anonimas.ts y las pantallas cliente.

/**
 * Estados de un aporte que aún espera decisión. espera_final viene de la revisión en dos
 * instancias que se quitó el 2026-10-06: si queda alguno, se decide como un pendiente.
 */
export const ESTADOS_SIN_DECISION = ["pendiente", "espera_final"];

/** true si el aporte ya está aceptado o rechazado. */
export function tieneDecision(status: string): boolean {
  return !ESTADOS_SIN_DECISION.includes(status);
}
