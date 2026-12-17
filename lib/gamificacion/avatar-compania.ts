// Tamaño y lugar de la compañía en la figura (2026-12-12, a pedido del Dr: «bastante más grandes»). Una sola tabla para
// los dos sitios que la dibujan, para que no se desfasen: FiguraDelAvatar (navegador, en porcentajes de la figura) y
// componerFiguraDeParticipante (servidor, la imagen del perfil de otra persona, en píxeles de 600x800).
// Las imágenes de recursos/avatar/mascotas son de 400 px, así que ampliarlas no pierde nitidez. Los animales de por sí
// pequeños (tortuga, ajolote) y los que vuelan (colibrí, dron) quedan más chicos para que no parezcan de otra escala.

/** Ancho, borde izquierdo y borde inferior de la compañía, como porcentaje de la figura. */
export type LugarDeLaCompania = { ancho: number; izquierda: number; abajo: number };

// La compañía se para en el borde izquierdo del pedestal del avatar (pedestal ancho), separada de la figura. Los que
// vuelan (colibrí, dron, dragón) van en el aire, a la altura del hombro.
const POR_DEFECTO: LugarDeLaCompania = { ancho: 40, izquierda: 6, abajo: 0 };
const LUGARES: Record<string, LugarDeLaCompania> = {
  tortuga: { ancho: 26, izquierda: 14, abajo: 4 },
  ajolote: { ancho: 28, izquierda: 14, abajo: 3 },
  colibri: { ancho: 36, izquierda: 4, abajo: 38 },
  dron: { ancho: 36, izquierda: 4, abajo: 38 },
  dragon: { ancho: 44, izquierda: 5, abajo: 40 },
};

export const lugarDeLaCompania = (clave: string | null | undefined): LugarDeLaCompania => (clave && LUGARES[clave]) || POR_DEFECTO;

/**
 * Vista amplia (pantalla «Avatar»): la figura se aleja un poco y se corre a la derecha, y la compañía queda a su lado,
 * sobre el borde izquierdo del pedestal, sin encimarse con el avatar pero sin quedar tan lejos que parezca un error.
 */
export const ESCALA_DE_LA_VISTA_AMPLIA = 0.9;
export const CORRIMIENTO_DE_LA_VISTA_AMPLIA = 8; // % del ancho de la figura, hacia la derecha
/** La tabla ya está medida para la vista amplia: la compañía queda en el borde izquierdo del pedestal. */
export const lugarEnLaVistaAmplia = lugarDeLaCompania;

/**
 * Versión del diseño de la compañía: va en la versión de la figura de un participante (?v= y ETag) para que, al cambiar
 * tamaños o lugares, el navegador y la caché del servidor no sigan sirviendo la imagen armada con los de antes.
 */
export const DISENO_DE_LA_COMPANIA = "c4";
