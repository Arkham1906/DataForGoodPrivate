import { pool } from "@/lib/db";
import { camposDelBanner } from "@/lib/campanas/banner-predeterminado";
import type { TipoDeDato } from "@/lib/campanas/sistema-opciones";
import { columnaDeTipos } from "@/lib/campanas/tipos-de-campana";
import { condicionDeVisibilidad, ESTADOS_PUBLICOS } from "@/lib/campanas/visibilidad";
import { busquedaDeLaUrl } from "@/lib/filtros-en-la-url";
import type { SessionUser } from "@/lib/session";
import type { DatosDeTarjetaDeSupervision } from "@/components/supervision/TarjetaDeCampanaDeSupervision";
import { filtrosDelHistorial, type EstadoDelHistorial, type FiltrosDelHistorial } from "./filtros-de-historial";

type CampanaDelHistorial = {
  id: string;
  name: string;
  ficha: DatosDeTarjetaDeSupervision | null;
  aceptadaEn: string | null;
  rechazadaEn: string | null;
  salidaEn: string | null;
  estados: EstadoDelHistorial[];
};

export type PaginaDelHistorialDeSupervision = { campanas: CampanaDelHistorial[]; tematicas: string[]; total: number; totalFiltrado: number; pagina: number };

type FilaDelHistorial = {
  id: string | null;
  nombre: string | null;
  aceptada_en: Date | null;
  rechazada_en: Date | null;
  salida_en: Date | null;
  estados: EstadoDelHistorial[] | null;
  total: number;
  total_filtrado: number;
  tematicas: string[];
  visible: boolean;
  creator_name: string | null;
  tag: string | null;
  tematica: string | null;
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
};

// Los dictámenes pertenecen a quien los emitió. Las salidas se guardan aunque la campaña cambie de supervisor.
const EVENTOS_DEL_SUPERVISOR = `
  SELECT campana_id::bigint AS campana_id, accion AS tipo, created_at AS fecha,
         jsonb_build_object('motivo', motivo, 'notaParaCreador', nota_para_creador, 'campanaRelacionadaId', campana_relacionada_id) AS detalle,
         id::bigint AS evento_id
    FROM campana_supervisores
   WHERE supervisor_id = $1 AND accion IN ('aceptada', 'rechazada', 'reportada')
  UNION ALL
  SELECT al.objetivo_id::bigint,
         CASE WHEN al.accion = 'supervision.dictaminar' THEN al.detalle->>'accion'
              WHEN al.accion IN ('supervision.cambiar', 'supervision.aceptar_invitacion_campana') AND al.detalle->>'anteriorId' = $1::int::text THEN 'supervision.reasignada'
              WHEN al.accion = 'supervision.cambiar' THEN 'supervision.asignar'
              WHEN al.accion = 'supervision.finalizar' AND al.actor_tipo = 'superusuario' THEN 'campana.finalizar'
              ELSE al.accion END,
         al.created_at, al.detalle, al.id
    FROM audit_log al
   WHERE al.objetivo_tipo = 'campana'
     AND al.objetivo_id ~ '^[0-9]{1,10}$'
     AND (
       (al.actor_id = $1 AND al.actor_tipo = 'usuario' AND al.accion IN (
          'supervision.dejar_campana', 'supervision.finalizar', 'supervision.tomar', 'supervision.pausar', 'supervision.reanudar'))
       OR (al.actor_tipo = 'superusuario' AND (
           (al.accion IN ('supervision.asignar', 'supervision.cambiar') AND al.detalle->>'supervisorId' = $1::int::text)
           OR (al.accion IN ('supervision.cambiar', 'supervision.retirar_rol') AND al.detalle->>'anteriorId' = $1::int::text)))
       OR (al.accion = 'supervision.aceptar_invitacion_campana' AND al.actor_tipo = 'usuario'
           AND (al.actor_id = $1 OR al.detalle->>'anteriorId' = $1::int::text))
       OR ((al.accion = 'campana.finalizar' OR (al.accion = 'supervision.finalizar' AND al.actor_tipo = 'superusuario'))
           AND al.detalle->>'supervisorId' = $1::int::text)
       OR (al.actor_id = $1 AND al.actor_tipo = 'usuario' AND al.accion = 'supervision.dictaminar'
           AND al.detalle->>'accion' IN ('aceptada', 'rechazada') AND NOT EXISTS (
             SELECT 1 FROM campana_supervisores cs
              WHERE cs.campana_id::text = al.objetivo_id AND cs.supervisor_id = $1 AND cs.accion = al.detalle->>'accion'
           ))
     )
  UNION ALL
  SELECT id::bigint, CASE WHEN status = 'finalizada' THEN 'finalizada_actual' ELSE 'asignacion_actual' END,
         updated_at, NULL::jsonb, id::bigint
    FROM campanas
   WHERE supervisor_id = $1 AND status IN ('en_revision', 'aceptada', 'activa', 'pausada', 'finalizada')`;

