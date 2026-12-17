// Tamaño y lugar de la compañía en la figura (2026-12-12, a pedido del Dr: «bastante más grandes»). Una sola tabla para
// los dos sitios que la dibujan, para que no se desfasen: FiguraDelAvatar (navegador, en porcentajes de la figura) y
// componerFiguraDeParticipante (servidor, la imagen del perfil de otra persona, en píxeles de 600x800).
// Las imágenes de recursos/avatar/mascotas son de 400 px, así que ampliarlas no pierde nitidez. Los animales de por sí
// pequeños (tortuga, ajolote) y los que vuelan (colibrí, dron) quedan más chicos para que no parezcan de otra escala.

/** Ancho, borde izquierdo y borde inferior de la compañía, como porcentaje de la figura. */
export type LugarDeLaCompania = { ancho: number; izquierda: number; abajo: number };

const POR_DEFECTO: LugarDeLaCompania = { ancho: 42, izquierda: 2, abajo: 6 };
const LUGARES: Record<string, LugarDeLaCompania> = {
  tortuga: { ancho: 26, izquierda: 5, abajo: 6 },
  ajolote: { ancho: 30, izquierda: 5, abajo: 6 },
  colibri: { ancho: 36, izquierda: 3, abajo: 6 },
  dron: { ancho: 36, izquierda: 3, abajo: 6 },
  // El dragón del reto semanal va volando, a la altura del hombro del avatar.
  dragon: { ancho: 44, izquierda: 2, abajo: 40 },
};

export const lugarDeLaCompania = (clave: string | null | undefined): LugarDeLaCompania => (clave && LUGARES[clave]) || POR_DEFECTO;

/**
 * Vista amplia (pantalla «Avatar»): la figura se aleja un poco y se corre a la derecha, y la compañía queda a su lado,
 * junto al pedestal, sin encimarse con el avatar pero sin quedar tan lejos que parezca un error.
 */
export const ESCALA_DE_LA_VISTA_AMPLIA = 0.9;
export const CORRIMIENTO_DE_LA_VISTA_AMPLIA = 8; // % del ancho de la figura, hacia la derecha
export function lugarEnLaVistaAmplia(clave: string | null | undefined): LugarDeLaCompania {
  const { ancho, izquierda, abajo } = lugarDeLaCompania(clave);
  // Los que van en el piso quedan junto al pedestal; el que vuela se acerca un poco al hombro de la figura.
  const vuela = abajo > 10;
  return { ancho: Math.round(ancho * 0.94), izquierda: vuela ? izquierda + 3 : izquierda, abajo: vuela ? abajo : 5 };
}

/**
 * Versión del diseño de la compañía: va en la versión de la figura de un participante (?v= y ETag) para que, al cambiar
 * tamaños o lugares, el navegador y la caché del servidor no sigan sirviendo la imagen armada con los de antes.
 */
export const DISENO_DE_LA_COMPANIA = "c3";
