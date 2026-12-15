import { cantidadDeAportes } from "@/lib/campanas/paginacion";
// Bandeja de aportes del SuperUsuario (/aportes, SCR-WEB-14) y pestañas de la sección Aportes.
// Exige sesión raíz. Registro y metadatos para miniaturas; sin rutas privadas, correo ni descripción completa.

import type { Pestana } from "@/components/sistema/subtabs";
import { pool } from "@/lib/db";
import { ORDENES_CON_CALIFICACION } from "@/lib/aportes/orden";
import { NOMBRE_DE_TIPO, esTipo } from "@/lib/campanas/sistema-opciones";
import { estaTerminada } from "@/lib/campanas/terminada";
import { hasRootSession } from "@/lib/rootSession";

/** Pestañas de la sección Aportes. Las comparten el dashboard y la bandeja. */
export const PESTANAS_APORTES: Pestana[] = [
  { href: "/aportes/dashboard", etiqueta: "Tablero" },
  // "Listado" desde el 2026-12-13 (a pedido del usuario; antes "Bandeja"), como en Campañas y Usuarios.
  { href: "/aportes", etiqueta: "Listado" },
];

export const POR_PAGINA = 20;

/** Filtro de la bandeja. "pendientes" junta la primera instancia y la espera del creador. */
export type FiltroDeEtapa = "pendientes" | "aceptado" | "rechazado";

export const FILTROS_DE_ETAPA: { valor: FiltroDeEtapa; etiqueta: string }[] = [
  { valor: "pendientes", etiqueta: "Pendientes" },
  { valor: "aceptado", etiqueta: "Aceptados" },
  { valor: "rechazado", etiqueta: "Rechazados" },
];

export function esFiltroDeEtapa(v?: string): FiltroDeEtapa | undefined {
  return FILTROS_DE_ETAPA.some((f) => f.valor === v) ? (v as FiltroDeEtapa) : undefined;
}

export type Etapa = "pendiente" | "espera_final" | "aceptado" | "rechazado";

export const ETIQUETA_DE_ETAPA: Record<Etapa, { texto: string; tono: "default" | "ok" | "warn" | "danger" }> = {
  // "En revisión" desde el 2026-12-15, como en Mis aportes y en la pestaña (antes "Sin revisar").
  pendiente: { texto: "En revisión", tono: "warn" },
  // Ya la validó el revisor: falta la decisión del creador.
  espera_final: { texto: "Espera final", tono: "warn" },
  aceptado: { texto: "Aceptado", tono: "ok" },
  rechazado: { texto: "Rechazado", tono: "danger" },
};

export type FilaDeAporte = {
  id: string;
  participante: string;
  anonimo: boolean;
  /** "YYYY-MM-DDTHH:MI" en hora de Tepic. */
  enviadoEn: string;
  campanaId: string;
  campana: string;
  /** Primeros caracteres de la descripción; null en aportes sin cuenta. */
  resumen: string | null;
  tipo: string;
  tipoArchivo: string;
  mimeArchivo?: string;
  sinArchivo: boolean;
  archivoBorrado: boolean;
  etapa: { texto: string; tono: "default" | "ok" | "warn" | "danger" };
  /** Para el botón «Borrar» (2026-12-14). */
  conCuenta: boolean;
  aprobado: boolean;
  campanaTerminada: boolean;
  reportado: boolean;
  /** Estrellas al aceptarlo; null si no tiene (2026-12-15). */
  calificacion: number | null;
  /** A dónde lleva su tarjeta: al aporte o, si no tiene pantalla propia, a la campaña. */
  href: string;
};

export type FiltrosDeAportes = {
  q?: string;
  etapa?: FiltroDeEtapa;
  campanaId?: string;
  pagina?: number;
  porPagina?: number;
  /** Tipo de dato del aporte (2026-12-06): foto, video, audio, documento o texto. */
  tipo?: string;
  /** Temática de la campaña (2026-12-06), tal como está en campanas.tematica. */
  tematica?: string;
  /** Con cuenta o sin cuenta (2026-12-06). */
  origen?: string;
  /** Enviado desde / hasta ese día, en hora de Tepic (2026-12-06). "AAAA-MM-DD"; las dos fechas cuentan. */
  desde?: string;
  hasta?: string;
  /** Valor de ORDENES_DE_LA_BANDEJA; solo en la lista uno por uno. */
  orden?: string;
};

