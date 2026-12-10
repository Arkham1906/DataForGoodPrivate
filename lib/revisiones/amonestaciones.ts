import { pool } from "@/lib/db";
import type { EstadoDeReporte } from "@/lib/reportes/motivos";

type Amonestacion = {
  id: string;
  tipo: "reporte" | "marca";
  aporte_id: number | null;
  campana: string | null;
  motivo: string | null;
  descripcion: string | null;
  estado: EstadoDeReporte | null;
  fecha: Date;
  puede_abrir: boolean;
};

const HISTORIAL_DEL_REVISOR = `WITH historial AS (
       SELECT r.id::text AS id, 'reporte' AS tipo, r.aporte_id, r.campana_id,
              r.motivo, r.descripcion, r.estado, r.created_at AS fecha
         FROM reportes r
        WHERE r.tipo = 'aporte' AND r.origen = 'supervision' AND r.reportado_por = $1
       UNION ALL
       SELECT l.id::text, 'marca', l.objetivo_id::integer, (l.detalle->>'campanaId')::integer,
              'Contenido inapropiado', NULL, NULL, l.created_at
         FROM audit_log l
        WHERE l.actor_tipo = 'usuario' AND l.actor_id = $1
          AND l.accion = 'aporte.inapropiado' AND l.objetivo_tipo = 'aporte'
     )`;

const AMONESTACIONES_DEL_REVISOR = `FROM historial h
       LEFT JOIN campanas c ON c.id = h.campana_id`;
const EXCLUIR_CAMPANAS_PROPIAS = "c.creator_id IS DISTINCT FROM $1";

export async function contarAmonestacionesDelRevisor(usuarioId: string | number): Promise<number> {
  const { rows: [fila] } = await pool.query<{ total: number }>(
    `${HISTORIAL_DEL_REVISOR}
     SELECT COUNT(*)::int AS total ${AMONESTACIONES_DEL_REVISOR} WHERE ${EXCLUIR_CAMPANAS_PROPIAS}`,
    [usuarioId],
  );
  return fila.total;
}

export async function listarAmonestacionesDelRevisor(usuarioId: string | number): Promise<Amonestacion[]> {
  const { rows } = await pool.query<Amonestacion>(
    `${HISTORIAL_DEL_REVISOR}
     SELECT h.*, c.name AS campana, a.id IS NOT NULL AND EXISTS (
              SELECT 1 FROM campana_revisores cr
               WHERE cr.campana_id = h.campana_id AND cr.usuario_id = $1 AND cr.estado = 'aceptado'
            ) AS puede_abrir
       ${AMONESTACIONES_DEL_REVISOR}
       LEFT JOIN aportes a ON a.id = h.aporte_id AND a.campaign_id = h.campana_id
      WHERE ${EXCLUIR_CAMPANAS_PROPIAS}
      ORDER BY h.fecha DESC, h.tipo, h.id::bigint DESC`,
    [usuarioId],
  );
  return rows;
}