const TIPOS_DE_SALIDA = "('supervision.dejar_campana', 'supervision.reasignada', 'supervision.retirar_rol')";
const TIPOS_DE_CIERRE = "('supervision.finalizar', 'campana.finalizar')";

export async function tieneHistorialDeSupervision(usuarioId: string | number): Promise<boolean> {
  const { rows } = await pool.query<{ existe: boolean }>(
    `SELECT EXISTS (${EVENTOS_DEL_SUPERVISOR}) OR EXISTS (
       SELECT 1 FROM audit_log WHERE actor_tipo = 'usuario' AND actor_id = $1 AND accion = 'supervisor.renunciar'
     ) OR EXISTS (
       -- Desde el 2026-12-11 también quien perdió el rol porque el SuperUsuario se lo retiró.
       SELECT 1 FROM audit_log WHERE accion = 'rol.revocar' AND objetivo_tipo = 'usuario' AND objetivo_id = $1::text
          AND detalle->>'rol' = 'SUPERVISOR'
     ) AS existe`,
    [usuarioId],
  );
  return rows[0]?.existe ?? false;
}

export async function contarHistorialDeSupervision(usuarioId: string | number, soloAbandonadas = false): Promise<number> {
  const { rows } = await pool.query<{ total: number }>(
    `SELECT COUNT(DISTINCT eventos.campana_id)::int AS total FROM (${EVENTOS_DEL_SUPERVISOR}) AS eventos
       LEFT JOIN campanas c ON c.id = eventos.campana_id
      WHERE NOT $2::boolean OR (eventos.tipo IN ${TIPOS_DE_SALIDA} AND c.supervisor_id IS DISTINCT FROM $1)`,
    [usuarioId, soloAbandonadas],
  );
  return rows[0]?.total ?? 0;
}

