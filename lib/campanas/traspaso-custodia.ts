// Invitaciones, asignación directa y respuesta para transferir campañas desde la custodia del SuperUsuario.

import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { SQL_SANCION_BLOQUEANTE } from "@/lib/sanciones";
import { registrarAuditoria } from "@/lib/auditoria";
import { difundirNotificacion, guardarNotificacion, type NuevaNotificacion } from "@/lib/notificaciones/notificaciones";
import {
  errorDeCampanaEnCustodia,
  errorDeDestinatarioDeCustodia,
  estadoTrasAsignarCampanaEnCustodia,
  type DestinatarioDeCampana,
} from "@/lib/campanas/custodia-reglas";

type CampanaEnCustodia = {
  id: number;
  name: string;
  creator_id: number;
  creator_original_id: number | null;
  status: string;
  custodia_root_en: Date | null;
};

type DestinatarioDB = DestinatarioDeCampana & {
  nombre: string;
  especialidad: string | null;
  organizacion: string | null;
  estado: string | null;
  municipio: string | null;
};

type InvitacionEnCustodia = {
  id: number;
  usuarioId: number;
  nombre: string;
  especialidad: string | null;
  estado: "invitado" | "aceptado" | "rechazado" | "cancelado";
  invitadoEn: string;
  respondidoEn: string | null;
};

type Resultado = { ok: true; mensaje: string } | { ok: false; error: string };

async function bloquearCampana(client: Pick<PoolClient, "query">, campanaId: number) {
  const { rows } = await client.query<CampanaEnCustodia>(
    `SELECT id, name, creator_id, creator_original_id, status, custodia_root_en
       FROM campanas WHERE id = $1 FOR UPDATE`,
    [campanaId],
  );
  return rows[0] ?? null;
}

async function obtenerDestinatarioElegible(
  client: Pick<PoolClient, "query">,
  usuarioId: number,
): Promise<DestinatarioDB | null> {
  const { rows } = await client.query<DestinatarioDB>(
    `SELECT u.id,
            CONCAT_WS(' ', NULLIF(u.nombre, ''), NULLIF(u.apellidos, '')) AS nombre,
            u.specialty AS especialidad,
            u.organizacion,
            u.state AS estado,
            u.city AS municipio,
            TRUE AS "tienePermisoDeCreador",
            (u.email_verificado AND u.baja_solicitada_en IS NULL AND u.eliminada_en IS NULL) AS "cuentaActiva",
            ${SQL_SANCION_BLOQUEANTE} AS bloqueada
       FROM usuarios u
       JOIN usuario_roles ur ON ur.usuario_id = u.id AND ur.rol = 'creador'
      WHERE u.id = $1
      FOR KEY SHARE OF u, ur`,
    [usuarioId],
  );
  const destinatario = rows[0] ?? null;
  if (!destinatario) return null;
  return destinatario;
}

async function puedeRecibirAvisoDeGestion(client: Pick<PoolClient, "query">, usuarioId: number): Promise<boolean> {
  const { rows } = await client.query<{ disponible: boolean }>(
    `SELECT eliminada_en IS NULL AND baja_solicitada_en IS NULL AS disponible
       FROM usuarios WHERE id = $1`,
    [usuarioId],
  );
  return rows[0]?.disponible === true;
}

export async function listarDestinatariosDeCustodia(campanaId: number): Promise<DestinatarioDB[]> {
  const { rows } = await pool.query<DestinatarioDB>(
    `SELECT u.id,
            CONCAT_WS(' ', NULLIF(u.nombre, ''), NULLIF(u.apellidos, '')) AS nombre,
            u.specialty AS especialidad,
            u.organizacion,
            u.state AS estado,
            u.city AS municipio,
            TRUE AS "tienePermisoDeCreador",
            TRUE AS "cuentaActiva",
            FALSE AS bloqueada
       FROM usuarios u
       JOIN usuario_roles ur ON ur.usuario_id = u.id AND ur.rol = 'creador'
      WHERE u.email_verificado
        AND u.baja_solicitada_en IS NULL
        AND u.eliminada_en IS NULL
        AND u.id <> COALESCE((SELECT c.creator_id FROM campanas c WHERE c.id = $1), 0)
        AND u.id IS DISTINCT FROM (SELECT c.creator_original_id FROM campanas c WHERE c.id = $1)
        AND NOT ${SQL_SANCION_BLOQUEANTE}
      ORDER BY lower(u.nombre), lower(u.apellidos), u.id`,
    [campanaId],
  );
  return rows;
}

