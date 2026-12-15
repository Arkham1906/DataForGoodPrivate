// Color de túnica del avatar. Cada rol da sus tres colores (creador, revisor y supervisor); sin rol, la túnica tiene el
// color de su etapa. La figura trae la túnica como una máscara aparte (capa «tunica/{cuerpo}/e{n}») y el servidor tiñe la
// etapa con el color elegido (avatar-tinte.ts). Sin dependencias de servidor: sirve en cliente y servidor.

import type { RolDelAvatar } from "./objetos-avatar";

export const COLORES_DE_TUNICA = {
  naranja: { hex: "#e0903a", rol: "creador" },
  rojo: { hex: "#c3493c", rol: "creador" },
  rosa: { hex: "#d97ba0", rol: "creador" },
  verde: { hex: "#4aa37e", rol: "revisor" },
  turquesa: { hex: "#2f9aa6", rol: "revisor" },
  gris: { hex: "#8a8f99", rol: "revisor" },
  azul: { hex: "#2e5aac", rol: "supervisor" },
  morado: { hex: "#7a5bb5", rol: "supervisor" },
  mostaza: { hex: "#c99a2e", rol: "supervisor" },
} as const satisfies Record<string, { hex: string; rol: RolDelAvatar }>;

export type ColorDeTunica = keyof typeof COLORES_DE_TUNICA;
export const LISTA_DE_COLORES_DE_TUNICA = Object.keys(COLORES_DE_TUNICA) as ColorDeTunica[];

export const esColorDeTunica = (valor: unknown): valor is ColorDeTunica =>
  typeof valor === "string" && Object.prototype.hasOwnProperty.call(COLORES_DE_TUNICA, valor);

/** El rol que da ese color. */
export const rolDelColorDeTunica = (color: ColorDeTunica): RolDelAvatar => COLORES_DE_TUNICA[color].rol;

/** Los colores que da un rol, en el orden de la paleta. */
export const coloresDeTunicaDelRol = (rol: RolDelAvatar): ColorDeTunica[] => LISTA_DE_COLORES_DE_TUNICA.filter((c) => COLORES_DE_TUNICA[c].rol === rol);

/**
 * El color que se dibuja: el elegido si la persona tiene hoy el rol que lo da; si no (o sin color), null y la túnica
 * queda con el color de su etapa. El color elegido se conserva guardado aunque el rol se pierda.
 */
export function colorDeTunicaEfectivo(elegido: unknown, roles: ReadonlySet<RolDelAvatar>): ColorDeTunica | null {
  return esColorDeTunica(elegido) && roles.has(rolDelColorDeTunica(elegido)) ? elegido : null;
}
