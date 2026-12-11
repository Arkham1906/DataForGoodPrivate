import type { PoolClient } from "pg";
import { registrarAuditoria } from "@/lib/auditoria";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";
import { pool } from "@/lib/db";
import { difundirNotificacion, guardarNotificacion, notificar, type NuevaNotificacion } from "@/lib/notificaciones/notificaciones";
import { validarSupervisor } from "./asignacion";

export type EstadoDeInvitacionDeCampana = "invitado" | "aceptado" | "rechazado" | "cancelado";

export type InvitacionDeCampana = {
  usuarioId: number;
  nombre: string;
  estado: EstadoDeInvitacionDeCampana;
};

export async function listarInvitacionesDeCampana(campanaId: string): Promise<InvitacionDeCampana[]> {
  const { rows } = await pool.query<InvitacionDeCampana>(
    `SELECT i.usuario_id AS "usuarioId", COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.nombre, u.apellidos)), ''), 'Supervisor') AS nombre, i.estado
       FROM (
         SELECT DISTINCT ON (usuario_id) usuario_id, estado, id
           FROM invitaciones_supervision_campana WHERE campana_id = $1 ORDER BY usuario_id, id DESC
       ) i JOIN usuarios u ON u.id = i.usuario_id
       ORDER BY i.id DESC`,
    [campanaId],
  );
  return rows;
}

type CampanaBloqueada = {
  id: number;
  name: string;
  tematica: string;
  status: string;
  creator_id: number | null;
  supervisor_id: number | null;
  supervisado_por_root: boolean;
};

async function bloquearCampana(client: PoolClient, id: string | number) {
  const { rows: [campana] } = await client.query<CampanaBloqueada>(
    `SELECT id, name, COALESCE(NULLIF(tematica, ''), tag, '') AS tematica, status,
            creator_id, supervisor_id, supervisado_por_root FROM campanas WHERE id = $1 FOR UPDATE`,
    [id],
  );
  return campana;
}

function errorDeCampana(campana: CampanaBloqueada, usuarioId: number): string | null {
  if (campana.creator_id === usuarioId) return "Quien creó la campaña no puede supervisarla.";
  if (campana.supervisor_id === usuarioId) return "Esa persona ya supervisa la campaña.";
  if (campana.status !== "en_revision" && !campana.supervisado_por_root && campana.supervisor_id === null) {
    return "Esta campaña no está disponible para ofrecer su supervisión.";
  }
  return null;
}

