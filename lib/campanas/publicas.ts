import { pool } from "@/lib/db";
import { columnaDeTipos, condicionDeTipos } from "@/lib/campanas/tipos-de-campana";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { activateScheduledCampaigns, calculateCampaignDaysRemaining, finalizeExpiredCampaigns, normalizeCampaignDate } from "@/lib/campaign-date";
import { etiquetasDeCampanas } from "@/lib/etiquetas/catalogo";
import { tematicasVisibles } from "@/lib/tematicas/catalogo";
import { slugDeTematica } from "@/lib/tematicas/ruta";
import { camposDelBanner } from "@/lib/campanas/banner-predeterminado";
import { busquedaDeLaUrl } from "@/lib/filtros-en-la-url";

/**
 * Campañas de la vitrina pública /explorar: solo las activas. Del 2026-10-24 al 2026-11-03 también salían
 * las pausadas; se quitaron a pedido del usuario, igual que en /campanas. Solo expone lo que ya se ve en la
 * landing y en /datos: nada de quién aporta ni de la revisión.
 */
export type CampanaPublica = {
  id: string;
  name: string;
  description: string;
  hasBanner: boolean;
  bannerVersion?: string;
  bannerScale: number;
  bannerPositionX: number;
  bannerPositionY: number;
  tematica: string;
  /** Subtemáticas aprobadas (2026-10-27). */
  etiquetas: string[];
  organizer: string;
  /** Nombre de quien la creó: se muestra si no puso organización (quienOrganiza). */
  creatorName: string;
  locationCity: string;
  locationState: string;
  /** Para todo el país (lib/campanas/ubicacion.ts). */
  todoElPais: boolean;
  dataTypes: string[];
  /** Los que cuentan para la meta (lib/campanas/meta.ts). */
  approvedContributions: number;
  goalContributions: number;
  participants: number;
  daysRemaining: number | null;
  startDate: string | null;
  endDate: string | null;
  status: "activa";
};

export type OrdenDeCampanas =
  | "recientes"
  | "antiguas"
  | "cierre"
  | "cierre_tardio"
  | "mayor_avance"
  | "menor_avance"
  | "menos_aportes"
  | "mas_aportes";

/** Estados que salen en /explorar. */
const ESTADOS_VISIBLES = "status = 'activa'";

function condicionDeUbicacion(alias: string, parametro: string): string {
  return `(${alias}.location_state = ${parametro} OR ${alias}.todo_el_pais)`;
}

const ORDER_SQL: Record<OrdenDeCampanas, string> = {
  recientes: "created_at DESC",
  antiguas: "campanas.created_at ASC NULLS LAST, campanas.id ASC",
  cierre: "end_date ASC NULLS LAST",
  cierre_tardio: "end_date DESC NULLS LAST",
  mayor_avance: "CASE WHEN goal_contributions > 0 THEN est.approved_contributions::float / goal_contributions ELSE 0 END DESC, created_at DESC",
  menor_avance: "CASE WHEN goal_contributions > 0 THEN est.approved_contributions::float / goal_contributions ELSE 0 END ASC, created_at DESC",
  menos_aportes: "est.approved_contributions ASC, est.current_contributions ASC, created_at DESC",
  mas_aportes: "est.approved_contributions DESC, est.current_contributions DESC, created_at DESC",
};

export type FiltrosDeCampanas = {
  q?: string;
  /** Búsqueda pública por nombre de campaña, creador, estado o municipio. */
  busqueda?: string;
  tematica?: string;
  /** Subtemática (nombre); solo tiene sentido junto con `tematica`. */
  etiqueta?: string;
  locationState?: string;
  /** Tipos de dato: salen las campañas que piden al menos uno de los elegidos. */
  tipos?: string[];
  orden?: OrdenDeCampanas;
  /** Cuántas como máximo (2026-11-12: las más recientes de la landing); sin él, todas. */
  limite?: number;
};

