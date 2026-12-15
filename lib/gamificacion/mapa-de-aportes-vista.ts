// Encuadre y zoom del grafo dentro de un visor de tamaño limitado, independientes de la selección de nodos.
export type VistaDelMapa = { x: number; y: number; escala: number };
export const ZOOM_MINIMO = 0.25;
export const ZOOM_MAXIMO = 2;

export function encuadrarMapa(ancho: number, alto: number, anchoDelMapa: number, altoDelMapa: number): VistaDelMapa {
  const escala = Math.min(1, Math.max(1, ancho - 48) / anchoDelMapa, Math.max(1, alto - 48) / altoDelMapa);
  return { x: (ancho - anchoDelMapa * escala) / 2, y: (alto - altoDelMapa * escala) / 2, escala };
}

export function ampliarMapa(vista: VistaDelMapa, escalaPedida: number, centro: { x: number; y: number }): VistaDelMapa {
  const escala = Math.max(ZOOM_MINIMO, Math.min(ZOOM_MAXIMO, escalaPedida));
  const factor = escala / vista.escala;
  return { x: centro.x - (centro.x - vista.x) * factor, y: centro.y - (centro.y - vista.y) * factor, escala };
}