export async function invitarASupervisarCampana(campanaId: string, supervisorId: number, motivoEntrada: string) {
  const motivo = motivoEntrada.trim();
  if (motivo.length > MAXIMO_MOTIVO_DE_SUPERVISION) return { ok: false as const, error: `El motivo admite hasta ${MAXIMO_MOTIVO_DE_SUPERVISION} caracteres.` };

  const client = await pool.connect();
  let aviso: { n: NuevaNotificacion; id: number; destinatario: string };
  try {
    await client.query("BEGIN");
    const campana = await bloquearCampana(client, campanaId);
    const error = campana ? errorDeCampana(campana, supervisorId) : "No se encontró la campaña.";
    if (!campana || error) {
      await client.query("ROLLBACK");
      return { ok: false as const, error: error ?? "No se encontró la campaña." };
    }
    if ((campana.supervisor_id !== null || campana.supervisado_por_root) && !motivo) {
      await client.query("ROLLBACK");
      return { ok: false as const, error: "Escribe el motivo del cambio de supervisión." };
    }
    const supervisor = await validarSupervisor(supervisorId, campana.tematica, client);
    if (!supervisor.ok) {
      await client.query("ROLLBACK");
      return supervisor;
    }
    const { rows: [invitacion] } = await client.query<{ id: number }>(
      `INSERT INTO invitaciones_supervision_campana (campana_id, usuario_id, motivo) VALUES ($1, $2, $3)
       ON CONFLICT (campana_id, usuario_id) WHERE estado = 'invitado' DO NOTHING RETURNING id`,
      [campanaId, supervisorId, motivo || null],
    );
    if (!invitacion) {
      await client.query("ROLLBACK");
      return { ok: false as const, error: "Este supervisor ya tiene una invitación pendiente para la campaña." };
    }
    const n: NuevaNotificacion = {
      usuarioId: supervisorId, campanaId, tipo: "invitacion_supervision_campana",
      titulo: "Te invitan a supervisar una campaña",
      mensaje: `El SuperUsuario te invita a supervisar «${campana.name}».${motivo ? ` Motivo: ${motivo}` : ""}`,
      metadata: { invitacionId: invitacion.id },
    };
    aviso = { n, id: await guardarNotificacion(n, client), destinatario: supervisor.nombre };
    await registrarAuditoria({
      actor: { tipo: "superusuario" }, accion: "supervision.invitar_campana", objetivo: { tipo: "campana", id: campanaId },
      detalle: { nombre: campana.name, supervisorId, invitacionId: invitacion.id, motivo },
    }, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  difundirNotificacion(aviso.n, aviso.id);
  return { ok: true as const, mensaje: `Se envió la invitación a ${aviso.destinatario}.` };
}

/**
 * Retira una invitación a supervisar la campaña que aún no se responde (2026-12-11, a pedido del usuario: antes no
 * había forma de cancelarla). Su notificación queda como cerrada, igual que cuando la campaña cambia de supervisor.
 */
export async function cancelarInvitacionDeCampana(campanaId: string, supervisorId: number) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: [invitacion] } = await client.query<{ id: number; nombre: string; campana: string }>(
      `UPDATE invitaciones_supervision_campana i SET estado = 'cancelado', respondido_en = NOW()
         FROM campanas c, usuarios u
        WHERE i.campana_id = $1 AND i.usuario_id = $2 AND i.estado = 'invitado' AND c.id = i.campana_id AND u.id = i.usuario_id
        RETURNING i.id, COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.nombre, u.apellidos)), ''), 'el supervisor') AS nombre, c.name AS campana`,
      [campanaId, supervisorId],
    );
    if (!invitacion) {
      await client.query("ROLLBACK");
      return { ok: false as const, error: "Esa invitación ya no está pendiente: quizá la acaban de responder." };
    }
    await client.query(
      `UPDATE notificaciones SET titulo = 'Invitación de supervisión cerrada',
              mensaje = 'La invitación para supervisar «' || $3 || '» ya no está disponible.'
        WHERE usuario_id = $1 AND tipo = 'invitacion_supervision_campana' AND metadata->>'invitacionId' = $2::text`,
      [supervisorId, invitacion.id, invitacion.campana],
    );
    await registrarAuditoria({
      actor: { tipo: "superusuario" }, accion: "supervision.cancelar_invitacion_campana", objetivo: { tipo: "campana", id: campanaId },
      detalle: { nombre: invitacion.campana, supervisorId, invitacionId: invitacion.id },
    }, client);
    await client.query("COMMIT");
    return { ok: true as const, mensaje: `Se canceló la invitación de ${invitacion.nombre}.` };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

type ResultadoDeRespuesta = { ok: true; href?: string } | { ok: false; status: 404 | 409; error: string };

export async function responderInvitacionDeCampana(id: string, usuarioId: number, aceptar: boolean): Promise<ResultadoDeRespuesta> {
  const client = await pool.connect();
  let campana: CampanaBloqueada;
  let motivo: string | null;
  let href: string | undefined;
  try {
    await client.query("BEGIN");
    const { rows: [aviso] } = await client.query<{ campana_id: number; invitacion_id: string }>(
      `SELECT campana_id, metadata->>'invitacionId' AS invitacion_id FROM notificaciones
       WHERE id = $1 AND usuario_id = $2 AND tipo = 'invitacion_supervision_campana'`,
      [id, usuarioId],
    );
    if (!aviso) {
      await client.query("ROLLBACK");
      return { ok: false, status: 404, error: "Invitación no encontrada." };
    }
    if (aceptar) {
      const rol = await client.query("SELECT 1 FROM usuario_roles WHERE usuario_id = $1 AND rol = 'supervisor' FOR KEY SHARE", [usuarioId]);
      if (!rol.rowCount) {
        await client.query("ROLLBACK");
        return { ok: false, status: 409, error: "Necesitas el rol de supervisor para aceptar la invitación." };
      }
    }
    campana = await bloquearCampana(client, aviso.campana_id);
    if (!campana) {
      await client.query("ROLLBACK");
      return { ok: false, status: 404, error: "La campaña ya no está disponible." };
    }
    const { rows: [invitacion] } = await client.query<{ id: number; motivo: string | null }>(
      `UPDATE invitaciones_supervision_campana SET estado = $4, respondido_en = NOW()
       WHERE id::text = $1 AND usuario_id = $2 AND campana_id = $3 AND estado = 'invitado' RETURNING id, motivo`,
      [aviso.invitacion_id, usuarioId, campana.id, aceptar ? "aceptado" : "rechazado"],
    );
    if (!invitacion) {
      await client.query("ROLLBACK");
      return { ok: false, status: 409, error: "La invitación ya no está disponible." };
    }
    motivo = invitacion.motivo;
    if (aceptar) {
      const elegible = await validarSupervisor(usuarioId, campana.tematica, client);
      const error = errorDeCampana(campana, usuarioId) ?? (elegible.ok ? null : elegible.error);
      if (error) {
        await client.query("ROLLBACK");
        return { ok: false, status: 409, error };
      }
      await client.query("UPDATE campanas SET supervisor_id = $2, supervisado_por_root = false, updated_at = NOW() WHERE id = $1", [campana.id, usuarioId]);
      href = `/supervision/${campana.id}`;
    }
    await client.query(
      `UPDATE notificaciones SET leida_en = COALESCE(leida_en, NOW()), mensaje = $2,
              metadata = CASE WHEN $3::text IS NULL THEN metadata ELSE metadata || jsonb_build_object('enlace', $3::text) END
       WHERE id = $1`,
      [id, aceptar ? `Aceptaste supervisar «${campana.name}».` : `Rechazaste la invitación para supervisar «${campana.name}».`, href ?? null],
    );
    await registrarAuditoria({
      actor: { tipo: "usuario", id: usuarioId },
      accion: aceptar ? "supervision.aceptar_invitacion_campana" : "supervision.rechazar_invitacion_campana",
      objetivo: { tipo: "campana", id: campana.id },
      detalle: {
        nombre: campana.name, invitacionId: invitacion.id, supervisorId: usuarioId, anteriorId: campana.supervisor_id,
        anteriorPorSuperUsuario: campana.supervisado_por_root, estado: campana.status, motivo,
      },
    }, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  if (aceptar && campana.supervisor_id !== null) {
    await notificar({
      usuarioId: campana.supervisor_id, campanaId: campana.id, tipo: "supervision_cambiada",
      titulo: "Ya no supervisas una campaña",
      mensaje: `Otro supervisor aceptó hacerse cargo de «${campana.name}».${motivo ? ` Motivo: ${motivo}` : ""}`,
    });
  }
  return { ok: true, href };
}
