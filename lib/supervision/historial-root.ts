import { pool } from "@/lib/db";
import { camposDelBanner } from "@/lib/campanas/banner-predeterminado";
import type { TipoDeDato } from "@/lib/campanas/sistema-opciones";
import { columnaDeTipos } from "@/lib/campanas/tipos-de-campana";
import { busquedaDeLaUrl, opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import { exigirSesionRoot } from "@/lib/supervision/root";
import type { FiltrosDelHistorial } from "./filtros-de-historial";

export const ETIQUETAS_DE_MOVIMIENTO = {
  "supervision.tomar": { grupo: "asignaciones", texto: "Tomó la supervisión", tono: "ok" },
  "supervision.asignar": { grupo: "asignaciones", texto: "Asignación directa", tono: "ok" },
  "supervision.cambiar": { grupo: "reasignaciones", texto: "Reasignación directa", tono: "info" },
  "supervision.dejar_campana": { grupo: "salidas", texto: "Salida voluntaria", tono: "warn" },
  "supervision.retirar_rol": { grupo: "salidas", texto: "Rol de supervisor retirado", tono: "danger" },
  "supervision.invitar_campana": { grupo: "invitaciones", texto: "Invitación enviada", tono: "info" },
  "supervision.cancelar_invitacion_campana": { grupo: "invitaciones", texto: "Invitación cancelada", tono: "default" },
  "supervision.aceptar_invitacion_campana": { grupo: "asignaciones", texto: "Supervisión aceptada por invitación", tono: "ok" },
  "supervision.rechazar_invitacion_campana": { grupo: "invitaciones", texto: "Invitación rechazada", tono: "default" },
  "supervision.reasignar_por_invitacion": { grupo: "reasignaciones", texto: "Reasignación por invitación", tono: "info" },
  "supervision.revertir": { grupo: "estados", texto: "Acción revertida", tono: "warn" },
  "supervision.pausar": { grupo: "estados", texto: "Campaña pausada", tono: "warn" },
  "supervision.reanudar": { grupo: "estados", texto: "Campaña reanudada", tono: "ok" },
  "supervision.finalizar": { grupo: "estados", texto: "Campaña finalizada", tono: "default" },
  "campana.finalizar": { grupo: "estados", texto: "Campaña finalizada", tono: "default" },
  aceptada: { grupo: "dictamenes", texto: "Campaña aceptada", tono: "ok" },
  rechazada: { grupo: "dictamenes", texto: "Campaña rechazada", tono: "danger" },
  reportada: { grupo: "dictamenes", texto: "Campaña reportada", tono: "warn" },
  actual: { grupo: "asignaciones", texto: "Supervisión actual", tono: "default" },
} as const;

export const GRUPOS_DEL_HISTORIAL_ROOT = {
  asignaciones: "Tomas y asignaciones",
  salidas: "Salidas y retiros del rol",
  reasignaciones: "Reasignaciones",
  invitaciones: "Invitaciones",
  dictamenes: "Dictámenes y reportes",
  estados: "Cambios de estado y reversiones",
} as const;

type TipoDeMovimiento = keyof typeof ETIQUETAS_DE_MOVIMIENTO;
const ES_SALIDA_VOLUNTARIA = "a.actor_tipo = 'usuario' AND a.accion = 'supervision.dejar_campana'";
const ACCIONES_DE_DICTAMEN = ["aceptada", "rechazada", "reportada"];
const ACCIONES_DE_BITACORA = [
  ...Object.keys(ETIQUETAS_DE_MOVIMIENTO).filter((accion) =>
    accion.includes(".") && accion !== "supervision.reasignar_por_invitacion"),
  "supervision.dictaminar",
];
const GRUPO_SQL = Object.entries(ETIQUETAS_DE_MOVIMIENTO)
  .map(([accion, { grupo }]) => `WHEN '${accion}' THEN '${grupo}'`).join(" ");

type Fila = {
  clave: string | null;
  tipo: TipoDeMovimiento;
  fecha: Date | null;
  campana_id: string;
  nombre: string;
  existe: boolean;
  actor: string | null;
  anterior: string | null;
  siguiente: string | null;
  actual: string | null;
  motivo: string | null;
  total: number;
};

export async function contarCampanasAbandonadasRoot(): Promise<number> {
  await exigirSesionRoot();
  const { rows } = await pool.query<{ total: number }>(
    `SELECT COUNT(DISTINCT a.objetivo_id::bigint)::int AS total FROM audit_log a
      WHERE a.objetivo_tipo = 'campana' AND a.objetivo_id ~ '^[0-9]{1,10}$' AND ${ES_SALIDA_VOLUNTARIA}`,
  );
  return rows[0]?.total ?? 0;
}

type FilaAbandonada = {
  id: string | null;
  nombre: string;
  fecha: Date;
  actor: string;
  actual: string | null;
  motivo: string | null;
  existe: boolean;
  tema: string | null;
  creator_name: string | null;
  goal_contributions: number | null;
  location_city: string | null;
  location_state: string | null;
  todo_el_pais: boolean | null;
  data_types: TipoDeDato[];
  banner_path: string | null;
  banner_scale: string | null;
  banner_position_x: string | null;
  banner_position_y: string | null;
  updated_at: Date | null;
  total: number;
  tematicas: string[];
};

export async function listarCampanasAbandonadasRoot(pagina: number, porPagina: number, { tematica, orden, q }: FiltrosDelHistorial) {
  await exigirSesionRoot();
  const busqueda = busquedaDeLaUrl(q);
  const ordenSql = {
    "": "f.fecha DESC",
    antiguas: "f.fecha ASC",
    nombre_asc: "lower(f.nombre) ASC",
    nombre_desc: "lower(f.nombre) DESC",
  }[orden];

  const { rows } = await pool.query<FilaAbandonada>(
    `WITH salidas AS (
       SELECT DISTINCT ON (a.objetivo_id::bigint) a.objetivo_id::bigint AS campana_id, a.id AS evento_id,
              a.created_at AS fecha, a.actor_id, a.detalle
         FROM audit_log a
        WHERE a.objetivo_tipo = 'campana' AND a.objetivo_id ~ '^[0-9]{1,10}$' AND ${ES_SALIDA_VOLUNTARIA}
        ORDER BY a.objetivo_id::bigint, a.created_at DESC, a.id DESC
     ), campanas_con_salida AS (
       SELECT s.campana_id, s.evento_id, s.fecha, c.id AS ficha_id,
              COALESCE(c.name, NULLIF(s.detalle->>'nombre', ''), NULLIF(s.detalle->>'campana', ''),
                       CONCAT('Campaña #', s.campana_id)) AS nombre,
              COALESCE(NULLIF(s.detalle->>'nombre', ''), s.detalle->>'campana') AS nombre_en_registro,
              COALESCE(NULLIF(BTRIM(c.tematica), ''), NULLIF(BTRIM(c.tag), '')) AS tema,
              COALESCE(NULLIF(TRIM(CONCAT_WS(' ', autor.nombre, autor.apellidos)), ''),
                       'Usuario #' || s.actor_id, 'Cuenta no disponible') AS actor,
              CASE WHEN c.supervisado_por_root THEN 'SuperUsuario'
                   WHEN c.supervisor_id IS NOT NULL THEN COALESCE(
                     NULLIF(TRIM(CONCAT_WS(' ', actual.nombre, actual.apellidos)), ''), 'Usuario #' || c.supervisor_id)
                   WHEN c.id IS NOT NULL THEN 'Sin asignar'
              END AS actual,
              COALESCE(NULLIF(s.detalle->>'motivo', ''), NULLIF(s.detalle->>'descripcion', '')) AS motivo
         FROM salidas s
         LEFT JOIN campanas c ON c.id = s.campana_id
         LEFT JOIN usuarios autor ON autor.id = s.actor_id
         LEFT JOIN usuarios actual ON actual.id = c.supervisor_id
     ), filtradas AS (
       SELECT f.* FROM campanas_con_salida f
        WHERE ($1::text = '' OR f.tema = $1)
          AND NOT EXISTS (
            SELECT 1 FROM unnest($2::text[]) AS consulta(palabra)
             WHERE strpos(lower(regexp_replace(normalize(CONCAT_WS(' ', f.nombre, f.nombre_en_registro,
                          CONCAT('#', f.campana_id), f.actor, f.actual), NFD), '[\u0300-\u036f]', '', 'g')), consulta.palabra) = 0
          )
     ), totales AS (
       SELECT COUNT(*)::int AS total,
              ARRAY(SELECT DISTINCT tema FROM campanas_con_salida WHERE tema IS NOT NULL ORDER BY tema) AS tematicas
         FROM filtradas
     ), paginadas AS (
       SELECT f.* FROM filtradas f ORDER BY ${ordenSql}, f.evento_id DESC
        LIMIT $3::int
        OFFSET (SELECT (GREATEST(1, LEAST($4::bigint, (total::bigint + $3::int - 1) / $3::int)) - 1) * $3::int FROM totales)
     )
     SELECT f.campana_id::text AS id, f.nombre, f.fecha, f.actor, f.actual, f.motivo, f.tema,
            (c.id IS NOT NULL) AS existe, t.total, t.tematicas, c.creator_name, c.goal_contributions,
            c.location_city, c.location_state, c.todo_el_pais, c.banner_path, c.banner_scale,
            c.banner_position_x, c.banner_position_y, c.updated_at, ${columnaDeTipos("c")}
       FROM totales t LEFT JOIN paginadas f ON TRUE
       LEFT JOIN campanas c ON c.id = f.ficha_id
      ORDER BY ${ordenSql}, f.evento_id DESC`,
    [tematica, busqueda ? busqueda.split(" ") : [], porPagina, pagina],
  );
  const total = rows[0]?.total ?? 0;
  return {
    campanas: rows.flatMap((fila) => {
      if (fila.id === null) return [];
      const campana = { id: fila.id, name: fila.nombre };
      return [{
        campana: fila.existe ? {
          ...campana,
          creatorName: fila.creator_name ?? undefined,
          tematica: fila.tema ?? undefined,
          goalContributions: fila.goal_contributions ?? undefined,
          locationCity: fila.location_city ?? undefined,
          locationState: fila.location_state ?? undefined,
          todoElPais: fila.todo_el_pais ?? undefined,
          dataTypes: fila.data_types,
          ...camposDelBanner(fila),
        } : campana,
        existe: fila.existe,
        fecha: fila.fecha.toISOString(),
        actor: fila.actor,
        actual: fila.actual,
        motivo: fila.motivo,
      }];
    }),
    tematicas: rows[0]?.tematicas ?? [],
    total,
    pagina: Math.min(pagina, Math.max(1, Math.ceil(total / porPagina))),
  };
}

export type PaginaDeAbandonadasRoot = Awaited<ReturnType<typeof listarCampanasAbandonadasRoot>>;

export async function listarHistorialRoot(
  pagina: number,
  porPagina: number,
  consulta: { q?: unknown; movimiento?: unknown },
) {
  await exigirSesionRoot();
  const q = busquedaDeLaUrl(consulta.q);
  const grupo = opcionDeLaUrl(consulta.movimiento, Object.keys(GRUPOS_DEL_HISTORIAL_ROOT));
  const { rows } = await pool.query<Fila>(
    `WITH auditoria AS (
       SELECT 'a' || a.id AS clave, a.id AS orden, a.created_at AS fecha, a.objetivo_id::bigint AS campana_id,
              CASE WHEN a.accion = 'supervision.dictaminar' THEN a.detalle->>'accion'
                   WHEN a.accion = 'supervision.aceptar_invitacion_campana'
                    AND (a.detalle->>'anteriorId' IS NOT NULL OR a.detalle->>'anteriorPorSuperUsuario' = 'true')
                     THEN 'supervision.reasignar_por_invitacion'
                   ELSE a.accion END AS tipo,
              a.actor_tipo, a.actor_id, a.detalle
         FROM audit_log a
        WHERE a.objetivo_tipo = 'campana' AND a.objetivo_id ~ '^[0-9]{1,10}$' AND a.accion = ANY($1::text[])
          AND (a.accion <> 'supervision.dictaminar' OR a.detalle->>'accion' = ANY($2::text[]))
     ), registrados AS (
       SELECT * FROM auditoria
       UNION ALL
       SELECT 'd' || cs.id, cs.id::bigint, cs.created_at, cs.campana_id::bigint, cs.accion,
              CASE WHEN cs.por_superusuario THEN 'superusuario' ELSE 'usuario' END, cs.supervisor_id,
              jsonb_build_object('motivo', cs.motivo)
         FROM campana_supervisores cs
        WHERE cs.accion = ANY($2::text[])
          AND NOT EXISTS (
            SELECT 1 FROM auditoria a
             WHERE a.campana_id = cs.campana_id AND a.tipo = cs.accion AND a.fecha = cs.created_at
               AND a.actor_id IS NOT DISTINCT FROM cs.supervisor_id
               AND (a.actor_tipo = 'superusuario') = cs.por_superusuario
          )
     ), eventos AS (
       SELECT * FROM registrados
       UNION ALL
       SELECT 'c' || c.id, c.id::bigint, NULL::timestamptz, c.id::bigint, 'actual',
              NULL, NULL, '{}'::jsonb
         FROM campanas c
        WHERE (c.supervisor_id IS NOT NULL OR c.supervisado_por_root)
          AND NOT EXISTS (SELECT 1 FROM registrados r WHERE r.campana_id = c.id)
     ), nombres AS (
       SELECT e.clave, e.orden, e.fecha, e.tipo, e.campana_id::text AS campana_id, (c.id IS NOT NULL) AS existe,
              COALESCE(NULLIF(e.detalle->>'nombre', ''), NULLIF(e.detalle->>'campana', ''), c.name,
                       CONCAT('Campaña #', e.campana_id)) AS nombre,
              CASE e.actor_tipo WHEN 'superusuario' THEN 'SuperUsuario' WHEN 'anonimo' THEN 'Sistema'
                   WHEN 'usuario' THEN COALESCE(NULLIF(TRIM(CONCAT_WS(' ', autor.nombre, autor.apellidos)), ''),
                        CASE WHEN e.actor_id IS NULL THEN 'Cuenta no disponible' ELSE 'Usuario #' || e.actor_id END)
              END AS actor,
              COALESCE(NULLIF(e.detalle->>'anterior', ''),
                CASE WHEN e.detalle->>'anteriorPorSuperUsuario' = 'true' THEN 'SuperUsuario'
                     WHEN e.detalle->>'anteriorId' IS NOT NULL THEN COALESCE(
                       NULLIF(TRIM(CONCAT_WS(' ', anterior.nombre, anterior.apellidos)), ''), 'Usuario #' || (e.detalle->>'anteriorId'))
                END) AS anterior,
              CASE WHEN e.tipo IN ('supervision.dejar_campana', 'supervision.retirar_rol') THEN
                     CASE WHEN e.detalle->>'estado' = 'en_revision' THEN 'Sin asignar'
                          WHEN e.detalle->>'estado' IS NOT NULL THEN 'SuperUsuario' END
                   ELSE COALESCE(NULLIF(e.detalle->>'supervisor', ''),
                     CASE WHEN e.detalle->>'supervisorId' IS NOT NULL THEN COALESCE(
                       NULLIF(TRIM(CONCAT_WS(' ', siguiente.nombre, siguiente.apellidos)), ''), 'Usuario #' || (e.detalle->>'supervisorId'))
                     END)
              END AS siguiente,
              CASE WHEN c.supervisado_por_root THEN 'SuperUsuario'
                   WHEN c.supervisor_id IS NOT NULL THEN COALESCE(
                     NULLIF(TRIM(CONCAT_WS(' ', actual.nombre, actual.apellidos)), ''), 'Usuario #' || c.supervisor_id)
                   WHEN c.id IS NOT NULL THEN 'Sin asignar'
              END AS actual,
              COALESCE(NULLIF(e.detalle->>'motivo', ''), NULLIF(e.detalle->>'descripcion', '')) AS motivo
         FROM eventos e
         LEFT JOIN campanas c ON c.id = e.campana_id
         LEFT JOIN usuarios autor ON autor.id = e.actor_id
         LEFT JOIN usuarios anterior ON anterior.id = CASE WHEN e.detalle->>'anteriorId' ~ '^[0-9]{1,10}$'
                                                          THEN (e.detalle->>'anteriorId')::bigint END
         LEFT JOIN usuarios siguiente ON siguiente.id = CASE WHEN e.detalle->>'supervisorId' ~ '^[0-9]{1,10}$'
                                                            THEN (e.detalle->>'supervisorId')::bigint END
         LEFT JOIN usuarios actual ON actual.id = c.supervisor_id
     ), filtrados AS (
       SELECT n.* FROM nombres n
        WHERE ($3::text = '' OR $3 = CASE n.tipo ${GRUPO_SQL} END)
          AND NOT EXISTS (
            SELECT 1 FROM unnest($4::text[]) AS consulta(palabra)
             WHERE strpos(lower(regexp_replace(normalize(CONCAT_WS(' ', n.nombre, n.campana_id, n.actor, n.anterior, n.siguiente, n.actual), NFD),
                           '[\u0300-\u036f]', '', 'g')), consulta.palabra) = 0
          )
     ), totales AS (
       SELECT COUNT(*)::int AS total FROM filtrados
     ), paginados AS (
       SELECT * FROM filtrados ORDER BY fecha DESC NULLS LAST, orden DESC, clave
        LIMIT $5::int
        OFFSET (SELECT (GREATEST(1, LEAST($6::bigint, (total::bigint + $5::int - 1) / $5::int)) - 1) * $5::int FROM totales)
     )
     SELECT f.*, t.total FROM totales t LEFT JOIN paginados f ON TRUE ORDER BY f.fecha DESC NULLS LAST, f.orden DESC, f.clave`,
    [ACCIONES_DE_BITACORA, ACCIONES_DE_DICTAMEN, grupo, q ? q.split(" ") : [], porPagina, pagina],
  );
  const total = rows[0]?.total ?? 0;
  return {
    movimientos: rows.filter((fila): fila is Fila & { clave: string } => fila.clave !== null),
    total,
    pagina: Math.min(pagina, Math.max(1, Math.ceil(total / porPagina))),
  };
}
