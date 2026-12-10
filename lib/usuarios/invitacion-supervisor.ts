// Invitación a supervisar (2026-12-09, a pedido del usuario: "agregar la opción de invitar a supervisar en vez de
// obligarlo"). El SuperUsuario puede dar el rol de Supervisor directo ("Asignar", lib/usuarios/acciones-usuarios.ts)
// o invitar: a la persona le llega la notificación `invitacion_supervisor` con Aceptar y Rechazar (como la de
// revisor) y, si acepta, recibe el rol. Tabla invitaciones_supervisor (lib/db-schema.ts): una pendiente por persona.
//   - invitar(): la crea y manda la notificación (esencial: llega aunque apague las notificaciones).
//   - cancelarPendiente(): el SuperUsuario la retira, o le dio el rol con "Asignar"; se borra la notificación.
//   - responder(): la persona acepta (rol en la misma transacción) o rechaza (se borra la notificación).
// Las server actions del panel y POST /api/notificaciones/[id]/{aceptar,rechazar} registran la bitácora.

import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { agregarRol } from "@/lib/usuarios/tabla-roles";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { SQL_SANCION_BLOQUEANTE } from "@/lib/sanciones";

export type EstadoDeInvitacionDeSupervisor = "invitado" | "aceptado" | "rechazado" | "cancelado";

/** La última invitación de la persona, para el panel. */
export type InvitacionDeSupervisor = {
  id: number;
  estado: EstadoDeInvitacionDeSupervisor;
  invitadoEn: Date;
  respondidoEn: Date | null;
};

export async function ultimaInvitacionDeSupervisor(usuarioId: number): Promise<InvitacionDeSupervisor | null> {
  const { rows } = await pool.query<{ id: number; estado: EstadoDeInvitacionDeSupervisor; invitado_en: Date; respondido_en: Date | null }>(
    `SELECT id, estado, invitado_en, respondido_en FROM invitaciones_supervisor
      WHERE usuario_id = $1 ORDER BY invitado_en DESC, id DESC LIMIT 1`,
    [usuarioId],
  );
  const fila = rows[0];
  return fila ? { id: fila.id, estado: fila.estado, invitadoEn: fila.invitado_en, respondidoEn: fila.respondido_en } : null;
}

export type ResultadoDeInvitar =
  | { ok: true; invitacionId: number }
  | { ok: false; error: string };

/** Crea la invitación y avisa a la persona. No la crea si ya es supervisor o si ya tiene una pendiente. */
export async function invitar(usuarioId: number): Promise<ResultadoDeInvitar> {
  const { rows } = await pool.query<{ es_supervisor: boolean; bloqueada: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM usuario_roles WHERE usuario_id = u.id AND rol = 'supervisor') AS es_supervisor,
            ${SQL_SANCION_BLOQUEANTE} AS bloqueada
       FROM usuarios u WHERE u.id = $1`,
    [usuarioId],
  );
  const usuario = rows[0];
  if (!usuario) return { ok: false, error: "El usuario no existe." };
  if (usuario.es_supervisor) return { ok: false, error: "Ya es supervisor." };
  if (usuario.bloqueada) {
    return { ok: false, error: "La cuenta está suspendida o baneada: no podría entrar a responder la invitación." };
  }

  const nueva = await pool.query<{ id: number }>(
    `INSERT INTO invitaciones_supervisor (usuario_id) VALUES ($1)
     ON CONFLICT (usuario_id) WHERE estado = 'invitado' DO NOTHING
     RETURNING id`,
    [usuarioId],
  );
  if (nueva.rowCount === 0) return { ok: false, error: "Ya tiene una invitación pendiente." };
  const invitacionId = nueva.rows[0].id;

  await notificar({
    usuarioId,
    tipo: "invitacion_supervisor",
    titulo: "Te invitan a ser supervisor",
    mensaje:
      "La administración te invita a supervisar: tomarías campañas en revisión para aceptarlas o rechazarlas, " +
      "moderarías reportes y podrías sancionar. Acepta o rechaza la invitación.",
    metadata: { invitacionId },
  });
  return { ok: true, invitacionId };
}

/**
 * Retira la invitación pendiente (si hay) y borra su notificación. Devuelve si había una.
 * Con `client` corre dentro de la transacción de quien llama.
 */
export async function cancelarPendiente(usuarioId: number, client: Pick<PoolClient, "query"> = pool): Promise<boolean> {
  const { rows } = await client.query<{ id: number }>(
    `UPDATE invitaciones_supervisor SET estado = 'cancelado', respondido_en = NOW()
      WHERE usuario_id = $1 AND estado = 'invitado'
      RETURNING id`,
    [usuarioId],
  );
  if (rows.length === 0) return false;
  await client.query(
    `DELETE FROM notificaciones WHERE usuario_id = $1 AND tipo = 'invitacion_supervisor' AND metadata->>'invitacionId' = $2`,
    [usuarioId, String(rows[0].id)],
  );
  return true;
}

export type ResultadoDeResponder =
  | { ok: true; invitacionId: number }
  | { ok: false; status: 404 | 409; error: string };

/** La persona acepta (recibe el rol) o rechaza la invitación de su notificación `notificacionId`. */
export async function responder(
  notificacionId: number,
  usuarioId: number,
  respuesta: "aceptar" | "rechazar",
): Promise<ResultadoDeResponder> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<{ id: number }>(
      `UPDATE invitaciones_supervisor isup
          SET estado = $3, respondido_en = NOW()
         FROM notificaciones n
        WHERE n.id = $1 AND n.usuario_id = $2 AND n.tipo = 'invitacion_supervisor'
          AND isup.id::text = n.metadata->>'invitacionId' AND isup.usuario_id = n.usuario_id
          AND isup.estado = 'invitado'
        RETURNING isup.id`,
      [notificacionId, usuarioId, respuesta === "aceptar" ? "aceptado" : "rechazado"],
    );
    if (rows.length === 0) {
      await client.query("ROLLBACK");
      return { ok: false, status: 409, error: "La invitación ya no está disponible" };
    }
    if (respuesta === "aceptar") {
      await agregarRol(client, usuarioId, "supervisor");
      await client.query(`UPDATE notificaciones SET leida_en = COALESCE(leida_en, NOW()) WHERE id = $1`, [notificacionId]);
    } else {
      // Como la de revisor: si la vuelven a invitar, le llega una nueva.
      await client.query(`DELETE FROM notificaciones WHERE id = $1`, [notificacionId]);
    }
    await client.query("COMMIT");
    return { ok: true, invitacionId: rows[0].id };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
