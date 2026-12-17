export const CONFIRMACION_DE_BORRADO_MASIVO = "BORRAR CAMPAÑAS";

export type CampanaParaBorradoMasivo = {
  id: string;
  canDelete: boolean;
  custodiaRoot?: unknown;
};

export function resumirCampanasParaBorrado(campanas: readonly CampanaParaBorradoMasivo[]) {
  const propias = campanas.filter((campana) => campana.custodiaRoot == null);
  return {
    campanaIds: propias.map((campana) => campana.id),
    eliminables: propias.filter((campana) => campana.canDelete).length,
    protegidas: propias.filter((campana) => !campana.canDelete).length,
  };
}