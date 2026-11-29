// Alcance temático de un supervisor (2026-11-28, a pedido del usuario): qué campañas en revisión ve y dictamina.
// Decisiones del usuario:
//   1. Si su especialidad (usuarios.specialty) tiene un grupo de temáticas (tabla especialidad_tematicas, que arma
//      el SuperUsuario en Usuarios › Especialidades), esas. Si no tiene especialidad o la suya aún no tiene
//      temáticas, sus temas de interés (usuarios.intereses). Si tampoco tiene intereses, ninguna: ve un aviso para
//      completar su perfil y no dictamina.
//   2. Una campaña cuya temática no cubre ningún supervisor activo la ven todos los supervisores que sí tienen
//      alcance, para que no se quede sin revisar. El SuperUsuario (/supervisar) ve todas, siempre.
//   3. La campaña que ya tomó sigue siendo suya aunque cambie su alcance.
// Una regla, un lugar: la usan lib/campanas/visibilidad.ts (lista y ficha), lib/supervision/decision.ts (tomar y
// dictaminar), los avisos campana_por_revisar, el tablero de /supervision, sus pendientes y GET /api/supervision/alcance.
// Las temáticas se comparan por su clave (claveDeTematica: sin acentos, mayúsculas ni signos); en SQL, con
// sqlClaveDeTematicaDeCampana.

import { pool } from "@/lib/db";
import { claveDeCatalogo } from "@/lib/perfil-opciones";
import { claveDeTematica } from "@/lib/tematicas/analizar";
import { condicionDeRol } from "@/lib/usuarios/tabla-roles";
import { SQL_SANCION_BLOQUEANTE } from "@/lib/sanciones";

export type FuenteDeAlcance = "especialidad" | "intereses" | "ninguna";

export type AlcanceDeSupervision = {
  fuente: FuenteDeAlcance;
  /** La especialidad del perfil, aunque no tenga temáticas (para el aviso). */
  especialidad: string | null;
  /** Nombres del catálogo, de la A a la Z. */
  tematicas: string[];
};

/** Lo que necesita una consulta: sus claves y las que cubre algún supervisor activo. */
export type ClavesVisibles = { sinAlcance: boolean; propias: string[]; cubiertas: string[] };

/** Supervisor que puede recibir avisos y dictaminar (la misma regla que los avisos a supervisores). */
export function sqlSupervisorActivo(u = "u"): string {
  return `${condicionDeRol(u, "'supervisor'")}
      AND ${u}.email_verificado
      AND ${u}.eliminada_en IS NULL AND ${u}.baja_solicitada_en IS NULL
      AND NOT ${SQL_SANCION_BLOQUEANTE.replaceAll("u.id", `${u}.id`)}`;
}

/**
 * La clave de la temática de una campaña en SQL, igual que claveDeTematica(): minúsculas, sin acentos y lo que
 * no es letra como un espacio. `alias` es la tabla campanas.
 */
export function sqlClaveDeTematicaDeCampana(alias: string): string {
  const crudo = `COALESCE(NULLIF(${alias}.tematica, ''), ${alias}.tag, '')`;
  return `btrim(regexp_replace(translate(lower(${crudo}), 'áàâäãéèêëíìîïóòôöõúùûüñçÁÀÂÄÃÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÑÇ', 'aaaaaeeeeiiiiooooouuuuncaaaaaeeeeiiiiooooouuuunc'), '[^a-z]+', ' ', 'g'))`;
}

/**
 * Condición SQL: la campaña `alias` entra en el alcance. `propias` y `cubiertas` son los números de parámetro
 * de dos arreglos de texto (ClavesVisibles). Sin alcance, FALSE.
 */
export function sqlEnAlcance(alias: string, propias: string, cubiertas: string, sinAlcance: boolean): string {
  // Se nombran los dos parámetros aunque no cuenten: Postgres no acepta parámetros sin tipo que nadie usa.
  if (sinAlcance) return `(FALSE AND ${propias}::text[] IS NULL AND ${cubiertas}::text[] IS NULL)`;
  const clave = sqlClaveDeTematicaDeCampana(alias);
  return `(${clave} = ANY(${propias}::text[]) OR NOT (${clave} = ANY(${cubiertas}::text[])))`;
}

/** Lo mismo en JavaScript, para filtrar filas ya leídas. */
export function campanaEnAlcance(tematica: string, visibles: ClavesVisibles): boolean {
  if (visibles.sinAlcance) return false;
  const clave = claveDeTematica(tematica);
  return visibles.propias.includes(clave) || !visibles.cubiertas.includes(clave);
}

type Datos = {
  /** Clave de especialidad → nombres de sus temáticas. */
  porEspecialidad: Map<string, string[]>;
  /** Clave de temática → nombre del catálogo (aprobadas). */
  catalogo: Map<string, string>;
};