export async function listarHistorialDeSupervision(usuario: SessionUser, pagina: number, porPagina: number, filtros: FiltrosDelHistorial = filtrosDelHistorial(), soloAbandonadas = false): Promise<PaginaDelHistorialDeSupervision> {
  const q = busquedaDeLaUrl(filtros.q);
  const parametros = [usuario.id, porPagina, pagina, filtros.filtro, q ? q.split(" ") : [], filtros.tematica, soloAbandonadas];
  const visible = await condicionDeVisibilidad(usuario, "c", parametros.length + 1);
  // Se ordena antes de paginar; solo se interpolan expresiones de esta lista fija.
  const fechaDeOrden = soloAbandonadas ? "h.salida_en" : "h.ultimo_evento";
  const ordenSql = {
    "": `${fechaDeOrden} DESC NULLS LAST`,
    antiguas: `${fechaDeOrden} ASC NULLS LAST`,
    nombre_asc: "lower(h.nombre) ASC NULLS LAST",
    nombre_desc: "lower(h.nombre) DESC NULLS LAST",
  }[filtros.orden] ?? `${fechaDeOrden} DESC NULLS LAST`;
  const { rows } = await pool.query<FilaDelHistorial>(
    `WITH eventos AS (${EVENTOS_DEL_SUPERVISOR}),
     historial AS (
       SELECT campana_id, MAX(fecha) AS ultimo_evento,
              MAX(fecha) FILTER (WHERE tipo = 'aceptada') AS aceptada_en,
              MAX(fecha) FILTER (WHERE tipo = 'rechazada') AS rechazada_en,
              MAX(fecha) FILTER (WHERE tipo IN ${TIPOS_DE_SALIDA}) AS salida_en,
              BOOL_OR(tipo IN ${TIPOS_DE_CIERRE} OR detalle->>'estado' = 'finalizada') AS constaba_finalizada
         FROM eventos GROUP BY campana_id
     ), nombres AS (
       SELECT DISTINCT ON (campana_id) campana_id, detalle->>'nombre' AS nombre
         FROM eventos WHERE detalle->>'nombre' IS NOT NULL
        ORDER BY campana_id, fecha DESC, evento_id DESC
     ), clasificadas AS (
       SELECT h.*, COALESCE(c.name, n.nombre, registro.name, CONCAT('Campaña #', h.campana_id)) AS nombre,
              (c.id IS NOT NULL) AS visible, COALESCE(NULLIF(BTRIM(c.tematica), ''), NULLIF(BTRIM(c.tag), '')) AS tema,
              array_remove(ARRAY[
         CASE WHEN registro.supervisor_id = $1 AND registro.status IN ('en_revision', 'aceptada', 'activa', 'pausada') THEN 'supervisadas' END,
         CASE WHEN h.rechazada_en IS NOT NULL THEN 'rechazadas' END,
         CASE WHEN h.salida_en IS NOT NULL THEN 'dejadas' END,
         CASE WHEN h.constaba_finalizada OR (registro.supervisor_id = $1 AND registro.status = 'finalizada') THEN 'finalizadas' END
       ], NULL) AS estados
       FROM historial h
       LEFT JOIN campanas registro ON registro.id = h.campana_id
       LEFT JOIN campanas c ON c.id = h.campana_id AND (${visible.sql})
       LEFT JOIN nombres n ON n.campana_id = h.campana_id
       WHERE NOT $7::boolean OR (h.salida_en IS NOT NULL AND registro.supervisor_id IS DISTINCT FROM $1)
     ), filtradas AS (
       SELECT * FROM clasificadas h
        WHERE ($4::text = '' OR $4::text = ANY(estados))
          AND NOT EXISTS (
            SELECT 1 FROM unnest($5::text[]) AS consulta(palabra)
             WHERE strpos(lower(regexp_replace(normalize(CONCAT(h.nombre, ' #', h.campana_id), NFD), '[\u0300-\u036f]', '', 'g')), consulta.palabra) = 0
          )
          AND ($6::text = '' OR h.tema = $6::text)
     ), totales AS (
       SELECT (SELECT COUNT(*)::int FROM clasificadas) AS total, COUNT(*)::int AS total_filtrado,
              ARRAY(SELECT DISTINCT tema FROM clasificadas WHERE tema IS NOT NULL ORDER BY tema) AS tematicas
         FROM filtradas
     ), pagina AS (
       SELECT * FROM filtradas h ORDER BY ${ordenSql}, h.campana_id DESC
        LIMIT $2::int
        OFFSET (SELECT (GREATEST(1, LEAST($3::bigint, (total_filtrado::bigint + $2::int - 1) / $2::int)) - 1) * $2::int FROM totales)
     )
     SELECT h.campana_id::text AS id, h.nombre, h.aceptada_en, h.rechazada_en, h.salida_en,
            h.estados, t.total, t.total_filtrado, t.tematicas, h.visible,
            c.creator_name, c.tag, c.tematica, c.goal_contributions, c.location_city, c.location_state, c.todo_el_pais,
            c.banner_path, c.banner_scale, c.banner_position_x, c.banner_position_y, c.updated_at, ${columnaDeTipos("c")}
       FROM totales t LEFT JOIN pagina h ON TRUE
       LEFT JOIN campanas c ON c.id = h.campana_id AND h.visible
      ORDER BY ${ordenSql}, h.campana_id DESC`,
    [...parametros, ...visible.params],
  );
  const total = rows[0]?.total ?? 0;
  const totalFiltrado = rows[0]?.total_filtrado ?? 0;
  const campanas = rows.flatMap((fila): CampanaDelHistorial[] => {
    if (fila.id === null) return [];
    const name = fila.nombre || `Campaña #${fila.id}`;
    return [{
      id: fila.id,
      name,
      aceptadaEn: fila.aceptada_en?.toISOString() ?? null,
      rechazadaEn: fila.rechazada_en?.toISOString() ?? null,
      salidaEn: fila.salida_en?.toISOString() ?? null,
      estados: fila.estados ?? [],
      ficha: fila.visible ? {
        id: fila.id,
        name,
        creatorName: fila.creator_name ?? undefined,
        tag: fila.tag ?? undefined,
        tematica: fila.tematica ?? undefined,
        goalContributions: fila.goal_contributions ?? undefined,
        locationCity: fila.location_city ?? undefined,
        locationState: fila.location_state ?? undefined,
        todoElPais: fila.todo_el_pais ?? undefined,
        dataTypes: fila.data_types,
        ...camposDelBanner(fila),
      } : null,
    }];
  });
  return { campanas, tematicas: rows[0]?.tematicas ?? [], total, totalFiltrado, pagina: Math.min(pagina, Math.max(1, Math.ceil(totalFiltrado / porPagina))) };
}

