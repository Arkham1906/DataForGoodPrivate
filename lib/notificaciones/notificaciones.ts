// Notificaciones de los usuarios: crearlas (notificar) y leerlas o marcarlas (bandeja).
// Las crean los eventos de aportes, campañas, roles y sanciones; las leen GET /api/notificaciones,
// la campana (components/layout/NotificationsBell) y la página /notificaciones. Cada una se manda
// también como push a los teléfonos o navegadores donde la persona activó los avisos (push.ts)
// y en vivo a sus pestañas abiertas (lib/en-vivo.ts → GET /api/eventos).

import { pool } from "@/lib/db";
import type { PoolClient } from "pg";
import { DIAS_PARA_NOTIFICACION_VIEJA, enlaceDeInvitacionDeRevisor, type Notificacion, type PaginaDeNotificaciones, type TipoDeNotificacion } from "./tipos";
import { enviarPush } from "./push";
import { publicarAviso } from "@/lib/en-vivo";
import { sqlTieneSupervisorActivo } from "@/lib/reportes/alcance";
import { grupoDeAviso, leerAvisosDeProgreso } from "@/lib/usuarios/preferencias-opciones";

/** Avisos que se apagan con la preferencia "Aportes" (usuario_preferencias.avisos_aportes). */
const TIPOS_DE_APORTES: ReadonlySet<TipoDeNotificacion> = new Set([
  "aporte_aceptado",
  "aporte_rechazado",
  "aporte_restituido",
  // Los de racha pasaron a «Avisos de tu progreso → Racha» (2026-12-06, RF-GAM-61): ver grupoDeAviso.
  "datos_publicados_aporte",
]);

// Un reporte_nuevo de aporte solo sigue visible para el supervisor asignado a la campaña, o para todos si la
// campaña se quedó sin supervisor activo (lib/reportes/alcance.ts).
const CONDICION_DE_REPORTE_DE_APORTE_VISIBLE = `(n.tipo <> 'reporte_nuevo'
  OR (c.supervisor_id = n.usuario_id AND ${sqlTieneSupervisorActivo("c")}))`;

/**
 * Las que llegan aunque la persona apague "Notificaciones" (usuario_preferencias.notificaciones_activas, 2026-10-19):
 * cambian lo que puede hacer en su cuenta; la invitación de revisor lleva al detalle de la campaña.
 */
export const NOTIFICACIONES_ESENCIALES: ReadonlySet<TipoDeNotificacion> = new Set([
  "rol_asignado",
  "rol_revocado",
  "sancion_aplicada",
  "sancion_restaurada",
  "apelacion_aceptada",
  "apelacion_rechazada",
  // La respuesta a un ticket de supervisión (2026-11-24): es parte del trabajo del supervisor.
  "ticket_aprobado",
  "ticket_rechazado",
  // El SuperUsuario le asignó una campaña para supervisar (2026-11-30): también es trabajo del supervisor.
  "campana_asignada",
  // Y que se la pasó a otro supervisor (2026-12-09): deja de ser su trabajo, con el motivo.
  "supervision_cambiada",
  "campana_baneo",
  "campana_desbaneo",
  "invitacion_revisor",
  // Invitación del SuperUsuario a supervisar (2026-12-09): como la de revisor, solo se responde desde la notificación.
  "invitacion_supervisor",
  "invitacion_supervision_campana",
  // Una invitación o un cambio de responsable afecta la gestión de una campaña.
  "invitacion_campana_custodia",
  "campana_gestion_asignada",
  "campana_gestion_transferida",
  "revisor_quitado",
  // Rechazar una organización la quita del perfil o de la campaña (2026-11-29): la persona debe saberlo y por qué.
  "organizacion_rechazada",
  // El SuperUsuario borró su aporte (2026-12-14): ya no lo va a encontrar y debe saber por qué.
  "aporte_eliminado",
]);