async function leerDatos(): Promise<Datos> {
  const [grupos, temas] = await Promise.all([
    pool.query<{ clave: string; nombre: string }>(
      `SELECT e.clave, t.nombre
         FROM especialidad_tematicas et
         JOIN especialidades e ON e.id = et.especialidad_id
         JOIN tematicas t ON t.id = et.tematica_id
        WHERE t.aprobada`,
    ),
    pool.query<{ nombre: string }>(`SELECT nombre FROM tematicas WHERE aprobada`),
  ]);
  const porEspecialidad = new Map<string, string[]>();
  for (const g of grupos.rows) porEspecialidad.set(g.clave, [...(porEspecialidad.get(g.clave) ?? []), g.nombre]);
  return { porEspecialidad, catalogo: new Map(temas.rows.map((t) => [claveDeTematica(t.nombre), t.nombre])) };
}

function alcanceDe(perfil: { specialty: string | null; intereses: unknown }, datos: Datos): AlcanceDeSupervision {
  const especialidad = perfil.specialty?.trim() || null;
  const ordenar = (lista: string[]) => [...new Set(lista)].sort((a, b) => a.localeCompare(b, "es"));
  const deEspecialidad = especialidad ? datos.porEspecialidad.get(claveDeCatalogo(especialidad)) ?? [] : [];
  if (deEspecialidad.length > 0) return { fuente: "especialidad", especialidad, tematicas: ordenar(deEspecialidad) };
  const intereses = (Array.isArray(perfil.intereses) ? perfil.intereses : [])
    .map((i) => datos.catalogo.get(claveDeTematica(String(i))))
    .filter((n): n is string => Boolean(n));
  if (intereses.length > 0) return { fuente: "intereses", especialidad, tematicas: ordenar(intereses) };
  return { fuente: "ninguna", especialidad, tematicas: [] };
}

/** El alcance de un supervisor (o de cualquier cuenta: no comprueba el rol). */
export async function alcanceDelSupervisor(usuarioId: number): Promise<AlcanceDeSupervision> {
  const [datos, perfil] = await Promise.all([
    leerDatos(),
    pool.query<{ specialty: string | null; intereses: unknown }>(`SELECT specialty, intereses FROM usuarios WHERE id = $1`, [usuarioId]),
  ]);
  return alcanceDe(perfil.rows[0] ?? { specialty: null, intereses: [] }, datos);
}

/** El alcance de cada supervisor activo, por id. */
export async function alcancesDeSupervisores(): Promise<Map<number, AlcanceDeSupervision>> {
  const [datos, supervisores] = await Promise.all([
    leerDatos(),
    pool.query<{ id: number; specialty: string | null; intereses: unknown }>(
      `SELECT u.id, u.specialty, u.intereses FROM usuarios u WHERE ${sqlSupervisorActivo("u")}`,
    ),
  ]);
  return new Map(supervisores.rows.map((s) => [Number(s.id), alcanceDe(s, datos)]));
}

function clavesDe(alcance: AlcanceDeSupervision): string[] {
  return alcance.tematicas.map(claveDeTematica);
}

/** Claves de las temáticas que cubre al menos un supervisor activo. */
function cubiertasPor(alcances: Map<number, AlcanceDeSupervision>): string[] {
  return [...new Set([...alcances.values()].flatMap(clavesDe))];
}

/** Lo que ve un supervisor: sus temáticas y las que nadie cubre (si él tiene alcance). */
export async function clavesVisiblesPara(usuarioId: number): Promise<ClavesVisibles> {
  const [propio, todos] = await Promise.all([alcanceDelSupervisor(usuarioId), alcancesDeSupervisores()]);
  return { sinAlcance: propio.fuente === "ninguna", propias: clavesDe(propio), cubiertas: cubiertasPor(todos) };
}

/** Los supervisores activos que tienen en su alcance una campaña de esa temática (para los avisos). */
export async function supervisoresParaLaTematica(tematica: string): Promise<number[]> {
  const todos = await alcancesDeSupervisores();
  const cubiertas = cubiertasPor(todos);
  return [...todos.entries()]
    .filter(([, a]) => campanaEnAlcance(tematica, { sinAlcance: a.fuente === "ninguna", propias: clavesDe(a), cubiertas }))
    .map(([id]) => id);
}

/**
 * Si un supervisor puede tomar o dictaminar una campaña libre: null si sí, o el motivo. El SuperUsuario no pasa
 * por aquí. La campaña que ya es suya no se comprueba (sigue siendo suya).
 */
export async function errorDeAlcance(usuarioId: number, tematica: string): Promise<string | null> {
  const visibles = await clavesVisiblesPara(usuarioId);
  if (campanaEnAlcance(tematica, visibles)) return null;
  if (visibles.sinAlcance) {
    return "Para supervisar campañas agrega tu especialidad o tus temas de interés en Mi cuenta";
  }
  return `Esta campaña es de «${tematica || "sin temática"}», fuera de las temáticas que supervisas`;
}
