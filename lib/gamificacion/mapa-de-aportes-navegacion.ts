// Jerarquía de selección del mapa: punto → campaña → subtemática → temática → vista general.
// Comparte el mismo regreso para los nodos del grafo, los selectores móviles y Escape.
import type { GeometriaDelMapa } from "./mapa-de-aportes-geometria";
import type { CampanaEnElMapa } from "./mapa-de-aportes-tipos";

export type SeleccionDelMapa = { tematica: string | null; sub: string | null; campana: number | null; aporte: number | null };
export const SELECCION_VACIA: SeleccionDelMapa = { tematica: null, sub: null, campana: null, aporte: null };

export function seleccionarCampana(campana: Pick<CampanaEnElMapa, "id" | "tematica">, geo: Pick<GeometriaDelMapa, "campanas">): SeleccionDelMapa {
  return {
    tematica: campana.tematica,
    sub: geo.campanas.find((nodo) => nodo.id === campana.id)?.subtematica ?? null,
    campana: campana.id,
    aporte: null,
  };
}

export function seleccionAnterior(sel: SeleccionDelMapa, geo: Pick<GeometriaDelMapa, "campanas">): SeleccionDelMapa {
  if (sel.aporte !== null) return { ...sel, aporte: null };
  if (sel.campana !== null) {
    const nodo = geo.campanas.find((campana) => campana.id === sel.campana);
    return { tematica: sel.tematica ?? nodo?.tematica ?? null, sub: sel.sub ?? nodo?.subtematica ?? null, campana: null, aporte: null };
  }
  if (sel.sub !== null) return { ...SELECCION_VACIA, tematica: sel.tematica };
  return { ...SELECCION_VACIA };
}
