// Tickets de supervisión (2026-11-24): las sanciones directas importantes y las decisiones de datos abiertos van al
// SuperUsuario. Desde 2026-12-17, sanciones al resolver reportes o desde una campaña asignada (participante o creador)
// se aplican directamente; sancionar al rechazar campañas conserva su flujo de ticket.
// Sin imports de servidor: lo usan las pantallas. La lógica está en lib/tickets/crear.ts y lib/tickets/resolver.ts.

import type { TipoDeSancion } from "@/lib/usuarios/directorio";
import { consecuenciaDelAviso, describirConsecuencia } from "@/lib/usuarios/escala-de-avisos";

export type TipoDeTicket = "sancion" | "datos_abiertos";
export type EstadoDeTicket = "pendiente" | "aprobado" | "rechazado";

/** Lo que guarda un ticket de sanción en `tickets.datos`. */
export type PedidoDeSancion = {
  tipo: TipoDeSancion;
  /** Solo SUSPENSION_TEMPORAL. */
  dias?: number;
  /** El motivo que leerá la persona. */
  detalle: string;
  /** Avisos vigentes de la cuenta cuando se pidió: describen el ticket ya resuelto ("Aviso 2: ..."). */
  avisosAlPedir?: number;
  /** Clave de los reportes que se confirman ("campana-116" o "aporte-55"), si vino de la bandeja de reportes. */
  reportes?: string;
  /** Si se pidió al rechazar una campaña: lo necesario para dejar el reporte resuelto al aprobar. */
  rechazo?: { campanaId: number; lista: string | null; explicacion: string | null; motivo: string };
};

/** Lo que guarda un ticket de datos abiertos en `tickets.datos`. */
export type PedidoDeDatos = { decision: "publicar_datos" | "no_publicar_datos"; motivo: string | null };

/** Largo mínimo de la respuesta al rechazar un ticket: es lo que lee el supervisor. */
export const RESPUESTA_MINIMA_DE_TICKET = 10;
export const RESPUESTA_MAXIMA_DE_TICKET = 1000;

export const NOMBRE_DE_ESTADO_DE_TICKET: Record<EstadoDeTicket, string> = {
  pendiente: "Esperando al SuperUsuario",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
};

/**
 * ¿Esta sanción, pedida por un supervisor, va como ticket? Resolver reportes recibidos o sancionar directamente desde
 * una campaña asignada se aplica sin ticket; `avisosPrevios` cuenta avisos vigentes.
 */
export function sancionVaComoTicket(
  tipo: TipoDeSancion,
  avisosPrevios: number,
  resuelveReportes = false,
  desdeCampanaSupervisada = false,
): boolean {
  if (resuelveReportes || desdeCampanaSupervisada) return false;
  if (tipo === "SUSPENSION_TEMPORAL" || tipo === "BANEO_DE_CAMPANA") return true;
  return consecuenciaDelAviso(avisosPrevios + 1).tipo !== "mensaje";
}

/** "Suspensión de 7 días", "Baneo de la cuenta", "Aviso 2 de 4: suspensión de 2 días". */
export function describirSancionPedida(p: { tipo: TipoDeSancion; dias?: number }, avisosPrevios: number): string {
  if (p.tipo === "SUSPENSION_TEMPORAL") return `Suspensión de ${p.dias} días`;
  if (p.tipo === "BANEO_DE_CAMPANA") return "Baneo de la cuenta (y su correo a la lista negra)";
  const numero = avisosPrevios + 1;
  return `Aviso ${numero}: ${describirConsecuencia(consecuenciaDelAviso(numero))}`;
}

export function describirPedidoDeDatos(p: PedidoDeDatos): string {
  return p.decision === "publicar_datos" ? "Publicar sus datos en Datos abiertos" : "No publicar sus datos";
}

export function errorDeRespuestaDeTicket(respuesta: string): string | null {
  const texto = respuesta.trim();
  if (texto.length < RESPUESTA_MINIMA_DE_TICKET) {
    return `Explica al supervisor por qué no se aprueba (al menos ${RESPUESTA_MINIMA_DE_TICKET} caracteres).`;
  }
  if (texto.length > RESPUESTA_MAXIMA_DE_TICKET) return `La respuesta admite hasta ${RESPUESTA_MAXIMA_DE_TICKET} caracteres.`;
  return null;
}
