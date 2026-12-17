// Reglas puras para entregar una campaña a la custodia del SuperUsuario.

export const MAXIMO_MOTIVO_DE_CUSTODIA = 500;

export function campanasGestionablesPorCreador<T extends { custodiaRoot?: object | null }>(campanas: readonly T[]): T[] {
  return campanas.filter((campana) => campana.custodiaRoot == null);
}

export function validarEntregaACustodia(estado: string, motivo: unknown): string | null {
  if (estado !== "activa" && estado !== "pausada") {
    return "Solo puedes abandonar una campaña activa o pausada.";
  }
  if (typeof motivo !== "string" || !motivo.trim()) {
    return "Escribe el motivo del abandono.";
  }
  if (motivo.trim().length > MAXIMO_MOTIVO_DE_CUSTODIA) {
    return `El motivo no puede superar los ${MAXIMO_MOTIVO_DE_CUSTODIA} caracteres.`;
  }
  return null;
}

export function validarReanudacionEnCustodia(estado: string, custodiaRootEn: unknown): string | null {
  if (custodiaRootEn == null) {
    return "La campaña no está en custodia del SuperUsuario.";
  }
  if (estado !== "pausada") {
    return "Solo se puede reanudar una campaña en custodia que esté pausada.";
  }
  return null;
}

export type DestinatarioDeCampana = {
  id: number;
  tienePermisoDeCreador: boolean;
  cuentaActiva: boolean;
  bloqueada: boolean;
};

/** Reglas de elegibilidad compartidas por invitar, asignar directamente y aceptar una invitación. */
export function errorDeDestinatarioDeCustodia(
  destinatario: DestinatarioDeCampana | null,
  responsableActualId: number,
  creadorOriginalId: number | null,
): string | null {
  if (!destinatario) return "El usuario no existe o ya no está disponible.";
  if (destinatario.id === responsableActualId || destinatario.id === creadorOriginalId) {
    return "Elige a otro usuario distinto del responsable actual y del creador original.";
  }
  if (!destinatario.cuentaActiva || destinatario.bloqueada) {
    return "El usuario debe tener una cuenta activa y sin sanciones que bloqueen el acceso.";
  }
  if (!destinatario.tienePermisoDeCreador) {
    return "El usuario necesita el permiso de creador de campaña.";
  }
  return null;
}

export function errorDeCampanaEnCustodia(custodiaRootEn: unknown): string | null {
  if (custodiaRootEn == null) return "La campaña ya no está en custodia del SuperUsuario.";
  return null;
}

export function estadoTrasAsignarCampanaEnCustodia(estado: string): string {
  return estado === "finalizada" ? "finalizada" : "pausada";
}
