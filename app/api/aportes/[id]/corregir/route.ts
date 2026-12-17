// POST /api/aportes/[id]/corregir: el creador corrige, una sola vez y con motivo, la decisión de un revisor
// sobre un aporte ajeno. Estado, contadores y EXP se guardan juntos. Acceso: creador de la campaña con sesión;
// no si la campaña finalizó o está en custodia del SuperUsuario.

import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { calificacionDesde } from "@/lib/aportes/calificacion";
import { recalcularContadores } from "@/lib/aportes/comun";
import { actualizarMisiones } from "@/lib/gamificacion/misiones";
import { revisarRetoDelAporte } from "@/lib/gamificacion/reto-podio";
import { descontarAportePorReporte, recompensarCorreccionDelCreador } from "@/lib/gamificacion/recompensas";
import { enviarAvisos } from "@/lib/gamificacion/evaluacion";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { registrarAuditoria } from "@/lib/auditoria";

type Fila = {
  id: number; campaign_id: number; user_id: number | null; status: string;
  calificacion: number | null; rejection_reason: string | null; reviewed_at: Date | null;
  updated_at: Date; contenido_version: number; first_pass_by_user_id: number | null;
  correccion_creador: unknown; creator_id: number; campaign_status: string; campaign_custodia_root_en: Date | null;
  campaign_name: string; submitted_at: Date;
};

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  const { id } = await context.params;
  const aporteId = Number(id);
  if (!Number.isSafeInteger(aporteId) || aporteId < 1) return NextResponse.json({ error: "Aporte inválido" }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const estado = body.status;
  const motivo = typeof body.motivo === "string" ? body.motivo.trim() : "";
  const calificacion = estado === "aceptado" ? calificacionDesde(body.calificacion) : null;
  if (estado !== "aceptado" && estado !== "rechazado") return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  if (!motivo || motivo.length > 1000) return NextResponse.json({ error: "Explica la corrección en hasta 1000 caracteres" }, { status: 400 });
  if (estado === "aceptado" && calificacion === null) return NextResponse.json({ error: "Califica el aporte de 1 a 5 estrellas" }, { status: 400 });
  if (typeof body.updatedAt !== "string" || !Number.isInteger(body.contenidoVersion)) {
    return NextResponse.json({ error: "Recarga el aporte antes de corregirlo" }, { status: 400 });
  }

  const client = await pool.connect();
  let fila: Fila | undefined;
  let expDescontada = 0;
  let avisos: Awaited<ReturnType<typeof recompensarCorreccionDelCreador>> = [];
  try {
    await client.query("BEGIN");
    // Se mantiene el mismo orden de candados que en la revisión ordinaria y en los reportes.
    const campana = await client.query<{ campaign_id: number }>("SELECT campaign_id FROM aportes WHERE id = $1", [aporteId]);
    if (!campana.rows[0]) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 }); }
    await client.query("SELECT 1 FROM campanas WHERE id = $1 FOR NO KEY UPDATE", [campana.rows[0].campaign_id]);
    const actual = await client.query<Fila>(
      `SELECT a.*, c.creator_id, c.status AS campaign_status, c.custodia_root_en AS campaign_custodia_root_en,
              c.name AS campaign_name
       FROM aportes a JOIN campanas c ON c.id = a.campaign_id
       WHERE a.id = $1 FOR NO KEY UPDATE OF a`, [aporteId]);
    fila = actual.rows[0];
    if (!fila) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 }); }
    if (Number(fila.creator_id) !== Number(user.id) || Number(fila.user_id) === Number(user.id)) {
      await client.query("ROLLBACK"); return NextResponse.json({ error: "Solo el creador puede corregir la decisión de un revisor sobre aportes ajenos" }, { status: 403 });
    }
    if (fila.campaign_custodia_root_en != null) {
      await client.query("ROLLBACK"); return NextResponse.json({ error: "La campaña está en custodia del SuperUsuario y ya no puedes gestionarla." }, { status: 403 });
    }
    if (fila.campaign_status === "finalizada" || fila.first_pass_by_user_id == null || fila.correccion_creador != null ||
        !["aceptado", "rechazado"].includes(fila.status) || fila.status === estado) {
      await client.query("ROLLBACK"); return NextResponse.json({ error: "Esta decisión no se puede corregir" }, { status: 409 });
    }
    if (fila.updated_at.toISOString() !== body.updatedAt || fila.contenido_version !== body.contenidoVersion) {
      await client.query("ROLLBACK"); return NextResponse.json({ error: "El aporte cambió. Recárgalo antes de decidir" }, { status: 409 });
    }
    const reporte = await client.query(
      `SELECT 1 FROM reportes WHERE aporte_id = $1 AND tipo = 'aporte' AND origen = 'supervision' AND estado = 'pendiente' LIMIT 1`, [aporteId]);
    if (reporte.rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ error: "El aporte tiene un reporte pendiente de Supervisión" }, { status: 409 }); }

    const historial = {
      estadoAnterior: fila.status, motivoAnterior: fila.rejection_reason, calificacionAnterior: fila.calificacion,
      revisorId: fila.first_pass_by_user_id, revisadoEn: fila.reviewed_at,
      estadoNuevo: estado, motivo, creadorId: user.id, corregidoEn: new Date().toISOString(),
    };
    await client.query(
      `UPDATE aportes SET status = $2, rejection_reason = $3, calificacion = $4,
       correccion_creador = $5::jsonb, reviewed_at = NOW(), updated_at = NOW()
       WHERE id = $1`,
      [aporteId, estado, estado === "rechazado" ? motivo : null, calificacion, JSON.stringify(historial)],
    );
    await recalcularContadores(fila.campaign_id, client);
    if (estado === "aceptado" && fila.user_id != null) {
      // Estricto: el estado, la meta y la recompensa se confirman o revierten juntos.
      avisos = await recompensarCorreccionDelCreador(client, aporteId);
      const recompensa = await client.query<{ exp_otorgada: number | null }>(
        "SELECT exp_otorgada FROM aportes WHERE id = $1", [aporteId]);
      if (recompensa.rows[0]?.exp_otorgada == null) throw new Error("La recompensa del aporte no se pudo completar");
    } else if (estado === "rechazado" && fila.user_id != null) {
      const descuento = await descontarAportePorReporte(client, aporteId, "correccion_creador");
      expDescontada = descuento?.exp ?? 0;
    }
    await registrarAuditoria({ actor: { tipo: "usuario", id: user.id }, accion: "aporte.corregir_decision",
      objetivo: { tipo: "aporte", id: aporteId }, detalle: historial }, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Error corrigiendo decisión de aporte", error);
    return NextResponse.json({ error: "No se pudo corregir el aporte" }, { status: 500 });
  } finally {
    client.release();
  }

  if (!fila) return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 });

  if (fila.user_id != null) {
    await notificar({ usuarioId: fila.user_id, tipo: estado === "aceptado" ? "aporte_aceptado" : "aporte_rechazado",
      titulo: estado === "aceptado" ? "Aporte aceptado" : "Aceptación retirada",
      mensaje: `El creador corrigió la decisión sobre tu aporte en "${fila.campaign_name}". Motivo: ${motivo}.${expDescontada ? ` Se descontaron ${expDescontada} EXP.` : ""}`,
      campanaId: fila.campaign_id, enlace: `/mis-aportes/${fila.campaign_id}/${aporteId}`, metadata: { aporteId, motivo } });
    await actualizarMisiones(fila.user_id, [fila.submitted_at], { permitirBajar: estado === "rechazado" });
    await revisarRetoDelAporte(fila.user_id, aporteId);
  }
  await notificar({ usuarioId: fila.first_pass_by_user_id!, tipo: "revisor_decision_corregida",
    titulo: "Decisión corregida por el creador", mensaje: `El creador corrigió tu decisión sobre un aporte en "${fila.campaign_name}". Motivo: ${motivo}.`,
    campanaId: fila.campaign_id, enlace: `/revisiones/${aporteId}`, metadata: { aporteId, motivo } });
  await enviarAvisos(avisos);
  return NextResponse.json({ ok: true, status: estado });
}