export type RegistroHistoricoDeSupervision = {
  nombre: string;
  publica: boolean;
  aceptadaEn: string | null;
  mensaje: string | null;
  movimientos: { tipo: string; fecha: string; motivo: string | null }[];
};

export async function obtenerRegistroHistoricoDeSupervision(usuarioId: string | number, campanaId: string): Promise<RegistroHistoricoDeSupervision | null> {
  const { rows: [fila] } = await pool.query<{
    nombre: string | null;
    estado: string | null;
    aceptada_en: Date | null;
    mensaje: string | null;
    movimientos: RegistroHistoricoDeSupervision["movimientos"];
  }>(
    `WITH eventos AS (
       SELECT tipo, fecha, detalle, evento_id FROM (${EVENTOS_DEL_SUPERVISOR}) AS anteriores WHERE campana_id = $2::bigint
     )
     SELECT COALESCE(n.nombre, c.name) AS nombre, c.status AS estado, a.fecha AS aceptada_en,
            a.detalle->>'notaParaCreador' AS mensaje,
            (SELECT COALESCE(jsonb_agg(jsonb_build_object('tipo', tipo, 'fecha', fecha,
                      'motivo', CASE WHEN tipo = 'aceptada' THEN detalle->>'notaParaCreador' ELSE detalle->>'motivo' END)
                      ORDER BY fecha DESC, evento_id DESC), '[]'::jsonb)
               FROM eventos e WHERE e.tipo <> 'asignacion_actual' AND (e.tipo <> 'finalizada_actual' OR NOT EXISTS (
                 SELECT 1 FROM eventos anterior WHERE anterior.tipo IN ${TIPOS_DE_CIERRE} OR anterior.detalle->>'estado' = 'finalizada'
               ))) AS movimientos
       FROM (SELECT 1 FROM eventos LIMIT 1) AS registro
       LEFT JOIN campanas c ON c.id = $2::bigint
       LEFT JOIN LATERAL (SELECT fecha, detalle FROM eventos WHERE tipo = 'aceptada' ORDER BY fecha DESC, evento_id DESC LIMIT 1) a ON TRUE
       LEFT JOIN LATERAL (SELECT detalle->>'nombre' AS nombre FROM eventos WHERE detalle->>'nombre' IS NOT NULL ORDER BY fecha DESC, evento_id DESC LIMIT 1) n ON TRUE`,
    [usuarioId, campanaId],
  );
  if (!fila) return null;
  return {
    nombre: fila.nombre || `Campaña #${campanaId}`,
    publica: ESTADOS_PUBLICOS.some((estado) => estado === fila.estado),
    aceptadaEn: fila.aceptada_en?.toISOString() ?? null,
    mensaje: fila.mensaje,
    movimientos: fila.movimientos,
  };
}
