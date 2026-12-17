"use server";

// Server actions del SuperUsuario en /supervisar: dictaminar campañas (las toma al hacerlo), asignar una libre a un
// supervisor (2026-11-30, ./asignacion.ts), cambiar el supervisor de una que ya tiene, con motivo (2026-12-09, el
// mismo archivo), y pausarlas, reanudarlas o finalizarlas.
// Cada una verifica la sesión raíz; la lógica está en ./decision.ts.

import { revalidatePath } from "next/cache";
import { DECISIONES_DE_DATOS_ABIERTOS, decidirDatosAbiertos, type DecisionDeDatosAbiertos } from "@/lib/supervision/datos-abiertos";

import { hasRootSession } from "@/lib/rootSession";
import { asignarCampanaASupervisor, cambiarSupervisorDeCampana } from "@/lib/supervision/asignacion";
import { cancelarInvitacionDeCampana, invitarASupervisarCampana } from "@/lib/supervision/invitaciones-de-campana";
import { reanudarCampanaEnCustodia } from "@/lib/campanas/entregar-custodia";
import {
  asignarCampanaEnCustodia,
  cancelarInvitacionDeCustodia,
  invitarARecibirCampana,
} from "@/lib/campanas/traspaso-custodia";
import {
  ACCIONES_DE_SUPERVISION,
  registrarDecisionDeCampana,
  type AccionDeSupervision,
  type EntradaDeDecision,
} from "@/lib/supervision/decision";
import {
  CAMBIOS_DE_ESTADO_POR_SUPERVISION,
  cambiarEstadoPorSupervision,
  type CambioDeEstadoPorSupervision,
} from "@/lib/supervision/estado-por-supervision";

export type ResultadoDeSupervision = { ok: true; mensaje: string } | { ok: false; error: string };

/**
 * Dictamen del SuperUsuario desde /supervisar. Mismas reglas que un
 * supervisor (motivo obligatorio al rechazar, sanción opcional al creador, aceptada con
 * inicio futuro, notificación al creador), pero la autoría queda como SuperUsuario.
 * Desde el 2026-10-22 (a pedido del usuario) no hay botón "Supervisar esta campaña" para el
 * SuperUsuario: si nadie la supervisa, aceptar o rechazar la toma en el mismo paso (con su
 * `supervision.tomar` en la bitácora). Si la tomó un supervisor con cuenta, se le respeta.
 */
export async function decidirComoSuperUsuario(
  campanaId: string,
  accion: AccionDeSupervision,
  entrada: EntradaDeDecision = {},
): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d+$/.test(campanaId) || !ACCIONES_DE_SUPERVISION.has(accion)) {
    return { ok: false, error: "Petición inválida." };
  }

  // Ya la supervisa el SuperUsuario: sigue igual. Libre: la toma, después de validar. De otro supervisor: error.
  const resultado = await registrarDecisionDeCampana(campanaId, accion, entrada, { tipo: "root" }, { tomarSiEstaLibre: true });
  if (!resultado.ok) return { ok: false, error: resultado.error };

  revalidatePath("/sistema/campanas", "layout");
  return { ok: true, mensaje: resultado.mensaje };
}

/**
 * Asignar una campaña en revisión que nadie ha tomado a un supervisor que la tiene en su alcance temático
 * (2026-11-30, a pedido del usuario). Reglas en ./asignacion.ts.
 */
export async function asignarSupervisorComoSuperUsuario(
  campanaId: string,
  supervisorId: number,
): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d{1,9}$/.test(campanaId) || !Number.isInteger(supervisorId) || supervisorId <= 0) {
    return { ok: false, error: "Petición inválida." };
  }

  const resultado = await asignarCampanaASupervisor(campanaId, supervisorId);
  if (!resultado.ok) return resultado;

  revalidatePath("/sistema/campanas", "layout");
  revalidatePath("/sistema/pendientes");
  return { ok: true, mensaje: resultado.mensaje };
}

export async function invitarSupervisorComoSuperUsuario(campanaId: string, supervisorId: number, motivo = ""): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d{1,9}$/.test(campanaId) || !Number.isInteger(supervisorId) || supervisorId <= 0 || supervisorId > 2147483647 || typeof motivo !== "string") {
    return { ok: false, error: "Petición inválida." };
  }
  const resultado = await invitarASupervisarCampana(campanaId, supervisorId, motivo);
  if (resultado.ok) revalidatePath(`/sistema/campanas/${campanaId}`);
  return resultado;
}

/** Retirar una invitación a supervisar la campaña que no se ha respondido (2026-12-11). */
export async function cancelarInvitacionComoSuperUsuario(campanaId: string, supervisorId: number): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d{1,9}$/.test(campanaId) || !Number.isInteger(supervisorId) || supervisorId <= 0 || supervisorId > 2147483647) {
    return { ok: false, error: "Petición inválida." };
  }
  const resultado = await cancelarInvitacionDeCampana(campanaId, supervisorId);
  if (resultado.ok) revalidatePath(`/sistema/campanas/${campanaId}`);
  return resultado;
}