export function mapCampana(row: Record<string, unknown>): CampanaPublica {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    description: String(row.description ?? ""),
    // Siempre con imagen: la suya o la de su temática (2026-11-21).
    ...camposDelBanner(row),
    tematica: String(row.tematica ?? ""),
    etiquetas: [],
    organizer: String(row.organizer ?? ""),
    creatorName: String(row.creator_name ?? ""),
    locationCity: String(row.location_city ?? ""),
    locationState: String(row.location_state ?? ""),
    todoElPais: row.todo_el_pais === true,
    dataTypes: Array.isArray(row.data_types) ? row.data_types.map(String) : [],
    approvedContributions: Number(row.approved_contributions ?? 0),
    goalContributions: Number(row.goal_contributions ?? 0),
    participants: Number(row.participants ?? 0),
    daysRemaining: calculateCampaignDaysRemaining(row.end_date),
    startDate: normalizeCampaignDate(row.start_date),
    endDate: normalizeCampaignDate(row.end_date),
    status: "activa",
  };
}

// Igual que en open-data.ts: si la BD no responde (o la tabla aún no existe)
// se devuelve vacío en vez de tumbar la página.
export async function buscarCampanasParaExplorar(
  filtros: FiltrosDeCampanas,
  { propagarError = false } = {},
): Promise<CampanaPublica[]> {
  try {
    // Una programada cuya hora de inicio ya llegó sale sin esperar a la tarea de cada minuto.
    await activateScheduledCampaigns();
    await finalizeExpiredCampaigns();
    const condiciones = [ESTADOS_VISIBLES];
    const valores: unknown[] = [];

    const q = filtros.q?.trim();
    if (q) {
      valores.push(`%${q}%`);
      const p = `$${valores.length}`;
      // "Organización" es la que se muestra: la que puso o, sin ella, el nombre de quien la creó.
      condiciones.push(`(name ILIKE ${p} OR description ILIKE ${p} OR COALESCE(NULLIF(organizer, ''), creator_name) ILIKE ${p} OR location_city ILIKE ${p})`);
    }
    const busqueda = busquedaDeLaUrl(filtros.busqueda);
    if (busqueda) {
      const palabras = busqueda.split(/[ ,/]+/).filter(Boolean);
      valores.push(palabras.length > 0 ? palabras : [busqueda]);
      const campos = "concat_ws(' ', campanas.name, campanas.creator_name, campanas.location_state, campanas.location_city)";
      // Cada palabra puede coincidir en un campo distinto, como en «Mérida, Yucatán».
      const sinAcentos = `regexp_replace(normalize(lower(${campos}), NFD), U&'[\\0300-\\036f]', '', 'g')`;
      condiciones.push(`NOT EXISTS (
        SELECT 1 FROM unnest($${valores.length}::text[]) AS termino(palabra)
        WHERE strpos(${sinAcentos}, termino.palabra) = 0
      )`);
    }
    if (filtros.tematica) {
      valores.push(filtros.tematica);
      condiciones.push(`tematica = $${valores.length}`);
    }
    if (filtros.etiqueta) {
      valores.push(filtros.etiqueta);
      condiciones.push(
        `EXISTS (SELECT 1 FROM campana_etiquetas ce JOIN etiquetas e ON e.id = ce.etiqueta_id
                 WHERE ce.campana_id = campanas.id AND e.aprobada AND e.nombre = $${valores.length})`
      );
    }
    if (filtros.locationState) {
      valores.push(filtros.locationState);
      // Una campaña para todo el país también vale en ese estado.
      condiciones.push(condicionDeUbicacion("campanas", `$${valores.length}`));
    }
    if (filtros.tipos?.length) {
      valores.push(filtros.tipos);
      condiciones.push(condicionDeTipos("campanas", `$${valores.length}`, "alguno"));
    }
    let limite = "";
    if (filtros.limite !== undefined && Number.isInteger(filtros.limite) && filtros.limite > 0) {
      valores.push(filtros.limite);
      limite = `LIMIT $${valores.length}`;
    }

    const result = await pool.query(
      `SELECT id, name, description, banner_path, banner_scale, banner_position_x, banner_position_y, tematica, organizer, creator_name, location_city, location_state, todo_el_pais, ${columnaDeTipos()},
              est.approved_contributions, goal_contributions, est.participants, start_date, end_date, status
       FROM campanas
       JOIN campana_estadisticas est ON est.campana_id = campanas.id
       WHERE ${condiciones.join(" AND ")}
       ORDER BY ${ORDER_SQL[filtros.orden ?? "recientes"]}
       ${limite}`,
      valores
    );
    const campanas = result.rows.map(mapCampana);
    const etiquetas = await etiquetasDeCampanas(campanas.map((c) => Number(c.id)));
    for (const c of campanas) c.etiquetas = (etiquetas.get(Number(c.id)) ?? []).map((e) => e.nombre);
    return campanas;
  } catch (error) {
    if (propagarError) throw error;
    return [];
  }
}

