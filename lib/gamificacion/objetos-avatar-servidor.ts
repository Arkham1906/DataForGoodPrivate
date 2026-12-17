// Catálogo completo de objetos del avatar, solo para el servidor (2026-12-03, punto 7 de la revisión del 3 dic, opción A).
// Junta los de rango (lib/datos/objetos-avatar.json, que el cliente sí puede importar) con los de sorpresa
// (lib/datos/objetos-sorpresa.json), cuyos nombres no deben llegar al navegador hasta que la persona los gana
// (RF-GAM-78, RNF-GAM-14). Nunca importes este archivo desde un componente "use client": el JSON se empaquetaría.
// Lo usan db-schema (sincronizar la tabla `objetos`), avatar-iconos y la pantalla del avatar.

import sorpresas from "@/lib/datos/objetos-sorpresa.json";
import { OBJETOS_DE_RANGO, OBJETOS_DE_ROL, RANURAS_DE_OBJETO, type ObjetoDelAvatar, type RanuraDeObjeto } from "./objetos-avatar";

export const OBJETOS_DE_SORPRESA = sorpresas.objetos as ObjetoDelAvatar[];
export const OBJETOS_DEL_AVATAR: ObjetoDelAvatar[] = [...OBJETOS_DE_RANGO, ...OBJETOS_DE_ROL, ...OBJETOS_DE_SORPRESA];

const POR_CLAVE = new Map(OBJETOS_DEL_AVATAR.map((o) => [o.clave, o]));
export const objetoDelAvatar = (clave: string): ObjetoDelAvatar | undefined => POR_CLAVE.get(clave);

/** Cuántos objetos de sorpresa de cada ranura aún no tiene la persona: solo el número viaja al navegador. */
export function sorpresasPorDescubrir(poseidos: ReadonlySet<string>): Record<RanuraDeObjeto, number> {
  const cuenta = Object.fromEntries(RANURAS_DE_OBJETO.map((r) => [r, 0])) as Record<RanuraDeObjeto, number>;
  for (const o of OBJETOS_DE_SORPRESA) if (!poseidos.has(o.clave)) cuenta[o.ranura] += 1;
  return cuenta;
}

/** Cada archivo lleva solo su origen: un objeto de sorpresa en objetos-avatar.json llegaría al navegador. */
/**
 * Lo que cuenta el inventario (2026-12-17, compartido por Avatar y Resumen): los objetos que se ven (de rango, de rol y
 * las sorpresas que ya tiene), cuántos tiene y el total con las sorpresas por descubrir sin decir cuáles (RNF-GAM-14).
 */
export function inventarioDelAvatar(poseidos: ReadonlySet<string>) {
  const sorpresasPoseidas = [...poseidos].map(objetoDelAvatar).filter((o) => o?.origen === "sorpresa").map((o) => o!);
  const objetosVisibles = [...OBJETOS_DE_RANGO, ...OBJETOS_DE_ROL, ...sorpresasPoseidas];
  const porDescubrir = sorpresasPorDescubrir(poseidos);
  const tiene = objetosVisibles.filter((o) => poseidos.has(o.clave)).length;
  const total = objetosVisibles.length + Object.values(porDescubrir).reduce((suma, cuantos) => suma + cuantos, 0);
  return { objetosVisibles, porDescubrir, tiene, total };
}

export function erroresDeLosArchivosDeObjetos(): string[] {
  return [
    ...OBJETOS_DE_RANGO.filter((o) => o.origen !== "rango").map((o) => `objeto «${o.clave}»: objetos-avatar.json solo lleva objetos de origen «rango».`),
    ...OBJETOS_DE_ROL.filter((o) => o.origen !== "rol").map((o) => `objeto «${o.clave}»: objetos-rol.json solo lleva objetos de origen «rol».`),
    ...OBJETOS_DE_SORPRESA.filter((o) => o.origen !== "sorpresa").map((o) => `objeto «${o.clave}»: objetos-sorpresa.json solo lleva objetos de origen «sorpresa».`),
  ];
}