export async function listarInvitacionesDeCustodia(campanaId: number): Promise<InvitacionEnCustodia[]> {
  const { rows } = await pool.query<{
    id: number;
    usuario_id: number;
    nombre: string;
    especialidad: string | null;
    estado: InvitacionEnCustodia["estado"];
    invitado_en: Date;
    respondido_en: Date | null;
  }>(
    `SELECT i.id, i.usuario_id, CONCAT_WS(' ', NULLIF(u.nombre, ''), NULLIF(u.apellidos, '')) AS nombre,
            u.specialty AS especialidad, i.estado, i.invitado_en, i.respondido_en
       FROM invitaciones_campana_custodia i
       JOIN usuarios u ON u.id = i.usuario_id
      WHERE i.campana_id = $1
      ORDER BY i.id DESC`,
    [campanaId],
  );
  return rows.map((row) => ({
    id: Number(row.id),
    usuarioId: Number(row.usuario_id),
    nombre: row.nombre || "Usuario",
    especialidad: row.especialidad,
    estado: row.estado,
    invitadoEn: new Date(row.invitado_en).toISOString(),
    respondidoEn: row.respondido_en ? new Date(row.respondido_en).toISOString() : null,
  }));
}

function validarCampana(campana: CampanaEnCustodia | null): string | null {
  if (!campana) return "No se encontró la campaña.";
  return errorDeCampanaEnCustodia(campana.custodia_root_en);
}

function validarDestinatario(campana: CampanaEnCustodia, destinatario: DestinatarioDB | null): string | null {
  return errorDeDestinatarioDeCustodia(
    destinatario,
    Number(campana.creator_id),
    campana.creator_original_id == null ? null : Number(campana.creator_original_id),
  );
}

function nombreDeUsuario(usuario: DestinatarioDB | null): string {
  return usuario?.nombre.trim() || "la persona invitada";
}

function cancelarInvitacionesPendientes(client: Pick<PoolClient, "query">, campanaId: number, nombreCampana: string) {
  return client.query(
    `WITH canceladas AS (
       UPDATE invitaciones_campana_custodia
          SET estado = 'cancelado', respondido_en = NOW()
        WHERE campana_id = $1 AND estado = 'invitado'
        RETURNING id, usuario_id
     )
     UPDATE notificaciones n
        SET titulo = 'Invitación para recibir una campaña cerrada',
            mensaje = 'La invitación para recibir «' || $2 || '» ya no está disponible.',
            leida_en = COALESCE(n.leida_en, NOW())
       FROM canceladas i
      WHERE n.campana_id = $1
        AND n.tipo = 'invitacion_campana_custodia'
        AND n.usuario_id = i.usuario_id
        AND n.metadata->>'invitacionId' = i.id::text`,
    [campanaId, nombreCampana],
  );
}

function notificacionDeAsignacion(
  usuarioId: number,
  campaignId: number,
  titulo: string,
  mensaje: string,
  tipo: "campana_gestion_asignada" | "campana_gestion_transferida",
): NuevaNotificacion {
  return {
    usuarioId,
    tipo,
    titulo,
    mensaje,
    campanaId: campaignId,
    enlace: tipo === "campana_gestion_transferida" ? `/campanas/${campaignId}` : `/mis-campanas/${campaignId}`,
  };
}

async function insertarYDifundir(client: Pick<PoolClient, "query">, notificacion: NuevaNotificacion) {
  const id = await guardarNotificacion(notificacion, client);
  return { notificacion, id };
}