/** Quién mandó el aporte (2026-12-06): con cuenta o sin cuenta. */
export const ORIGENES_DE_APORTE = [
  { valor: "cuenta", etiqueta: "Con cuenta" },
  { valor: "anonimo", etiqueta: "Sin cuenta (anónimos)" },
] as const;

/** "AAAA-MM-DD" si es una fecha que existe; si no, undefined. */
export function fechaDelFiltro(v?: string): string | undefined {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const [anio, mes, dia] = v.split("-").map(Number);
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia ? v : undefined;
}

const LARGO_DEL_RESUMEN = 90;

const CONDICION_DE_ETAPA: Record<FiltroDeEtapa, string> = {
  pendientes: `a.status IN ('pendiente', 'espera_final')`,
  aceptado: `a.status = 'aceptado'`,
  rechazado: `a.status = 'rechazado'`,
};

async function exigirRoot(): Promise<void> {
  if (!(await hasRootSession())) throw new Error("No autorizado");
}

/**
 * WHERE de búsqueda, campaña, tipo, temática, origen y fechas (sin la etapa, para que los conteos de las pestañas la
 * ignoren).
 */
function filtrosBase(f: FiltrosDeAportes): { condiciones: string[]; valores: unknown[] } {
  const condiciones: string[] = [];
  const valores: unknown[] = [];
  if (f.campanaId && /^\d{1,9}$/.test(f.campanaId)) {
    valores.push(Number(f.campanaId));
    condiciones.push(`a.campaign_id = $${valores.length}`);
  }
  const q = f.q?.trim();
  if (q) {
    valores.push(`%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    const p = `$${valores.length}`;
    // A un anónimo no se le busca por nombre: su fila dice "Anónimo".
    condiciones.push(`((a.anonimo_id IS NULL AND a.participant_name ILIKE ${p}) OR c.name ILIKE ${p})`);
  }
  const tipo = esTipo(f.tipo);
  if (tipo) {
    valores.push(tipo);
    condiciones.push(`a.file_type = $${valores.length}`);
  }
  const tematica = f.tematica?.trim();
  if (tematica) {
    valores.push(tematica.slice(0, 120));
    condiciones.push(`c.tematica = $${valores.length}`);
  }
  if (f.origen === "cuenta") condiciones.push(`a.user_id IS NOT NULL`);
  if (f.origen === "anonimo") condiciones.push(`a.user_id IS NULL`);
  // Si el rango viene al revés, se acomoda: "del 10 al 3" es "del 3 al 10".
  let desde = fechaDelFiltro(f.desde);
  let hasta = fechaDelFiltro(f.hasta);
  if (desde && hasta && desde > hasta) [desde, hasta] = [hasta, desde];
  const diaDeEnvio = `(a.submitted_at AT TIME ZONE 'America/Mazatlan')::date`;
  if (desde) {
    valores.push(desde);
    condiciones.push(`${diaDeEnvio} >= $${valores.length}::date`);
  }
  if (hasta) {
    valores.push(hasta);
    condiciones.push(`${diaDeEnvio} <= $${valores.length}::date`);
  }
  return { condiciones, valores };
}

const donde = (condiciones: string[]) => (condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "");

/** "Ordenar por" de los aportes uno por uno (2026-12-15); "" es el de entrada. Los mismos de las listas de aportes. */
export const ORDENES_DE_LA_BANDEJA = ORDENES_CON_CALIFICACION.map((o) => ({ value: o.value === "recientes" ? "" : o.value, label: o.label }));

// Sin calificación, siempre al final (como compararAportes de lib/aportes/orden.ts).
const SQL_DE_ORDEN: Record<string, string> = {
  antiguos: "a.submitted_at, a.id",
  "mayor-calificacion": "a.calificacion DESC NULLS LAST, a.submitted_at DESC, a.id DESC",
  "menor-calificacion": "a.calificacion ASC NULLS LAST, a.submitted_at DESC, a.id DESC",
};
const ORDEN_POR_DEFECTO = "a.submitted_at DESC, a.id DESC";

/** Segmento [userId] del detalle de un aporte enviado sin cuenta (user_id NULL). */
export const SIN_CUENTA = "anonimo";

/** Columnas de FilaDeAporte; pide `aportes a`, `campanas c` y `archivos ar`. */
const COLUMNAS_DE_FILA = `a.id, a.user_id, a.participant_name, (a.user_id IS NULL AND a.anonimo_id IS NOT NULL) AS anonimo,
                to_char(a.submitted_at AT TIME ZONE 'America/Mazatlan', 'YYYY-MM-DD"T"HH24:MI') AS enviado_en,
                a.submitted_at, a.campaign_id, c.name AS campana, c.status AS campana_status,
                EXISTS (SELECT 1 FROM reportes r WHERE r.tipo = 'aporte' AND r.aporte_id = a.id AND r.estado = 'pendiente') AS reportado,
                LEFT(a.description, ${LARGO_DEL_RESUMEN}) AS resumen, char_length(a.description) AS largo,
                a.file_type, a.status, ar.mime AS file_mime_type,
                (ar.ruta IS NULL OR ar.ruta = '') AS sin_archivo,
                (ar.borrado_en IS NOT NULL) AS archivo_borrado,
                a.calificacion`;

type FilaSql = {
  id: number;
  user_id: number | null;
  campana_status: string;
  reportado: boolean;
  participant_name: string;
  anonimo: boolean;
  enviado_en: string;
  campaign_id: number;
  campana: string;
  resumen: string;
  largo: number;
  file_type: string;
  file_mime_type: string | null;
  sin_archivo: boolean;
  archivo_borrado: boolean;
  status: string;
  calificacion: number | null;
};

/** Un aporte tal como lo ve el SuperUsuario: sin descripción de anónimos ni datos de contacto. */
function filaDeAporte(r: FilaSql): FilaDeAporte {
  const tipo = esTipo(r.file_type);
  const etapa = ETIQUETA_DE_ETAPA[r.status as Etapa] ?? { texto: r.status, tono: "default" as const };
  return {
    id: String(r.id),
    participante: r.anonimo ? "Anónimo" : r.participant_name,
    anonimo: r.anonimo,
    enviadoEn: r.enviado_en,
    campanaId: String(r.campaign_id),
    campana: r.campana,
    resumen: r.anonimo ? null : `${r.resumen.trim()}${r.largo > LARGO_DEL_RESUMEN ? "…" : ""}`,
    tipo: tipo ? NOMBRE_DE_TIPO[tipo] : r.file_type,
    tipoArchivo: r.file_type,
    mimeArchivo: r.file_mime_type ?? undefined,
    sinArchivo: r.sin_archivo,
    archivoBorrado: r.archivo_borrado,
    etapa,
    conCuenta: r.user_id != null,
    aprobado: r.status === "aceptado",
    campanaTerminada: estaTerminada(r.campana_status),
    reportado: r.reportado,
    calificacion: r.calificacion,
    href: `/sistema/campanas/${r.campaign_id}/participantes/${r.user_id ?? SIN_CUENTA}/aportes/${r.id}`,
  };
}

/**
 * Los aportes uno por uno (2026-12-15, a pedido del usuario: como Mis aportes), con los filtros, la etapa y el orden
 * elegidos. El total sale de contarPorEtapa.
 */
export async function buscarAportes(f: FiltrosDeAportes): Promise<FilaDeAporte[]> {
  await exigirRoot();
  const { condiciones, valores } = filtrosBase(f);
  if (f.etapa) condiciones.push(CONDICION_DE_ETAPA[f.etapa]);
  const pagina = Math.max(1, f.pagina ?? 1);
  const porPagina = cantidadDeAportes(String(f.porPagina ?? 4));
  const orden = f.orden && Object.hasOwn(SQL_DE_ORDEN, f.orden) ? SQL_DE_ORDEN[f.orden] : ORDEN_POR_DEFECTO;
  try {
    const { rows } = await pool.query<FilaSql>(
      `SELECT ${COLUMNAS_DE_FILA}
         FROM aportes a JOIN campanas c ON c.id = a.campaign_id
         LEFT JOIN archivos ar ON ar.id = a.archivo_id
         ${donde(condiciones)}
        ORDER BY ${orden}
        LIMIT ${porPagina} OFFSET ${(pagina - 1) * porPagina}`,
      valores,
    );
    return rows.map(filaDeAporte);
  } catch (error) {
    console.error("Error buscando aportes", error);
    return [];
  }
}

/** Aportes de una misma persona en la bandeja: con cuenta, o sin cuenta desde un mismo dispositivo. */
export type GrupoDeAportes = {
  /** `u<id>` (con cuenta), `n<n>` (dispositivo anónimo, numerado en la página) o `a<id>` (aporte suelto). */
  clave: string;
  participante: string;
  anonimo: boolean;
  /** Id del usuario, para "Ver ficha"; null si no tiene cuenta. */
  usuarioId: string | null;
  total: number;
  /** Fecha del envío más reciente ("YYYY-MM-DDTHH:MI", hora de Tepic). */
  ultimoEnvio: string;
  campanas: { id: string; nombre: string }[];
  /** Cuántos hay en cada etapa (solo las que tienen alguno). */
  porEtapa: { texto: string; tono: "default" | "ok" | "warn" | "danger"; n: number }[];
  /** Los aportes, del más reciente al más viejo (hasta APORTES_POR_GRUPO). */
  aportes: FilaDeAporte[];
};

/** Aportes que se muestran al desplegar a una persona; si tiene más, se avisa cuántos faltan. */
export const APORTES_POR_GRUPO = 50;

// A quién pertenece cada aporte. `a` es la fila de aportes.
const CLAVE_DE_GRUPO = `CASE
  WHEN a.user_id IS NOT NULL THEN 'u' || a.user_id
  WHEN a.anonimo_id IS NOT NULL THEN 'n' || a.anonimo_id
  ELSE 'a' || a.id
END`;

/**
 * La bandeja agrupada por persona (2026-10-08): una fila por participante con
 * cuántos aportes mandó, a qué campañas y en qué etapa están, y sus aportes
 * para desplegar. La búsqueda, la campaña y la etapa filtran los aportes, y
 * una persona aparece si le queda alguno. Se pagina por persona
 * (POR_PAGINA), primero quien envió más recientemente, para no partir a nadie
 * entre dos páginas. El identificador del dispositivo anónimo nunca sale de aquí.
 */
export async function buscarAportesPorParticipante(
  f: FiltrosDeAportes,
): Promise<{ grupos: GrupoDeAportes[]; totalDeGrupos: number }> {
  await exigirRoot();
  const { condiciones, valores } = filtrosBase(f);
  if (f.etapa) condiciones.push(CONDICION_DE_ETAPA[f.etapa]);
  const where = donde(condiciones);
  const pagina = Math.max(1, f.pagina ?? 1);
  const porPagina = cantidadDeAportes(String(f.porPagina ?? 4));

  try {
    const [grupos, total] = await Promise.all([
      pool.query<{ clave: string; ultimo: Date }>(
        `SELECT ${CLAVE_DE_GRUPO} AS clave, MAX(a.submitted_at) AS ultimo
         FROM aportes a JOIN campanas c ON c.id = a.campaign_id
         ${where}
         GROUP BY 1
         ORDER BY ultimo DESC, clave
         LIMIT ${porPagina} OFFSET ${(pagina - 1) * porPagina}`,
        valores,
      ),
      pool.query<{ n: string }>(
        `SELECT COUNT(DISTINCT ${CLAVE_DE_GRUPO}) AS n FROM aportes a JOIN campanas c ON c.id = a.campaign_id ${where}`,
        valores,
      ),
    ]);
    const claves = grupos.rows.map((g) => g.clave);
    if (claves.length === 0) return { grupos: [], totalDeGrupos: Number(total.rows[0]?.n ?? 0) };

    // Los aportes de esas personas, con los mismos filtros; `total_grupo` cuenta también los que no se traen.
    valores.push(claves);
    const { rows } = await pool.query<FilaSql & { clave: string; total_grupo: string }>(
      `SELECT * FROM (
         SELECT ${CLAVE_DE_GRUPO} AS clave,
                COUNT(*) OVER (PARTITION BY ${CLAVE_DE_GRUPO}) AS total_grupo,
                ROW_NUMBER() OVER (PARTITION BY ${CLAVE_DE_GRUPO} ORDER BY a.submitted_at DESC, a.id DESC) AS n,
                ${COLUMNAS_DE_FILA}
         FROM aportes a JOIN campanas c ON c.id = a.campaign_id
         LEFT JOIN archivos ar ON ar.id = a.archivo_id
         ${donde([...condiciones, `${CLAVE_DE_GRUPO} = ANY($${valores.length}::text[])`])}
       ) t
       WHERE n <= ${APORTES_POR_GRUPO}
       ORDER BY submitted_at DESC, id DESC`,
      valores,
    );

    const porClave = new Map<string, typeof rows>();
    for (const r of rows) porClave.set(r.clave, [...(porClave.get(r.clave) ?? []), r]);

    let dispositivo = 0;
    return {
      totalDeGrupos: Number(total.rows[0]?.n ?? 0),
      grupos: claves.map((clave) => {
        const filas = porClave.get(clave) ?? [];
        const primera = filas[0];
        const anonimo = Boolean(primera?.anonimo);
        const aportes = filas.map(filaDeAporte);

        const campanas = new Map<string, string>();
        for (const a of aportes) campanas.set(a.campanaId, a.campana);
        const etapas = new Map<string, { texto: string; tono: "default" | "ok" | "warn" | "danger"; n: number }>();
        for (const a of aportes) {
          const e = etapas.get(a.etapa.texto) ?? { ...a.etapa, n: 0 };
          e.n += 1;
          etapas.set(a.etapa.texto, e);
        }

        return {
          // El hash del dispositivo no se manda al navegador: se numera dentro de la página.
          clave: clave.startsWith("n") ? `n${++dispositivo}` : clave,
          participante: anonimo ? "Anónimo" : primera?.participant_name ?? "",
          anonimo,
          usuarioId: primera?.user_id != null ? String(primera.user_id) : null,
          total: Number(primera?.total_grupo ?? 0),
          ultimoEnvio: primera?.enviado_en ?? "",
          campanas: [...campanas].map(([id, nombre]) => ({ id, nombre })),
          porEtapa: [...etapas.values()],
          aportes,
        };
      }),
    };
  } catch (error) {
    console.error("Error buscando aportes por participante", error);
    return { grupos: [], totalDeGrupos: 0 };
  }
}

/** Conteo por etapa con los filtros actuales y, desde el 2026-12-15, cuántas personas los enviaron («Por usuario»). */
export async function contarPorEtapa(f: FiltrosDeAportes): Promise<Record<FiltroDeEtapa | "todos" | "participantes", number>> {
  await exigirRoot();
  const { condiciones, valores } = filtrosBase(f);
  try {
    const { rows } = await pool.query<{ todos: string; participantes: string; pendientes: string; aceptado: string; rechazado: string }>(
      `SELECT COUNT(*) AS todos,
              COUNT(DISTINCT ${CLAVE_DE_GRUPO}) AS participantes,
              COUNT(*) FILTER (WHERE ${CONDICION_DE_ETAPA.pendientes}) AS pendientes,
              COUNT(*) FILTER (WHERE ${CONDICION_DE_ETAPA.aceptado}) AS aceptado,
              COUNT(*) FILTER (WHERE ${CONDICION_DE_ETAPA.rechazado}) AS rechazado
       FROM aportes a JOIN campanas c ON c.id = a.campaign_id
       ${donde(condiciones)}`,
      valores,
    );
    const r = rows[0];
    return {
      todos: Number(r?.todos ?? 0),
      participantes: Number(r?.participantes ?? 0),
      pendientes: Number(r?.pendientes ?? 0),
      aceptado: Number(r?.aceptado ?? 0),
      rechazado: Number(r?.rechazado ?? 0),
    };
  } catch {
    return { todos: 0, participantes: 0, pendientes: 0, aceptado: 0, rechazado: 0 };
  }
}

/* ── Aportes eliminados (2026-12-06) ─────────────────────────────────────── */

/** Un aporte que borró quien lo envió o, desde el 2026-12-14, el SuperUsuario, tal como quedó en aportes_eliminados (lib/db-schema.ts). */
export type AporteEliminado = {
  id: string;
  /** El id que tenía el aporte. */
  aporteId: string;
  participante: string;
  /** Para "Ver ficha"; null si la cuenta ya no existe. */
  usuarioId: string | null;
  campanaId: string | null;
  campana: string;
  tipo: string;
  /** Estado que tenía al borrarlo. */
  etapa: { texto: string; tono: "default" | "ok" | "warn" | "danger" };
  resumen: string | null;
  /** Lo borró el SuperUsuario (con su motivo) y no quien lo envió. */
  porSuperUsuario: boolean;
  motivo: string | null;
  conArchivo: boolean;
  archivoConservado: boolean;
  contenido: { description?: string; calificacion?: number; first_pass_by?: string; reviewed_at?: string } | null;
  /** "YYYY-MM-DDTHH:MI" en hora de Tepic. */
  enviadoEn: string;
  eliminadoEn: string;
};

/**
 * Los mismos filtros de la bandeja sobre aportes_eliminados (`e`, con la campaña en `c` por LEFT JOIN): búsqueda por
 * participante o campaña, campaña, tipo, temática, con o sin cuenta y día de envío. Los enviados sin cuenta solo los
 * borra el SuperUsuario.
 */
function filtrosDeEliminados(f: FiltrosDeAportes): { condiciones: string[]; valores: unknown[] } {
  const condiciones: string[] = [];
  const valores: unknown[] = [];
  if (f.campanaId && /^\d{1,9}$/.test(f.campanaId)) {
    valores.push(Number(f.campanaId));
    condiciones.push(`e.campana_id = $${valores.length}`);
  }
  const q = f.q?.trim();
  if (q) {
    valores.push(`%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    const p = `$${valores.length}`;
    condiciones.push(`(e.participante ILIKE ${p} OR e.campana_nombre ILIKE ${p})`);
  }
  const tipo = esTipo(f.tipo);
  if (tipo) {
    valores.push(tipo);
    condiciones.push(`e.tipo = $${valores.length}`);
  }
  const tematica = f.tematica?.trim();
  if (tematica) {
    valores.push(tematica.slice(0, 120));
    condiciones.push(`c.tematica = $${valores.length}`);
  }
  if (f.origen === "anonimo") condiciones.push(`e.usuario_id IS NULL`);
  if (f.origen === "cuenta") condiciones.push(`e.usuario_id IS NOT NULL`);
  let desde = fechaDelFiltro(f.desde);
  let hasta = fechaDelFiltro(f.hasta);
  if (desde && hasta && desde > hasta) [desde, hasta] = [hasta, desde];
  const diaDeEnvio = `(e.enviado_en AT TIME ZONE 'America/Mazatlan')::date`;
  if (desde) {
    valores.push(desde);
    condiciones.push(`${diaDeEnvio} >= $${valores.length}::date`);
  }
  if (hasta) {
    valores.push(hasta);
    condiciones.push(`${diaDeEnvio} <= $${valores.length}::date`);
  }
  return { condiciones, valores };
}

const DESDE_ELIMINADOS = `FROM aportes_eliminados e LEFT JOIN campanas c ON c.id = e.campana_id`;

/** Los aportes borrados (por quien los envió o por el SuperUsuario), del más reciente al más viejo, de POR_PAGINA en POR_PAGINA. */
export async function listarAportesEliminados(f: FiltrosDeAportes): Promise<{ eliminados: AporteEliminado[]; total: number }> {
  await exigirRoot();
  const { condiciones, valores } = filtrosDeEliminados(f);
  const pagina = Math.max(1, f.pagina ?? 1);
  const porPagina = cantidadDeAportes(String(f.porPagina ?? 4));
  try {
    const [filas, total] = await Promise.all([
      pool.query<{
        id: number;
        aporte_id: number;
        participante: string;
        usuario_id: number | null;
        campana_id: number | null;
        campana_nombre: string;
        tipo: string;
        estado: string;
        resumen: string | null;
        con_archivo: boolean;
        archivo_conservado: boolean;
        por_superusuario: boolean;
        motivo: string | null;
        contenido: AporteEliminado["contenido"];
        enviado_en: string;
        eliminado_en: string;
      }>(
        `SELECT e.id, e.aporte_id, e.participante, e.usuario_id, e.campana_id, e.campana_nombre, e.tipo, e.estado,
                e.resumen, e.con_archivo, e.contenido, e.por_superusuario, e.motivo,
                EXISTS (SELECT 1 FROM archivos ar WHERE ar.id = e.archivo_id AND ar.borrado_en IS NULL) AS archivo_conservado,
                to_char(e.enviado_en AT TIME ZONE 'America/Mazatlan', 'YYYY-MM-DD"T"HH24:MI') AS enviado_en,
                to_char(e.eliminado_en AT TIME ZONE 'America/Mazatlan', 'YYYY-MM-DD"T"HH24:MI') AS eliminado_en
         ${DESDE_ELIMINADOS} ${donde(condiciones)}
         ORDER BY e.eliminado_en DESC, e.id DESC
         LIMIT ${porPagina} OFFSET ${(pagina - 1) * porPagina}`,
        valores,
      ),
      pool.query<{ n: string }>(`SELECT COUNT(*) AS n ${DESDE_ELIMINADOS} ${donde(condiciones)}`, valores),
    ]);
    return {
      total: Number(total.rows[0]?.n ?? 0),
      eliminados: filas.rows.map((r) => {
        const tipo = esTipo(r.tipo);
        return {
          id: String(r.id),
          aporteId: String(r.aporte_id),
          participante: r.participante,
          usuarioId: r.usuario_id != null ? String(r.usuario_id) : null,
          campanaId: r.campana_id != null ? String(r.campana_id) : null,
          campana: r.campana_nombre,
          tipo: tipo ? NOMBRE_DE_TIPO[tipo] : r.tipo,
          etapa: ETIQUETA_DE_ETAPA[r.estado as Etapa] ?? { texto: r.estado, tono: "default" as const },
          resumen: r.resumen?.trim() || null,
          porSuperUsuario: r.por_superusuario,
          motivo: r.motivo,
          conArchivo: r.con_archivo,
          archivoConservado: r.archivo_conservado,
          contenido: r.contenido,
          enviadoEn: r.enviado_en,
          eliminadoEn: r.eliminado_en,
        };
      }),
    };
  } catch (error) {
    console.error("Error listando aportes eliminados", error);
    return { eliminados: [], total: 0 };
  }
}

/** Cuántos aportes eliminados hay con los filtros actuales (número de la pestaña «Eliminados»). */
export async function contarAportesEliminados(f: FiltrosDeAportes): Promise<number> {
  await exigirRoot();
  const { condiciones, valores } = filtrosDeEliminados(f);
  try {
    const { rows } = await pool.query<{ n: string }>(`SELECT COUNT(*) AS n ${DESDE_ELIMINADOS} ${donde(condiciones)}`, valores);
    return Number(rows[0]?.n ?? 0);
  } catch {
    return 0;
  }
}

/** Campañas que han recibido al menos un aporte (o tienen alguno eliminado, 2026-12-06), para el filtro. */
export async function listarCampanasConAportes(): Promise<{ id: string; nombre: string }[]> {
  await exigirRoot();
  try {
    const { rows } = await pool.query<{ id: number; name: string }>(
      `SELECT c.id, c.name FROM campanas c
       WHERE EXISTS (SELECT 1 FROM aportes a WHERE a.campaign_id = c.id)
          OR EXISTS (SELECT 1 FROM aportes_eliminados e WHERE e.campana_id = c.id)
       ORDER BY c.name`,
    );
    return rows.map((r) => ({ id: String(r.id), nombre: r.name }));
  } catch {
    return [];
  }
}

/** Temáticas de las campañas que han recibido al menos un aporte, para el filtro (2026-12-06). */
export async function listarTematicasConAportes(): Promise<string[]> {
  await exigirRoot();
  try {
    const { rows } = await pool.query<{ tematica: string }>(
      `SELECT DISTINCT c.tematica FROM campanas c
       WHERE c.tematica IS NOT NULL AND c.tematica <> ''
         AND (EXISTS (SELECT 1 FROM aportes a WHERE a.campaign_id = c.id)
              OR EXISTS (SELECT 1 FROM aportes_eliminados e WHERE e.campana_id = c.id))
       ORDER BY c.tematica`,
    );
    return rows.map((r) => r.tematica);
  } catch {
    return [];
  }
}

/** Si la campaña tiene un revisor de aportes aceptado (primera instancia). */
export async function campanaTieneRevisor(campanaId: string): Promise<boolean> {
  await exigirRoot();
  try {
    const { rows } = await pool.query<{ existe: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM campana_revisores WHERE campana_id = $1 AND estado = 'aceptado'
       ) AS existe`,
      [Number(campanaId)],
    );
    return Boolean(rows[0]?.existe);
  } catch {
    return false;
  }
}