/**
 * Pasar a otro supervisor una campaña que ya supervisa alguien (un supervisor o el SuperUsuario), con motivo
 * (2026-12-09, a pedido del usuario). Reglas en ./asignacion.ts.
 */
export async function cambiarSupervisorComoSuperUsuario(
  campanaId: string,
  supervisorId: number,
  motivo: string,
): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d{1,9}$/.test(campanaId) || !Number.isInteger(supervisorId) || supervisorId <= 0 || typeof motivo !== "string") {
    return { ok: false, error: "Petición inválida." };
  }

  const resultado = await cambiarSupervisorDeCampana(campanaId, supervisorId, motivo);
  if (!resultado.ok) return resultado;

  revalidatePath("/sistema/campanas", "layout");
  revalidatePath("/sistema/pendientes");
  revalidatePath("/usuarios/supervisores", "layout");
  return { ok: true, mensaje: resultado.mensaje };
}

/**
 * Pausar (con motivo), reanudar o finalizar (con motivo) una campaña aceptada, la supervise
 * quien la supervise (2026-10-15). Reglas en ./estado-por-supervision.ts.
 */
/** Publicar o no los datos abiertos de una campaña terminada (2026-11-04). */
export async function decidirDatosAbiertosComoSuperUsuario(
  campanaId: string,
  decision: DecisionDeDatosAbiertos,
  motivo: string,
): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d+$/.test(campanaId) || !DECISIONES_DE_DATOS_ABIERTOS.has(decision)) {
    return { ok: false, error: "Petición inválida." };
  }

  const resultado = await decidirDatosAbiertos(campanaId, decision, motivo, { tipo: "root" });
  if (!resultado.ok) return { ok: false, error: resultado.error };

  revalidatePath("/sistema/campanas", "layout");
  return { ok: true, mensaje: resultado.mensaje };
}

export async function cambiarEstadoComoSuperUsuario(
  campanaId: string,
  cambio: CambioDeEstadoPorSupervision,
  motivo: string,
): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d+$/.test(campanaId) || !CAMBIOS_DE_ESTADO_POR_SUPERVISION.has(cambio)) {
    return { ok: false, error: "Petición inválida." };
  }

  const resultado = await cambiarEstadoPorSupervision(campanaId, cambio, motivo, { tipo: "root" });
  if (!resultado.ok) return { ok: false, error: resultado.error };

  revalidatePath("/sistema/campanas", "layout");
  return { ok: true, mensaje: resultado.mensaje };
}

export async function reanudarCampanaEnCustodiaComoSuperUsuario(campanaId: string): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d{1,9}$/.test(campanaId)) return { ok: false, error: "Petición inválida." };

  const resultado = await reanudarCampanaEnCustodia(Number(campanaId));
  if (!resultado.ok) return { ok: false, error: resultado.error };

  revalidatePath("/sistema/campanas", "layout");
  revalidatePath(`/mis-campanas/${campanaId}`);
  return { ok: true, mensaje: resultado.mensaje };
}

/** Invitar a una cuenta activa con permiso de creador para recibir una campaña en custodia. */
export async function invitarARecibirCampanaComoSuperUsuario(
  campanaId: string,
  usuarioId: number,
): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d{1,9}$/.test(campanaId) || !Number.isInteger(usuarioId) || usuarioId <= 0 || usuarioId > 2147483647) {
    return { ok: false, error: "Petición inválida." };
  }
  const resultado = await invitarARecibirCampana(Number(campanaId), usuarioId);
  if (resultado.ok) {
    revalidatePath(`/sistema/campanas/${campanaId}`);
    revalidatePath("/sistema/pendientes");
  }
  return resultado;
}

/** Transferir inmediatamente la gestión de una campaña en custodia a un usuario elegible. */
export async function asignarCampanaEnCustodiaComoSuperUsuario(
  campanaId: string,
  usuarioId: number,
): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d{1,9}$/.test(campanaId) || !Number.isInteger(usuarioId) || usuarioId <= 0 || usuarioId > 2147483647) {
    return { ok: false, error: "Petición inválida." };
  }
  const resultado = await asignarCampanaEnCustodia(Number(campanaId), usuarioId);
  if (resultado.ok) {
    revalidatePath(`/sistema/campanas/${campanaId}`);
    revalidatePath("/sistema/campanas/en-custodia");
    revalidatePath("/sistema/campanas", "layout");
    revalidatePath("/sistema/pendientes");
    revalidatePath("/mis-campanas");
  }
  return resultado;
}

/** Cancelar la invitación pendiente a recibir la campaña en custodia. */
export async function cancelarInvitacionDeCustodiaComoSuperUsuario(campanaId: string): Promise<ResultadoDeSupervision> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
  if (!/^\d{1,9}$/.test(campanaId)) return { ok: false, error: "Petición inválida." };
  const resultado = await cancelarInvitacionDeCustodia(Number(campanaId));
  if (resultado.ok) {
    revalidatePath(`/sistema/campanas/${campanaId}`);
    revalidatePath("/sistema/pendientes");
  }
  return resultado;
}

