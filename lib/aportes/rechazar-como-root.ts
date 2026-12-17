"use server";

// Revoca la aceptación de un aporte desde el panel del SuperUsuario, sin borrar su contenido ni su archivo.
// Solo se permite mientras la campaña no haya finalizado; conserva la decisión previa en aportes.revisiones.

import { revalidatePath } from "next/cache";

import { recalcularContadores } from "@/lib/aportes/comun";
import { registrarAuditoria } from "@/lib/auditoria";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";
import { estaTerminada } from "@/lib/campanas/terminada";
import { pool } from "@/lib/db";
import { actualizarMisiones } from "@/lib/gamificacion/misiones";
import { descontarAportePorReporte } from "@/lib/gamificacion/recompensas";
import { revisarRetoDelAporte } from "@/lib/gamificacion/reto-podio";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { hasRootSession } from "@/lib/rootSession";

type Resultado = { ok: true } | { ok: false; error: string };

export async function rechazarAporteComoSuperUsuario(aporteId: string, motivoEntrada: string): Promise<Resultado> {
  if (!(await hasRootSession())) return { ok: false, error: "No autorizado." };
  if (!/^\d{1,9}$/.test(String(aporteId)) || Number(aporteId) < 1) {
    return { ok: false, error: "Aporte no encontrado." };
  }
  const motivo = typeof motivoEntrada === "string" ? motivoEntrada.trim() : "";
  if (!motivo) return { ok: false, error: "Escribe el motivo." };
  if (motivo.length > MAXIMO_MOTIVO_DE_SUPERVISION) {
    return { ok: false, error: `El motivo admite hasta ${MAXIMO_MOTIVO_DE_SUPERVISION} caracteres.` };
  }

  const id = Number(aporteId);
  const client = await pool.connect();
  let rechazo: {
    campanaId: number;
    campana: string;
    usuarioId: number | null;
    enviadoEn: Date;
    descuentoExp: number;
  };
  try {
    await client.query("BEGIN");
    // Bloquear en el mismo orden que las decisiones y las ediciones: primero campaña, luego aporte.
    const { rows: [campana] } = await client.query<{ id: number; name: string; status: string }>(
      `SELECT id, name, status FROM campanas
        WHERE id = (SELECT campaign_id FROM aportes WHERE id = $1)
        FOR NO KEY UPDATE`,
      [id],
    );
    const { rows: [aporte] } = campana
      ? await client.query<{
          user_id: number | null;
          status: string;
          rejection_reason: string | null;
          calificacion: number | null;
          first_pass_by: string | null;
          first_pass_by_user_id: number | null;
          reviewed_at: Date | null;
          submitted_at: Date;
        }>(
          `SELECT user_id, status, rejection_reason, calificacion, first_pass_by, first_pass_by_user_id,
                  reviewed_at, submitted_at
             FROM aportes WHERE id = $1 FOR UPDATE`,
          [id],
        )
      : { rows: [] };

    if (!campana || !aporte) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Este aporte ya no existe." };
    }
    if (estaTerminada(campana.status)) {
      await client.query("ROLLBACK");
      return { ok: false, error: "No se puede rechazar un aporte de una campaña finalizada." };
    }
    if (aporte.status !== "aceptado") {
      await client.query("ROLLBACK");
      return { ok: false, error: "Solo se puede rechazar un aporte aceptado." };
    }

    const actualizacion = await client.query(
      `UPDATE aportes SET
         revisiones = COALESCE(revisiones, '[]'::jsonb) ||
           jsonb_build_array(jsonb_build_object(
             'estado', status, 'motivo', rejection_reason, 'revisor', first_pass_by,
             'revisorId', first_pass_by_user_id, 'revisadoEn', reviewed_at, 'enviadoEn', submitted_at
           )),
         status = 'rechazado',
         rejection_reason = $2,
         calificacion = NULL,
         first_pass_by = 'SuperUsuario',
         first_pass_by_user_id = NULL,
         reviewed_at = NOW(),
         updated_at = NOW()
       WHERE id = $1 AND status = 'aceptado'`,
      [id, motivo],
    );
    if (!actualizacion.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, error: "El aporte cambió. Recarga la página antes de decidir." };
    }

    await recalcularContadores(campana.id, client);
    const descuento = aporte.user_id == null ? null : await descontarAportePorReporte(client, id, "superusuario");
    const descuentoExp = descuento?.exp ?? 0;
    await registrarAuditoria({
      actor: { tipo: "superusuario" },
      accion: "aporte.rechazar_superusuario",
      objetivo: { tipo: "aporte", id },
      detalle: {
        campanaId: campana.id,
        usuarioId: aporte.user_id,
        motivo,
        estadoAnterior: aporte.status,
        calificacionAnterior: aporte.calificacion,
        revisorAnterior: aporte.first_pass_by,
        revisorAnteriorId: aporte.first_pass_by_user_id,
        descuentoExp,
      },
    }, client);
    await client.query("COMMIT");

    rechazo = {
      campanaId: campana.id,
      campana: campana.name,
      usuarioId: aporte.user_id,
      enviadoEn: aporte.submitted_at,
      descuentoExp,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`Error rechazando el aporte ${id} como SuperUsuario`, error);
    return { ok: false, error: "No se pudo rechazar el aporte." };
  } finally {
    client.release();
  }

  if (rechazo.usuarioId != null) {
    await notificar({
      usuarioId: rechazo.usuarioId,
      tipo: "aporte_rechazado",
      titulo: "Aporte rechazado",
      mensaje: `El SuperUsuario rechazó tu aporte en «${rechazo.campana}». Motivo: ${motivo}${rechazo.descuentoExp ? ` Se descontaron ${rechazo.descuentoExp} EXP.` : ""}`,
      campanaId: rechazo.campanaId,
      enlace: `/mis-aportes/${rechazo.campanaId}/${id}`,
      metadata: { aporteId: String(id), motivo, descuentoExp: rechazo.descuentoExp },
    });
    await actualizarMisiones(rechazo.usuarioId, [rechazo.enviadoEn], { permitirBajar: true });
    await revisarRetoDelAporte(rechazo.usuarioId, id);
  }

  revalidatePath("/aportes", "layout");
  revalidatePath("/sistema/campanas", "layout");
  revalidatePath("/mis-aportes", "layout");
  revalidatePath("/campanas", "layout");
  revalidatePath("/datos", "layout");
  revalidatePath("/comunidad");

  return { ok: true };
}
