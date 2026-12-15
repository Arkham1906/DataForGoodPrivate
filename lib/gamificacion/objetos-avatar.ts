// Objetos del avatar (2026-11-29): catálogo en lib/datos/objetos-avatar.json, que db-schema copia a la tabla
// `objetos` en cada arranque (sincronizarObjetosDelAvatar). Sin dependencias de servidor: sirve en cliente y servidor.
// Desde el 2026-12-03 aquí solo están los de rango (visibles a propósito en la pantalla del avatar). Los de sorpresa y
// el catálogo completo están en objetos-avatar-servidor.ts, que el cliente no debe importar (RNF-GAM-14).
// Decisiones: claude/decisiones-avatar-unico-2026-11-28.md (reparto por rango, 5 ranuras, mascotas).

import catalogo from "@/lib/datos/objetos-avatar.json";
import catalogoDeRol from "@/lib/datos/objetos-rol.json";

export const RANURAS_DE_OBJETO = ["cabeza", "cuello", "espalda", "mano", "compania"] as const;
export type RanuraDeObjeto = (typeof RANURAS_DE_OBJETO)[number];
export const ORIGENES_DE_OBJETO = ["rango", "sorpresa", "rol"] as const;
export type OrigenDeObjeto = (typeof ORIGENES_DE_OBJETO)[number];
/**
 * Roles que dan objetos al avatar (2026-12-11). Son los de la plataforma que se ganan haciendo algo, no por rango.
 * «semanal» (2026-12-15): el reto semanal completo; vale solo la semana en que se completa (avatar-roles.ts).
 */
export const ROLES_DEL_AVATAR = ["creador", "revisor", "supervisor", "semanal"] as const;
export type RolDelAvatar = (typeof ROLES_DEL_AVATAR)[number];
export const POSES_DE_MANO = ["colgado", "mano"] as const;
export type PoseDeMano = (typeof POSES_DE_MANO)[number];

export type ObjetoDelAvatar = {
  clave: string;
  nombre: string;
  ranura: RanuraDeObjeto;
  origen: OrigenDeObjeto;
  /** Solo los de origen «rango»: el rango que lo entrega. */
  rango?: number;
  /** Solo los de origen «rol»: el rol que hay que tener para llevarlo. */
  rol?: RolDelAvatar;
};

/** Objetos de origen «rango». El catálogo completo, con los de sorpresa, solo existe en el servidor. */
export const OBJETOS_DE_RANGO = catalogo.objetos as ObjetoDelAvatar[];

/** Objetos de origen «rol» (lib/datos/objetos-rol.json). Sus nombres sí viajan al navegador: se muestran bloqueados. */
export const OBJETOS_DE_ROL = catalogoDeRol.objetos as ObjetoDelAvatar[];

/** Errores del catálogo; con alguno, la tabla se queda como estaba. */
export function erroresDeObjetosDelAvatar(objetos: readonly ObjetoDelAvatar[], rangos = 20): string[] {
  const errores: string[] = [];
  const claves = new Set<string>();
  const rangosUsados = new Set<number>();
  for (const o of objetos) {
    const donde = `objeto «${o.clave}»`;
    if (!/^[a-z0-9]{2,30}$/.test(o.clave ?? "")) errores.push(`${donde}: la clave debe ser de 2 a 30 letras minúsculas o números.`);
    if (claves.has(o.clave)) errores.push(`${donde}: clave repetida.`);
    claves.add(o.clave);
    if (!o.nombre?.trim() || o.nombre.length > 120) errores.push(`${donde}: falta el nombre o pasa de 120 caracteres.`);
    if (!RANURAS_DE_OBJETO.includes(o.ranura)) errores.push(`${donde}: ranura desconocida (${o.ranura}).`);
    if (!ORIGENES_DE_OBJETO.includes(o.origen)) errores.push(`${donde}: origen desconocido (${o.origen}).`);
    if (o.origen === "rango") {
      if (!Number.isInteger(o.rango) || o.rango! < 2 || o.rango! > rangos) {
        errores.push(`${donde}: los objetos de rango llevan un rango de 2 a ${rangos}.`);
      } else if (rangosUsados.has(o.rango!)) {
        errores.push(`${donde}: el rango ${o.rango} ya entrega otro objeto (uno por rango).`);
      } else {
        rangosUsados.add(o.rango!);
      }
    } else if (o.rango !== undefined) {
      errores.push(`${donde}: solo los objetos de origen «rango» llevan rango.`);
    }
    if (o.origen === "rol") {
      if (!ROLES_DEL_AVATAR.includes(o.rol as RolDelAvatar)) errores.push(`${donde}: los objetos de rol llevan un rol (${ROLES_DEL_AVATAR.join(", ")}).`);
    } else if (o.rol !== undefined) {
      errores.push(`${donde}: solo los objetos de origen «rol» llevan rol.`);
    }
  }
  return errores;
}

/** Objeto del avatar que entrega un rango (origen «rango»), o undefined si ese rango no entrega ninguno. */
export const objetoDeRango = (numero: number): ObjetoDelAvatar | undefined =>
  OBJETOS_DE_RANGO.find((o) => o.origen === "rango" && o.rango === numero);

/** Objetos que da un rol, en el orden del catálogo. */
export const objetosDelRol = (rol: RolDelAvatar): ObjetoDelAvatar[] => OBJETOS_DE_ROL.filter((o) => o.rol === rol);