/** Qué campañas salen en cada sección de /explorar por temática. */
export type OrdenDeSecciones = "mas_guardadas" | "menos_aportes" | "recientes" | "antiguas";

/**
 * Las `porTematica` campañas activas de cada temática (2026-11-13, a pedido del usuario: /explorar en secciones
 * por temática, como la página "discover" de GoFundMe). Se ordenan por favoritos, menos aportes aprobados o fecha
 * de creación. Una sola consulta (ROW_NUMBER por temática). El orden de las temáticas lo pone
 * quien llama (obtenerTematicasParaExplorar: de la que más campañas tiene a la que menos). Vacío si falla.
 */
export async function buscarCampanasPorTematica(orden: OrdenDeSecciones, porTematica = 3): Promise<Map<string, CampanaPublica[]>> {
  const porTema = new Map<string, CampanaPublica[]>();
  try {
    await activateScheduledCampaigns();
    await finalizeExpiredCampaigns();
    const ordenSql = orden === "mas_guardadas"
      ? `(SELECT COUNT(*) FROM campanas_guardadas g WHERE g.campana_id = campanas.id) DESC,
         campanas.created_at DESC, campanas.id DESC`
      : ORDER_SQL[orden];
    const result = await pool.query(
      `SELECT * FROM (
         SELECT id, name, description, banner_path, banner_scale, banner_position_x, banner_position_y, tematica, organizer, creator_name, location_city, location_state, todo_el_pais, ${columnaDeTipos()},
                est.approved_contributions, goal_contributions, est.participants, start_date, end_date, status,
                ROW_NUMBER() OVER (PARTITION BY tematica ORDER BY ${ordenSql}) AS lugar
         FROM campanas
         JOIN campana_estadisticas est ON est.campana_id = campanas.id
         WHERE ${ESTADOS_VISIBLES} AND tematica IS NOT NULL AND tematica <> ''
       ) t
       WHERE lugar <= $1
       ORDER BY tematica, lugar`,
      [porTematica],
    );
    const campanas = result.rows.map(mapCampana);
    const etiquetas = await etiquetasDeCampanas(campanas.map((c) => Number(c.id)));
    for (const c of campanas) {
      c.etiquetas = (etiquetas.get(Number(c.id)) ?? []).map((e) => e.nombre);
      porTema.set(c.tematica, [...(porTema.get(c.tematica) ?? []), c]);
    }
  } catch {
    // Igual que buscarCampanasParaExplorar: sin BD, la pantalla sale sin secciones.
  }
  return porTema;
}

/** Campañas activas, opcionalmente de una temática y disponibles en un estado. */
export async function contarCampanasParaExplorar({ tematica, locationState }: Pick<FiltrosDeCampanas, "tematica" | "locationState"> = {}): Promise<number> {
  try {
    const result = await pool.query(
      `SELECT COUNT(*)::int AS activas FROM campanas
       WHERE ${ESTADOS_VISIBLES} AND ($1::text IS NULL OR tematica = $1)
         AND ($2::text IS NULL OR ${condicionDeUbicacion("campanas", "$2")})`,
      [tematica ?? null, locationState ?? null],
    );
    return Number(result.rows[0]?.activas ?? 0);
  } catch {
    return 0;
  }
}

async function facetas(columna: "tematica" | "location_state"): Promise<{ valor: string; total: number }[]> {
  try {
    const result = await pool.query(
      `SELECT ${columna} AS valor, COUNT(*)::int AS total
       FROM campanas
       WHERE ${ESTADOS_VISIBLES} AND ${columna} IS NOT NULL AND ${columna} <> ''
       GROUP BY ${columna}
       ORDER BY total DESC, valor ASC`
    );
    return result.rows;
  } catch {
    return [];
  }
}

export function obtenerTematicasParaExplorar() {
  return facetas("tematica");
}

/**
 * Etiquetas aprobadas de las campañas visibles de una temática. `total`: cuántas campañas tiene cada una con los
 * tipos de dato elegidos (al menos uno); `totalSinTipo`: cuántas sin ese filtro (2026-11-25: antes el número no
 * veía el tipo y una subtemática con 3 podía dar 0 al elegirla). Salen siempre todas, también en 0, y en el mismo
 * orden (el de `totalSinTipo`), como los tipos de obtenerTiposParaExplorar.
 */
