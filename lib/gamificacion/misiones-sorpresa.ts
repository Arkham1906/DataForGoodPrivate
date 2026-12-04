// Misión sorpresa (2026-12-04; lienzo «4. Misiones»; decisiones del 3 dic; cambia RF-GAM-44 y 122 y la tabla 4.6 del
// SRS). Catálogo en lib/datos/misiones-sorpresa.json: una misión por objeto del avatar de origen «sorpresa».
//
// Reglas: sale como 4.ª misión semanal, sin quitar ninguna. Cada semana tiene 1 posibilidad entre 3 de salir; si pasan
// 3 semanas sin una, la siguiente sale segura. Solo salen las de objetos que la persona aún no tiene. Da solo el
// objeto: nada de EXP. La tarjeta da una pista y nunca nombra el objeto; el nombre llega al navegador solo al ganarlo
// (RF-GAM-78, RNF-GAM-14).
//
// SOLO SERVIDOR: importa el JSON con las pistas y los objetos. Nunca lo importes desde un componente "use client".
// Lo usan db-schema (sincronizar la tabla `misiones`), misiones.ts (asignar y entregar) y celebraciones.ts (revelar).

import datos from "@/lib/datos/misiones-sorpresa.json";
import { erroresDeCondicion, erroresDeNombre } from "./catalogos";
import {
  misionPosible,
  type CondicionDeMision,
  type ContextoDeSeleccion,
} from "./misiones-reglas";
import { OBJETOS_DE_SORPRESA } from "./objetos-avatar-servidor";

export type MisionSorpresa = {
  clave: string;
  /** Clave del objeto del avatar que da (objetos-sorpresa.json). */
  objeto: string;
  /** Con artículo: «los Lentes», «la Lupa». */
  quien: string;
  nombre: string;
  condicion: CondicionDeMision;
  pista: string;
  revelacion: string;
};

export const MISIONES_SORPRESA = datos.misiones as MisionSorpresa[];
export const APARICION_DE_LA_SORPRESA = datos.aparicion as {
  unaDe: number;
  semanasParaGarantizar: number;
};

/** Grupo con el que viven en la tabla `misiones`: la selección normal de cada semana lo salta. */
export const GRUPO_DE_LA_SORPRESA = "sorpresa";

const POR_CLAVE = new Map(MISIONES_SORPRESA.map((m) => [m.clave, m]));
export const misionSorpresaDe = (clave: string): MisionSorpresa | undefined =>
  POR_CLAVE.get(clave);
export const esMisionSorpresa = (clave: string): boolean =>
  POR_CLAVE.has(clave);

/** Errores del catálogo; con alguno, la tabla `misiones` se queda como estaba. */
export function erroresDeMisionesSorpresa(
  misiones: readonly MisionSorpresa[] = MISIONES_SORPRESA,
): string[] {
  const errores: string[] = [];
  const { unaDe, semanasParaGarantizar } = APARICION_DE_LA_SORPRESA;
  if (!Number.isInteger(unaDe) || unaDe < 1)
    errores.push("aparicion.unaDe debe ser un entero mayor que 0.");
  if (!Number.isInteger(semanasParaGarantizar) || semanasParaGarantizar < 1)
    errores.push(
      "aparicion.semanasParaGarantizar debe ser un entero mayor que 0.",
    );
  const claves = new Set<string>();
  const objetos = new Set<string>();
  for (const m of misiones) {
    const quien = `Misión sorpresa ${m.clave ?? "sin clave"}`;
    if (!/^[a-z0-9_]+$/.test(m.clave ?? ""))
      errores.push(`${quien}: la clave usa minúsculas, números y _.`);
    if (claves.has(m.clave)) errores.push(`${quien}: clave repetida.`);
    claves.add(m.clave);
    if (!OBJETOS_DE_SORPRESA.some((o) => o.clave === m.objeto))
      errores.push(
        `${quien}: «${m.objeto}» no es un objeto de sorpresa del avatar.`,
      );
    if (objetos.has(m.objeto))
      errores.push(
        `${quien}: el objeto «${m.objeto}» ya lo da otra misión sorpresa (una por objeto).`,
      );
    objetos.add(m.objeto);
    for (const campo of ["quien", "nombre", "pista", "revelacion"] as const) {
      if (!m[campo]?.trim()) errores.push(`${quien}: falta «${campo}».`);
    }
    errores.push(
      ...erroresDeCondicion(quien, m.condicion),
      ...erroresDeNombre(quien, m.nombre ?? "", m.condicion),
    );
    // La pista no puede decir el objeto antes de ganarlo.
    const nombreDelObjeto = OBJETOS_DE_SORPRESA.find(
      (o) => o.clave === m.objeto,
    )?.nombre;
    if (
      nombreDelObjeto &&
      new RegExp(`\\b${nombreDelObjeto}\\b`, "i").test(`${m.pista} ${m.nombre}`)
    ) {
      errores.push(
        `${quien}: la pista o el nombre dicen el objeto («${nombreDelObjeto}»).`,
      );
    }
  }
  for (const o of OBJETOS_DE_SORPRESA) {
    if (!objetos.has(o.clave))
      errores.push(
        `El objeto de sorpresa «${o.clave}» no tiene misión sorpresa.`,
      );
  }
  return errores;
}

/** FNV-1a: el mismo texto da siempre el mismo número (igual que misiones-reglas.ts). */
function hash(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * ¿Sale una misión sorpresa esta semana y cuál? Repetible: la semilla (persona y semana) decide, así un reintento no
 * cambia el resultado. `semanasSinSorpresa` son las semanas seguidas, justo antes de esta, sin ninguna; solo cuentan las
 * semanas que la persona ya tuvo, así que una cuenta nueva no sale con una segura. Solo entre las misiones de objetos
 * que no tiene (`poseidos`) y que hoy se pueden cumplir. null si no sale o no queda ninguna.
 */
export function elegirSorpresa(entrada: {
  semilla: string;
  semanasSinSorpresa: number;
  poseidos: ReadonlySet<string>;
  contexto: ContextoDeSeleccion;
  misiones?: readonly MisionSorpresa[];
}): MisionSorpresa | null {
  const {
    semilla,
    semanasSinSorpresa,
    poseidos,
    contexto,
    misiones = MISIONES_SORPRESA,
  } = entrada;
  const candidatas = misiones.filter(
    (m) => !poseidos.has(m.objeto) && misionPosible(m.condicion, contexto),
  );
  if (candidatas.length === 0) return null;
  const { unaDe, semanasParaGarantizar } = APARICION_DE_LA_SORPRESA;
  const segura = semanasSinSorpresa >= semanasParaGarantizar;
  if (!segura && hash(`${semilla}:sale`) % unaDe !== 0) return null;
  return [...candidatas].sort(
    (a, b) => hash(`${semilla}:${a.clave}`) - hash(`${semilla}:${b.clave}`),
  )[0];
}