export async function invitarARecibirCampana(campanaId: number, usuarioId: number): Promise<Resultado> {
  const client = await pool.connect();
  let enviada: { notificacion: NuevaNotificacion; id: number } | null = null;
  try {
    await client.query("BEGIN");
    const campana = await bloquearCampana(client, campanaId);
    const errorCampana = validarCampana(campana);
    if (errorCampana) {
      await client.query("ROLLBACK");
      return { ok: false, error: errorCampana };
    }

    const destinatario = await obtenerDestinatarioElegible(client, usuarioId);
    const errorDestinatario = validarDestinatario(campana!, destinatario);
    if (errorDestinatario) {
      await client.query("ROLLBACK");
      return { ok: false, error: errorDestinatario };
    }

    const invitacion = await client.query<{ id: number }>(
      `INSERT INTO invitaciones_campana_custodia (campana_id, usuario_id)
       VALUES ($1, $2) RETURNING id`,
      [campanaId, usuarioId],
    );
    const invitacionId = Number(invitacion.rows[0].id);
    const notificacion: NuevaNotificacion = {
      usuarioId,
      tipo: "invitacion_campana_custodia",
      titulo: "Invitación para recibir una campaña",
      mensaje: campana!.status === "finalizada"
        ? `El SuperUsuario te invita a recibir «${campana!.name}». Si aceptas, aparecerá en Mis campañas y conservará su estado finalizado.`
        : `El SuperUsuario te invita a recibir la gestión de «${campana!.name}». Si aceptas, aparecerá en Mis campañas y seguirá pausada para que la revises antes de reanudarla.`,
      campanaId,
      enlace: `/campanas/${campanaId}`,
      metadata: { invitacionId },
    };
    enviada = await insertarYDifundir(client, notificacion);
    await registrarAuditoria({
      actor: { tipo: "superusuario" },
      accion: "campana.custodia_invitar",
      objetivo: { tipo: "campana", id: campanaId },
      detalle: { nombre: campana!.name, usuarioId, invitacionId },
    }, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    if ((error as { code?: string })?.code === "23505") {
      return { ok: false, error: "Ya hay una invitación pendiente para esta campaña. Cancélala antes de enviar otra." };
    }
    throw error;
  } finally {
    client.release();
  }
  if (enviada) difundirNotificacion(enviada.notificacion, enviada.id);
  return { ok: true, mensaje: "Invitación enviada. La campaña seguirá en custodia hasta que la persona responda." };
}

export async function asignarCampanaEnCustodia(campanaId: number, usuarioId: number): Promise<Resultado> {
  const client = await pool.connect();
  let campanaNombre = "";
  let estadoAsignado = "";
  let responsableAnteriorId = 0;
  let destinatarioNombre = "la persona asignada";
  let notificaciones: Array<{ notificacion: NuevaNotificacion; id: number }> = [];
  try {
    await client.query("BEGIN");
    const campana = await bloquearCampana(client, campanaId);
    const errorCampana = validarCampana(campana);
    if (errorCampana) {
      await client.query("ROLLBACK");
      return { ok: false, error: errorCampana };
    }

    const destinatario = await obtenerDestinatarioElegible(client, usuarioId);
    const errorDestinatario = validarDestinatario(campana!, destinatario);
    if (errorDestinatario) {
      await client.query("ROLLBACK");
      return { ok: false, error: errorDestinatario };
    }

    campanaNombre = campana!.name;
    responsableAnteriorId = Number(campana!.creator_id);
    estadoAsignado = estadoTrasAsignarCampanaEnCustodia(campana!.status);
    destinatarioNombre = nombreDeUsuario(destinatario);
    await cancelarInvitacionesPendientes(client, campanaId, campanaNombre);
    const actualizada = await client.query(
      `UPDATE campanas
          SET creator_original_id = COALESCE(creator_original_id, creator_id),
              creator_assigned_root_at = COALESCE(creator_assigned_root_at, NOW()),
              creator_id = $2,
              status = $3::text,
              pausa_por = CASE WHEN $3 = 'finalizada' THEN pausa_por ELSE 'creador' END,
              pausa_motivo = CASE WHEN $3 = 'finalizada' THEN pausa_motivo ELSE 'Campaña asignada por el SuperUsuario; revísala antes de reanudarla.' END,
              pausada_en = CASE WHEN $3 = 'finalizada' THEN pausada_en ELSE NOW() END,
              custodia_root_en = NULL,
              custodia_root_motivo = NULL,
              supervisor_id = NULL,
              supervisado_por_root = FALSE,
              ajustes_en = NULL,
              updated_at = NOW()
        WHERE id = $1 AND custodia_root_en IS NOT NULL
        RETURNING id`,
      [campanaId, usuarioId, estadoAsignado],
    );
    if (!actualizada.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, error: "La campaña cambió mientras tanto. Vuelve a cargar la página." };
    }

    notificaciones = [
      await insertarYDifundir(client, notificacionDeAsignacion(
        usuarioId,
        campanaId,
        "Te asignaron una campaña",
        estadoAsignado === "finalizada"
          ? `El SuperUsuario te asignó «${campanaNombre}». Ya aparece en Mis campañas y conserva su estado finalizado.`
          : `El SuperUsuario te asignó «${campanaNombre}». Ya aparece en Mis campañas y sigue pausada para que la revises antes de reanudarla.`,
        "campana_gestion_asignada",
      )),
    ];
    if (responsableAnteriorId !== usuarioId && await puedeRecibirAvisoDeGestion(client, responsableAnteriorId)) {
      notificaciones.push(await insertarYDifundir(client, notificacionDeAsignacion(
        responsableAnteriorId,
        campanaId,
        "La gestión de tu campaña cambió",
        `El SuperUsuario asignó «${campanaNombre}» a ${destinatarioNombre}. Ya no tienes permisos para gestionarla.`,
        "campana_gestion_transferida",
      )));
    }
    await registrarAuditoria({
      actor: { tipo: "superusuario" },
      accion: "campana.custodia_asignar",
      objetivo: { tipo: "campana", id: campanaId },
      detalle: {
        nombre: campanaNombre,
        responsableAnteriorId,
        usuarioId,
        autorOriginalId: campana!.creator_original_id ?? campana!.creator_id,
      },
    }, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
  for (const aviso of notificaciones) difundirNotificacion(aviso.notificacion, aviso.id);
  return {
    ok: true,
    mensaje: estadoAsignado === "finalizada"
      ? `«${campanaNombre}» se asignó a ${destinatarioNombre} y conserva su estado finalizado.`
      : `«${campanaNombre}» se asignó a ${destinatarioNombre} y sigue pausada.`,
  };
}

export async function cancelarInvitacionDeCustodia(campanaId: number): Promise<Resultado> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const campana = await bloquearCampana(client, campanaId);
    const errorCampana = validarCampana(campana);
    if (errorCampana) {
      await client.query("ROLLBACK");
      return { ok: false, error: errorCampana };
    }
    const cancelada = await client.query<{ id: number; usuario_id: number }>(
      `UPDATE invitaciones_campana_custodia
          SET estado = 'cancelado', respondido_en = NOW()
        WHERE campana_id = $1 AND estado = 'invitado'
        RETURNING id, usuario_id`,
      [campanaId],
    );
    if (!cancelada.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, error: "No hay una invitación pendiente para cancelar." };
    }
    for (const invitacion of cancelada.rows) {
      await client.query(
        `UPDATE notificaciones
            SET titulo = 'Invitación para recibir una campaña cerrada',
                mensaje = 'La invitación para recibir «' || $3 || '» ya no está disponible.',
                leida_en = COALESCE(leida_en, NOW())
          WHERE usuario_id = $1 AND campana_id = $2 AND tipo = 'invitacion_campana_custodia'
            AND metadata->>'invitacionId' = $4`,
        [invitacion.usuario_id, campanaId, campana!.name, String(invitacion.id)],
      );
    }
    await registrarAuditoria({
      actor: { tipo: "superusuario" },
      accion: "campana.custodia_cancelar_invitacion",
      objetivo: { tipo: "campana", id: campanaId },
      detalle: { nombre: campana!.name, invitacionId: cancelada.rows[0].id, usuarioId: cancelada.rows[0].usuario_id },
    }, client);
    await client.query("COMMIT");
    return { ok: true, mensaje: "Invitación cancelada." };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function responderInvitacionDeCustodia(
  notificacionId: number,
  usuarioId: number,
  aceptar: boolean,
): Promise<{ ok: true; href?: string } | { ok: false; status: number; error: string }> {
  const preliminar = await pool.query<{ campana_id: number }>(
    `SELECT campana_id FROM notificaciones
      WHERE id = $1 AND usuario_id = $2 AND tipo = 'invitacion_campana_custodia'`,
    [notificacionId, usuarioId],
  );
  if (!preliminar.rowCount || preliminar.rows[0].campana_id == null) {
    return { ok: false, status: 404, error: "Invitación no encontrada." };
  }
  const campanaId = Number(preliminar.rows[0].campana_id);
  const client = await pool.connect();
  let campanaNombre = "";
  let nombreAceptante = "La persona invitada";
  let responsableAnteriorId = 0;
  let avisoTransferencia: { notificacion: NuevaNotificacion; id: number } | null = null;
  try {
    await client.query("BEGIN");
    const campana = await bloquearCampana(client, campanaId);
    const errorCampana = validarCampana(campana);
    if (errorCampana) {
      await client.query("ROLLBACK");
      return { ok: false, status: 409, error: errorCampana };
    }

    const notificacion = await client.query<{ invitacion_id: string | null }>(
      `SELECT metadata->>'invitacionId' AS invitacion_id
         FROM notificaciones
        WHERE id = $1 AND usuario_id = $2 AND campana_id = $3
          AND tipo = 'invitacion_campana_custodia'
        FOR UPDATE`,
      [notificacionId, usuarioId, campanaId],
    );
    const invitacionId = notificacion.rows[0]?.invitacion_id;
    if (!invitacionId || !/^\d+$/.test(invitacionId)) {
      await client.query("ROLLBACK");
      return { ok: false, status: 409, error: "La invitación ya no está disponible." };
    }
    const invitacion = await client.query<{ id: number }>(
      `SELECT id FROM invitaciones_campana_custodia
        WHERE id = $1 AND campana_id = $2 AND usuario_id = $3 AND estado = 'invitado'
        FOR UPDATE`,
      [invitacionId, campanaId, usuarioId],
    );
    if (!invitacion.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, status: 409, error: "La invitación ya no está disponible." };
    }

    campanaNombre = campana!.name;
    responsableAnteriorId = Number(campana!.creator_id);
    if (aceptar) {
      const destinatario = await obtenerDestinatarioElegible(client, usuarioId);
      const errorDestinatario = validarDestinatario(campana!, destinatario);
      if (errorDestinatario) {
        await client.query("ROLLBACK");
        return { ok: false, status: 403, error: errorDestinatario };
      }
      nombreAceptante = nombreDeUsuario(destinatario);
      const estadoAsignado = estadoTrasAsignarCampanaEnCustodia(campana!.status);
      const actualizada = await client.query(
        `UPDATE campanas
            SET creator_original_id = COALESCE(creator_original_id, creator_id),
                creator_assigned_root_at = COALESCE(creator_assigned_root_at, NOW()),
                creator_id = $2,
                status = $3::text,
                pausa_por = CASE WHEN $3 = 'finalizada' THEN pausa_por ELSE 'creador' END,
                pausa_motivo = CASE WHEN $3 = 'finalizada' THEN pausa_motivo ELSE 'Campaña asignada por el SuperUsuario; revísala antes de reanudarla.' END,
                pausada_en = CASE WHEN $3 = 'finalizada' THEN pausada_en ELSE NOW() END,
                custodia_root_en = NULL,
                custodia_root_motivo = NULL,
                supervisor_id = NULL,
                supervisado_por_root = FALSE,
                ajustes_en = NULL,
                updated_at = NOW()
          WHERE id = $1 AND custodia_root_en IS NOT NULL
          RETURNING id`,
        [campanaId, usuarioId, estadoAsignado],
      );
      if (!actualizada.rowCount) {
        await client.query("ROLLBACK");
        return { ok: false, status: 409, error: "La campaña cambió mientras tanto. La invitación ya no está disponible." };
      }
      await client.query(
        `UPDATE invitaciones_campana_custodia SET estado = 'aceptado', respondido_en = NOW() WHERE id = $1`,
        [invitacionId],
      );
    } else {
      await client.query(
        `UPDATE invitaciones_campana_custodia SET estado = 'rechazado', respondido_en = NOW() WHERE id = $1`,
        [invitacionId],
      );
    }
    if (aceptar && responsableAnteriorId !== usuarioId && await puedeRecibirAvisoDeGestion(client, responsableAnteriorId)) {
      const notificacionDeTransferencia: NuevaNotificacion = {
        usuarioId: responsableAnteriorId,
        tipo: "campana_gestion_transferida",
        titulo: "La gestión de tu campaña cambió",
        mensaje: campana!.status === "finalizada"
          ? `${nombreAceptante} aceptó recibir «${campanaNombre}». La campaña conserva su estado finalizado y ya no tienes permisos para gestionarla.`
          : `${nombreAceptante} aceptó recibir «${campanaNombre}». Ya no tienes permisos para gestionarla.`,
        campanaId,
        enlace: `/campanas/${campanaId}`,
      };
      avisoTransferencia = {
        notificacion: notificacionDeTransferencia,
        id: await guardarNotificacion(notificacionDeTransferencia, client),
      };
    }
    if (aceptar) {
      await client.query(`UPDATE notificaciones SET leida_en = COALESCE(leida_en, NOW()) WHERE id = $1`, [notificacionId]);
    } else {
      await client.query(`DELETE FROM notificaciones WHERE id = $1`, [notificacionId]);
    }
    await registrarAuditoria({
      actor: { tipo: "usuario", id: usuarioId },
      accion: aceptar ? "campana.custodia_aceptar_invitacion" : "campana.custodia_rechazar_invitacion",
      objetivo: { tipo: "campana", id: campanaId },
      detalle: { nombre: campanaNombre, invitacionId: Number(invitacionId) },
    }, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }

  if (avisoTransferencia) difundirNotificacion(avisoTransferencia.notificacion, avisoTransferencia.id);
  return aceptar ? { ok: true, href: `/mis-campanas/${campanaId}` } : { ok: true };
}