export async function obtenerEtiquetasParaExplorar(
  tematica: string,
  tipos: string[] = [],
  locationState?: string,
): Promise<{ valor: string; total: number; totalSinTipo: number }[]> {
  try {
    const porUbicacion = `($3::text IS NULL OR ${condicionDeUbicacion("c", "$3")})`;
    const result = await pool.query(
      `SELECT e.nombre AS valor,
              (COUNT(*) FILTER (WHERE ${porUbicacion}
                AND (cardinality($2::text[]) = 0 OR ${condicionDeTipos("c", "$2", "alguno")})))::int AS total,
              (COUNT(*) FILTER (WHERE ${porUbicacion}))::int AS "totalSinTipo"
       FROM campanas c
       JOIN campana_etiquetas ce ON ce.campana_id = c.id
       JOIN etiquetas e ON e.id = ce.etiqueta_id AND e.aprobada
       WHERE c.${ESTADOS_VISIBLES} AND c.tematica = $1
       GROUP BY e.nombre
       ORDER BY COUNT(*) DESC, valor ASC`,
      [tematica, tipos, locationState ?? null]
    );
    return result.rows;
  } catch {
    return [];
  }
}

export function obtenerEstadosParaExplorar() {
  return facetas("location_state");
}

/**
 * Tipos de dato que piden las campañas visibles, con cuántas campañas pide cada uno (2026-10-28). Desde el
 * 2026-11-22 /explorar ya no lo usa; desde el 2026-11-23 lo usa /explorar/tematica/[slug] con `ambito`.
 */
export async function obtenerTiposParaExplorar(
  elegidos: string[] = [],
  ambito: Pick<FiltrosDeCampanas, "tematica" | "etiqueta" | "locationState"> = {},
): Promise<{ valor: string; total: number }[]> {
  try {
    const tipos = Object.keys(NOMBRE_DE_TIPO);
    const valores: unknown[] = [elegidos, tipos];
    const condiciones = [ESTADOS_VISIBLES];
    if (ambito.tematica) {
      valores.push(ambito.tematica);
      condiciones.push(`campanas.tematica = $${valores.length}`);
    }
    if (ambito.etiqueta) {
      valores.push(ambito.etiqueta);
      condiciones.push(
        `EXISTS (SELECT 1 FROM campana_etiquetas ce JOIN etiquetas e ON e.id = ce.etiqueta_id
                 WHERE ce.campana_id = campanas.id AND e.aprobada AND e.nombre = $${valores.length})`
      );
    }
    if (ambito.locationState) {
      valores.push(ambito.locationState);
      condiciones.push(condicionDeUbicacion("campanas", `$${valores.length}`));
    }
    const result = await pool.query(
      `SELECT candidato.tipo AS valor,
              (COUNT(*) FILTER (WHERE ${condicionDeTipos("campanas", "array_append($1::text[], candidato.tipo)", "alguno")}))::int AS total
       FROM campanas CROSS JOIN unnest($2::text[]) AS candidato(tipo)
       WHERE ${condiciones.join(" AND ")}
       GROUP BY candidato.tipo`,
      valores
    );
    // Con tipos elegidos, cada número dice cuántas quedan al sumar ese tipo. Salen siempre todos los tipos y
    // en el mismo orden, también en 0: la lista no cambia al filtrar (2026-11-03, a pedido del usuario).
    const totales = new Map<string, number>(result.rows.map((r) => [r.valor, r.total]));
    return tipos.map((valor) => ({ valor, total: totales.get(valor) ?? 0 }));
  } catch {
    return [];
  }
}

/**
 * La temática de /explorar/tematica/[slug] (2026-11-12): primero entre las que tienen campañas visibles y
 * después en el catálogo (una temática sin campañas activas también tiene su página, vacía). null si el slug
 * no es de ninguna: la página responde 404.
 */
export async function resolverTematicaDeRuta(slug: string): Promise<string | null> {
  const [conCampanas, catalogo] = await Promise.all([
    obtenerTematicasParaExplorar(),
    tematicasVisibles().catch(() => [] as string[]),
  ]);
  return [...conCampanas.map((t) => t.valor), ...catalogo].find((nombre) => slugDeTematica(nombre) === slug) ?? null;
}