export type NuevaNotificacion = {
  usuarioId: number | string;
  tipo: TipoDeNotificacion;
  titulo: string;
  mensaje: string;
  campanaId?: number | string | null;
  /** Ruta de la app (sin basePath) a la que lleva al abrirla. */
  enlace?: string | null;
  metadata?: Record<string, unknown>;
};

export async function guardarNotificacion(n: NuevaNotificacion, client: Pick<PoolClient, "query"> = pool): Promise<number> {
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje, campana_id, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb) RETURNING id`,
    [n.usuarioId, n.tipo, n.titulo.slice(0, 180), n.mensaje, n.campanaId ?? null,
      JSON.stringify({ ...n.metadata, ...(n.enlace ? { enlace: n.enlace } : {}) })],
  );
  return rows[0].id;
}

export function difundirNotificacion(n: NuevaNotificacion, id: number): void {
  publicarAviso(n.usuarioId, { tipo: n.tipo });
  void enviarPush(n.usuarioId, { id: String(id), titulo: n.titulo, mensaje: n.mensaje, enlace: n.enlace });
}

/**
 * Guarda una notificación y la manda como push. Nunca lanza: avisar es secundario y no debe
 * tumbar la acción que la originó (que para entonces ya se completó). Llámala después del
 * COMMIT, no dentro de la transacción. El push no se espera: sale en segundo plano.
 */
export async function notificar(n: NuevaNotificacion): Promise<void> {
  try {
    // Preferencias de /cuenta: "Notificaciones" apagado no deja pasar nada salvo las esenciales;
    // "Aportes" apagado, no se avisa del estado de sus aportes; y cada grupo de «Avisos de tu progreso» apaga los suyos
    // (RF-GAM-61, 2026-12-06).
    if (!NOTIFICACIONES_ESENCIALES.has(n.tipo)) {
      const { rows } = await pool.query<{ todas: boolean; aportes: boolean; progreso: unknown }>(
        `SELECT notificaciones_activas AS todas, avisos_aportes AS aportes, avisos_gamificacion AS progreso
           FROM usuario_preferencias WHERE usuario_id = $1`,
        [n.usuarioId],
      );
      if (rows[0] && !rows[0].todas) return;
      if (rows[0] && TIPOS_DE_APORTES.has(n.tipo) && !rows[0].aportes) return;
      const grupo = grupoDeAviso(n.tipo);
      if (rows[0] && grupo && !leerAvisosDeProgreso(rows[0].progreso)[grupo]) return;
    }
    difundirNotificacion(n, await guardarNotificacion(n));
  } catch (error) {
    console.error(`Error creando la notificación ${n.tipo} para el usuario ${n.usuarioId}`, error);
  }
}

export type FiltroDeNotificaciones = "todas" | "no-leidas";

/**
 * Condición SQL (alias `n`): es una invitación todavía sin responder, de revisor (campana_revisores) o, desde el
 * 2026-12-09, a supervisar (invitaciones_supervisor, con su id en metadata.invitacionId), y una campaña en custodia.
 * No se borran: la
 * notificación permite llegar a la invitación y responderla.
 */
const INVITACION_PENDIENTE = `((n.tipo = 'invitacion_revisor' AND EXISTS (
      SELECT 1 FROM campana_revisores cr
      WHERE cr.campana_id = n.campana_id AND cr.usuario_id = n.usuario_id AND cr.estado = 'invitado'))
    OR (n.tipo = 'invitacion_supervisor' AND EXISTS (
      SELECT 1 FROM invitaciones_supervisor isup
      WHERE isup.id::text = n.metadata->>'invitacionId' AND isup.usuario_id = n.usuario_id AND isup.estado = 'invitado'))
    OR (n.tipo = 'invitacion_supervision_campana' AND EXISTS (
      SELECT 1 FROM invitaciones_supervision_campana i
      WHERE i.id::text = n.metadata->>'invitacionId' AND i.campana_id = n.campana_id
        AND i.usuario_id = n.usuario_id AND i.estado = 'invitado'))
    OR (n.tipo = 'invitacion_campana_custodia' AND EXISTS (
      SELECT 1 FROM invitaciones_campana_custodia i
      WHERE i.id::text = n.metadata->>'invitacionId' AND i.campana_id = n.campana_id
        AND i.usuario_id = n.usuario_id AND i.estado = 'invitado')))` ;

/** Valor de `?invitacion=` de /notificaciones para la invitación global a supervisar. */
export const INVITACION_A_SUPERVISAR = "supervisor";

/**
 * Las que borra "Limpiar" (alias `n`; `dias` es el parámetro con DIAS_PARA_NOTIFICACION_VIEJA):
 * leídas o más viejas que esos días, salvo una invitación sin responder (como en borrarNotificacion).
 */
function condicionLimpiable(dias: string): string {
  return `(n.leida_en IS NOT NULL OR n.created_at < NOW() - make_interval(days => ${dias}::int))
    AND NOT ${INVITACION_PENDIENTE}`;
}

/** Filtro de `?invitacion=` (alias `n`): invitación por campaña, de supervisor o de gestión en custodia. */
function condicionDeInvitacion(param: string): string {
  return `(${param}::text IS NULL
    OR (n.tipo = 'invitacion_revisor' AND n.campana_id::text = ${param})
    OR (${param} = '${INVITACION_A_SUPERVISAR}' AND n.tipo = 'invitacion_supervisor')
    OR (n.tipo = 'invitacion_campana_custodia'
        AND n.campana_id::text = substring(${param} from 10)
        AND ${param} LIKE 'custodia-%'))`;
}

/** Página de notificaciones de un usuario, de la más nueva a la más vieja. */
export async function listarNotificaciones(
  usuarioId: number | string,
  { pagina = 1, porPagina = 20, filtro = "todas", campanaDeInvitacion = null }: {
    pagina?: number;
    porPagina?: number;
    filtro?: FiltroDeNotificaciones;
    campanaDeInvitacion?: string | null;
  } = {},
): Promise<PaginaDeNotificaciones> {
  const soloNoLeidas = filtro === "no-leidas";
  const [filas, conteo] = await Promise.all([
    pool.query(
      `SELECT n.id, n.tipo, n.titulo, n.mensaje, n.campana_id, n.metadata, n.leida_en, n.created_at,
              c.name AS campana_nombre, ${INVITACION_PENDIENTE} AS invitacion_pendiente,
              relacionada.id AS relacionada_abrible_id
        FROM notificaciones n
        LEFT JOIN campanas c ON c.id = n.campana_id
        LEFT JOIN campanas relacionada ON relacionada.id::text = n.metadata->>'campanaRelacionadaId'
          AND (relacionada.status IN ('activa', 'pausada', 'finalizada') OR relacionada.creator_id = n.usuario_id)
        WHERE n.usuario_id = $1 AND ${CONDICION_DE_REPORTE_DE_APORTE_VISIBLE}
          AND ($2::boolean IS FALSE OR n.leida_en IS NULL)
          AND ${condicionDeInvitacion("$5")}
        ORDER BY n.created_at DESC, n.id DESC
        LIMIT $3 OFFSET $4`,
      [usuarioId, soloNoLeidas, porPagina, (pagina - 1) * porPagina, campanaDeInvitacion],
    ),
    pool.query<{ total: number; no_leidas: number; limpiables: number }>(
      `SELECT COUNT(*) FILTER (WHERE ($2::boolean IS FALSE OR n.leida_en IS NULL)
                AND ${condicionDeInvitacion("$4")})::int AS total,
              COUNT(*) FILTER (WHERE n.leida_en IS NULL)::int AS no_leidas,
              COUNT(*) FILTER (WHERE ${condicionLimpiable("$3")})::int AS limpiables
        FROM notificaciones n
        LEFT JOIN campanas c ON c.id = n.campana_id
        WHERE n.usuario_id = $1 AND ${CONDICION_DE_REPORTE_DE_APORTE_VISIBLE}`,
      [usuarioId, soloNoLeidas, DIAS_PARA_NOTIFICACION_VIEJA, campanaDeInvitacion],
    ),
  ]);

  return {
    data: filas.rows.map(mapearNotificacion),
    noLeidas: conteo.rows[0].no_leidas,
    limpiables: conteo.rows[0].limpiables,
    total: conteo.rows[0].total,
    pagina,
    porPagina,
  };
}

function mapearNotificacion(row: Record<string, unknown>): Notificacion {
  const metadata = (row.metadata ?? {}) as Record<string, unknown>;
  const campaignId = row.campana_id != null ? String(row.campana_id) : null;
  return {
    id: String(row.id),
    type: String(row.tipo),
    title: String(row.titulo),
    message: String(row.mensaje),
    campaignId,
    campaignName: row.campana_nombre ? String(row.campana_nombre) : null,
    href: row.tipo === "invitacion_revisor" && row.invitacion_pendiente === true && campaignId
      ? enlaceDeInvitacionDeRevisor(campaignId)
      : row.tipo === "invitacion_campana_custodia" && row.invitacion_pendiente === true && campaignId
        ? `/notificaciones?invitacion=custodia-${campaignId}`
      : typeof metadata.enlace === "string" && metadata.enlace.startsWith("/") ? metadata.enlace : null,
    relatedCampaignHref: row.relacionada_abrible_id ? `/campanas/${row.relacionada_abrible_id}` : null,
    invitationPending: row.invitacion_pendiente === true,
    readAt: row.leida_en ? new Date(String(row.leida_en)).toISOString() : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

/** Marca una notificación como leída o no leída. false si no existe o no es de esa persona. */
export async function marcarNotificacion(id: number | string, usuarioId: number | string, leida: boolean): Promise<boolean> {
  const result = await pool.query(
    `UPDATE notificaciones SET leida_en = CASE WHEN $3 THEN COALESCE(leida_en, NOW()) ELSE NULL END
      WHERE id = $1 AND usuario_id = $2`,
    [id, usuarioId, leida],
  );
  return (result.rowCount ?? 0) > 0;
}

/** Marca como leídas todas las notificaciones de la persona. Devuelve cuántas cambiaron. */
export async function marcarTodasComoLeidas(usuarioId: number | string): Promise<number> {
  const result = await pool.query(
    `UPDATE notificaciones SET leida_en = NOW() WHERE usuario_id = $1 AND leida_en IS NULL`,
    [usuarioId],
  );
  return result.rowCount ?? 0;
}

/**
 * Borra una notificación de la persona. Una invitación sin responder (de revisor o a supervisar) no se borra:
 * es el único lugar desde donde se responde.
 */
export async function borrarNotificacion(
  id: number | string,
  usuarioId: number | string,
): Promise<"borrada" | "no-existe" | "invitacion-pendiente"> {
  const result = await pool.query(
    `DELETE FROM notificaciones n
      WHERE n.id = $1 AND n.usuario_id = $2 AND NOT ${INVITACION_PENDIENTE}`,
    [id, usuarioId],
  );
  if ((result.rowCount ?? 0) > 0) return "borrada";
  const existe = await pool.query(`SELECT 1 FROM notificaciones WHERE id = $1 AND usuario_id = $2`, [id, usuarioId]);
  return existe.rowCount ? "invitacion-pendiente" : "no-existe";
}

/** "Limpiar" de /notificaciones: borra las leídas y las viejas de la persona (condicionLimpiable). Devuelve cuántas borró. */
export async function limpiarNotificaciones(usuarioId: number | string): Promise<number> {
  const result = await pool.query(
    `DELETE FROM notificaciones n WHERE n.usuario_id = $1 AND ${condicionLimpiable("$2")}`,
    [usuarioId, DIAS_PARA_NOTIFICACION_VIEJA],
  );
  return result.rowCount ?? 0;
}
