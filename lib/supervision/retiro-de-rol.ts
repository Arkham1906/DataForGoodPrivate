// Quitarle el rol de supervisor a alguien (2026-12-11, a pedido del usuario: "pulir cómo se invita a ser supervisor o se
// asigna una campaña"). Antes, revocarRol solo soltaba las campañas en revisión: las activas, pausadas o finalizadas se
// quedaban a nombre de alguien que ya no era supervisor y nadie las atendía. Ahora pasa lo mismo que cuando la persona
// renuncia (dejarDeSerSupervisor, lib/supervision/acciones-salida.ts): las de en revisión vuelven a «Por supervisar»
// y de las demás se encarga el SuperUsuario (supervisado_por_root) hasta reasignarlas; al creador de cada una le llega
// el aviso supervision_cambiada. En la bitácora cada campaña queda como supervision.retirar_rol (no es una salida
// voluntaria), con anteriorId; lo leen el historial del supervisor, el del SuperUsuario y el pendiente «reasignar».
// Las invitaciones a supervisar campañas que no había respondido se cierran (cancelarInvitacionesDeCampanaDe).
// Módulo de servidor sin "use server": lo llama revocarRol (lib/usuarios/acciones-usuarios.ts), que ya exige la sesión raíz.

import type { PoolClient } from "pg";
import { registrarAuditoria } from "@/lib/auditoria";
import { pool } from "@/lib/db";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { quitarRol } from "@/lib/usuarios/tabla-roles";

type CampanaLiberada = { id: number; name: string; status: string; creator_id: number | null };

export const MOTIVO_DE_RETIRO_DE_ROL = "El SuperUsuario retiró el rol de supervisor";

/** Cierra las invitaciones a supervisar campañas que la persona no ha respondido; su notificación lo dice. */
export async function cancelarInvitacionesDeCampanaDe(client: Pick<PoolClient, "query">, usuarioId: number): Promise<void> {
  await client.query(
    `WITH canceladas AS (
       UPDATE invitaciones_supervision_campana SET estado = 'cancelado', respondido_en = NOW()
        WHERE usuario_id = $1 AND estado = 'invitado' RETURNING id, campana_id
     )
     UPDATE notificaciones n SET titulo = 'Invitación de supervisión cerrada',
            mensaje = 'La invitación para supervisar «' || COALESCE(c.name, 'la campaña') || '» ya no está disponible.'
       FROM canceladas i LEFT JOIN campanas c ON c.id = i.campana_id
      WHERE n.usuario_id = $1 AND n.tipo = 'invitacion_supervision_campana' AND n.metadata->>'invitacionId' = i.id::text`,
    [usuarioId],
  );
}

/** Quita el rol y suelta sus campañas, todo en una transacción. Devuelve si tenía el rol. */
export async function retirarRolDeSupervisor(usuarioId: number): Promise<boolean> {
  const client = await pool.connect();
  let campanas: CampanaLiberada[] = [];
  let teniaElRol = false;
  try {
    await client.query("BEGIN");
    const rol = await client.query("SELECT 1 FROM usuario_roles WHERE usuario_id = $1 AND rol = 'supervisor' FOR UPDATE", [usuarioId]);
    teniaElRol = (rol.rowCount ?? 0) > 0;
    const liberadas = await client.query<CampanaLiberada>(
      `UPDATE campanas
          SET supervisor_id = NULL, supervisado_por_root = status <> 'en_revision', updated_at = NOW()
        WHERE supervisor_id = $1
        RETURNING id, name, status, creator_id`,
      [usuarioId],
    );
    campanas = liberadas.rows;
    await quitarRol(client, usuarioId, "supervisor");
    await cancelarInvitacionesDeCampanaDe(client, usuarioId);
    for (const campana of campanas) {
      await registrarAuditoria({
        actor: { tipo: "superusuario" },
        accion: "supervision.retirar_rol",
        objetivo: { tipo: "campana", id: campana.id },
        detalle: { nombre: campana.name, estado: campana.status, anteriorId: usuarioId, motivo: MOTIVO_DE_RETIRO_DE_ROL },
      }, client);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }

  await Promise.all(campanas.map(async (campana) => {
    if (campana.creator_id === null) return;
    await notificar({
      usuarioId: campana.creator_id,
      tipo: "supervision_cambiada",
      titulo: "Cambió la supervisión de tu campaña",
      mensaje: campana.status === "en_revision"
        ? `Quien supervisaba «${campana.name}» ya no es supervisor. Volvió a Por supervisar para que otro supervisor la tome.`
        : `Quien supervisaba «${campana.name}» ya no es supervisor. El SuperUsuario queda a cargo mientras la reasigna.`,
      campanaId: campana.id,
      enlace: `/mis-campanas/${campana.id}`,
    });
  }));
  return teniaElRol;
}
