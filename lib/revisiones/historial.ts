// Historial del revisor de aportes (2026-12-11, a pedido del usuario: "cuando un revisor de aportes deja de serlo, el
// apartado no desaparece, para que quede un historial de que fue revisor"). Al renunciar o al quitarlo, la fila de
// campana_revisores se borra y, si era su última campaña, también el rol "revisor"; el historial se arma con lo que sí
// queda: la bitácora (revisor.aceptar, revisor.renunciar, revisor.quitar), las filas que el SuperUsuario dejó en
// 'rechazado' al retirarle el rol (retirarComoRevisorDeTodasLasCampanas) y sus decisiones (aportes.first_pass_by_user_id).
// Lo usan el menú lateral (fueRevisorDeAportes) y la pestaña /revisiones/historial (listarHistorialDeRevision).

import { pool } from "@/lib/db";
import { ESTADOS_PUBLICOS } from "@/lib/campanas/visibilidad";

/** Cómo terminó (o sigue) su papel de revisor en una campaña. */
export type SituacionDeRevision = "activa" | "renuncio" | "quitado" | "retirado" | "terminada";

export const SITUACIONES_DE_REVISION: Record<SituacionDeRevision, { etiqueta: string; tono: "ok" | "warn" | "danger" | "default" }> = {
  activa: { etiqueta: "La revisas actualmente", tono: "ok" },
  renuncio: { etiqueta: "Dejaste de revisarla", tono: "warn" },
  quitado: { etiqueta: "Quien la creó te quitó", tono: "default" },
  retirado: { etiqueta: "El SuperUsuario retiró tu rol", tono: "danger" },
  terminada: { etiqueta: "Ya no la revisas", tono: "default" },
};

export type CampanaDelHistorialDeRevision = {
  id: string;
  nombre: string;
  estadoDeCampana: string | null;
  tematica: string | null;
  /** Se puede abrir: en /revisiones/campanas/[id] si la revisa, o en /campanas/[id] si es pública. */
  href: string | null;
  situacion: SituacionDeRevision;
  aceptadaEn: string | null;
  salidaEn: string | null;
  aceptados: number;
  rechazados: number;
};

// $1 = la persona. Una fila por campaña donde fue revisor aceptado o decidió aportes ajenos.
const CAMPANAS_REVISADAS = `
  WITH aceptaciones AS (
    SELECT objetivo_id::bigint AS campana_id, MAX(created_at) AS fecha
      FROM audit_log
     WHERE actor_tipo = 'usuario' AND actor_id = $1 AND accion = 'revisor.aceptar'
       AND objetivo_tipo = 'campana' AND objetivo_id ~ '^[0-9]{1,10}$'
     GROUP BY 1
  ), asignaciones AS (
    SELECT campana_id::bigint, estado, aceptado_en
      FROM campana_revisores
     WHERE usuario_id = $1 AND (estado = 'aceptado' OR (estado = 'rechazado' AND aceptado_en IS NOT NULL))
  ), salidas AS (
    SELECT DISTINCT ON (campana_id) campana_id, fecha, accion
      FROM (
        SELECT (detalle->>'campanaId')::bigint AS campana_id, created_at AS fecha, accion
          FROM audit_log
         WHERE objetivo_tipo = 'usuario' AND objetivo_id = $1::text
           AND accion IN ('revisor.renunciar', 'revisor.quitar')
           AND detalle->>'campanaId' ~ '^[0-9]{1,10}$'
      ) s
     ORDER BY campana_id, fecha DESC
  ), decisiones AS (
    SELECT campaign_id::bigint AS campana_id,
           COUNT(*) FILTER (WHERE status = 'aceptado')::int AS aceptados,
           COUNT(*) FILTER (WHERE status = 'rechazado')::int AS rechazados
      FROM aportes
     WHERE first_pass_by_user_id = $1 AND user_id IS DISTINCT FROM $1 AND status IN ('aceptado', 'rechazado')
     GROUP BY 1
  ), campanas_revisadas AS (
    SELECT campana_id FROM aceptaciones
    UNION SELECT campana_id FROM asignaciones
    UNION SELECT campana_id FROM salidas
    UNION SELECT campana_id FROM decisiones
  )`;

/** ¿Alguna vez fue revisor de aportes? Decide si el menú conserva «Revisor de aportes» sin el rol. */
export async function fueRevisorDeAportes(usuarioId: number | string): Promise<boolean> {
  const { rows } = await pool.query<{ fue: boolean }>(
    `${CAMPANAS_REVISADAS} SELECT EXISTS (SELECT 1 FROM campanas_revisadas) AS fue`,
    [usuarioId],
  );
  return rows[0]?.fue ?? false;
}

export async function listarHistorialDeRevision(usuarioId: number | string): Promise<CampanaDelHistorialDeRevision[]> {
  const { rows } = await pool.query<{
    id: string;
    nombre: string | null;
    estado_de_campana: string | null;
    tematica: string | null;
    asignacion: string | null;
    aceptada_en: Date | null;
    salida_en: Date | null;
    salida: string | null;
    aceptados: number | null;
    rechazados: number | null;
  }>(
    `${CAMPANAS_REVISADAS}
     SELECT r.campana_id::text AS id, c.name AS nombre, c.status AS estado_de_campana,
            COALESCE(NULLIF(BTRIM(c.tematica), ''), NULLIF(BTRIM(c.tag), '')) AS tematica,
            asig.estado AS asignacion,
            COALESCE(asig.aceptado_en, ac.fecha) AS aceptada_en,
            sal.fecha AS salida_en, sal.accion AS salida,
            d.aceptados, d.rechazados
       FROM campanas_revisadas r
       LEFT JOIN campanas c ON c.id = r.campana_id
       LEFT JOIN asignaciones asig ON asig.campana_id = r.campana_id
       LEFT JOIN aceptaciones ac ON ac.campana_id = r.campana_id
       LEFT JOIN salidas sal ON sal.campana_id = r.campana_id
       LEFT JOIN decisiones d ON d.campana_id = r.campana_id
      ORDER BY (asig.estado = 'aceptado') DESC NULLS LAST,
               GREATEST(sal.fecha, asig.aceptado_en, ac.fecha) DESC NULLS LAST, r.campana_id DESC`,
    [usuarioId],
  );

  return rows.map((fila) => {
    const activa = fila.asignacion === "aceptado";
    // Si volvió a aceptarla después de salir, la salida vieja ya no es su situación.
    const situacion: SituacionDeRevision = activa
      ? "activa"
      : fila.asignacion === "rechazado"
        ? "retirado"
        : fila.salida === "revisor.renunciar"
          ? "renuncio"
          : fila.salida === "revisor.quitar"
            ? "quitado"
            : "terminada";
    const publica = ESTADOS_PUBLICOS.some((estado) => estado === fila.estado_de_campana);
    return {
      id: fila.id,
      nombre: fila.nombre || `Campaña #${fila.id}`,
      estadoDeCampana: fila.estado_de_campana,
      tematica: fila.tematica,
      href: activa ? `/revisiones/campanas/${fila.id}` : publica ? `/campanas/${fila.id}` : null,
      situacion,
      aceptadaEn: fila.aceptada_en?.toISOString() ?? null,
      salidaEn: activa ? null : fila.salida_en?.toISOString() ?? null,
      aceptados: fila.aceptados ?? 0,
      rechazados: fila.rechazados ?? 0,
    };
  });
}
