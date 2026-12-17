"use server";

// Sanción directa del SuperUsuario a quien aportó, desde el detalle de su aporte. No crea un reporte ni un ticket:
// usa la escala existente, registra la acción, avisa a la cuenta y resuelve los reportes pendientes no asignados a un ticket.

import { revalidatePath } from "next/cache";

import { pool } from "@/lib/db";
import { registrarAuditoria } from "@/lib/auditoria";
import { hasRootSession } from "@/lib/rootSession";
import { avisarSancion, detalleDeAuditoria, errorDeSancionPedida, sancionarEnTransaccion, type SancionAplicada } from "@/lib/moderacion/sancionar";
import type { TipoDeSancion } from "@/lib/usuarios/directorio";

export async function sancionarAportadorComoSuperUsuario(
  aporteIdEntrada: string,
  datos: { tipo: TipoDeSancion; detalle: string; dias?: number },
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await hasRootSession())) return { ok: false, error: "No autorizado." };
  if (!/^[1-9]\d{0,8}$/.test(String(aporteIdEntrada))) return { ok: false, error: "Aporte no encontrado." };
  if (typeof datos !== "object" || datos === null) return { ok: false, error: "Datos de sanción inválidos." };

  const aporteId = Number(aporteIdEntrada);
  const detalle = typeof datos.detalle === "string" ? datos.detalle.trim() : "";
  const pedida = { tipo: datos.tipo, dias: datos.dias };
  const error = errorDeSancionPedida(pedida, detalle);
  if (error) return { ok: false, error };

  let sancion: SancionAplicada;
  let usuarioId: number;
  let campanaId: number;
  let reportesResueltos: number[] = [];
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const aporte = await client.query<{ campaign_id: number; user_id: number | null }>(
      `SELECT campaign_id, user_id FROM aportes WHERE id = $1 FOR UPDATE`,
      [aporteId],
    );
    if (aporte.rowCount === 0 || aporte.rows[0].user_id === null) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Este aporte no pertenece a una cuenta que pueda sancionarse." };
    }

    usuarioId = Number(aporte.rows[0].user_id);
    campanaId = Number(aporte.rows[0].campaign_id);
    const reportes = await client.query<{ id: number; ticket_id: number | null }>(
      `SELECT id, ticket_id FROM reportes
       WHERE tipo = 'aporte' AND aporte_id = $1 AND estado = 'pendiente'
       FOR UPDATE`,
      [aporteId],
    );
    if (reportes.rows.some((reporte) => reporte.ticket_id !== null)) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Este aporte tiene una sanción solicitada por un supervisor. Resuélvela primero en Reportes de conducta." };
    }

    const aplicada = await sancionarEnTransaccion(client, {
      usuarioId,
      pedida,
      detalle,
      firma: "SuperUsuario",
    });
    if (!aplicada.ok) {
      await client.query("ROLLBACK");
      return { ok: false, error: aplicada.error };
    }
    sancion = aplicada.sancion;

    const resueltos = await client.query<{ id: number }>(
      `UPDATE reportes
       SET estado = 'sancionado', sancion_id = $3, nota_de_resolucion = $4, resuelto_en = NOW()
       WHERE tipo = 'aporte' AND aporte_id = $1 AND reportado_id = $2
         AND estado = 'pendiente' AND ticket_id IS NULL
       RETURNING id`,
      [aporteId, usuarioId, sancion.sancionId, detalle],
    );
    reportesResueltos = resueltos.rows.map((reporte) => reporte.id);

    await registrarAuditoria(
      {
        actor: { tipo: "superusuario" },
        accion: "sancion.aplicar",
        objetivo: { tipo: "usuario", id: usuarioId },
        detalle: {
          ...detalleDeAuditoria(sancion, detalle),
          zona: "aportes",
          origen: "aporte",
          campana: campanaId,
          aporte: aporteId,
          ...(reportesResueltos.length > 0 ? { reportes: reportesResueltos } : {}),
        },
      },
      client,
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`Error sancionando al aportador del aporte ${aporteId}`, error);
    return { ok: false, error: "No se pudo aplicar la sanción." };
  } finally {
    client.release();
  }

  await avisarSancion(usuarioId, sancion, detalle);
  revalidatePath("/aportes", "layout");
  revalidatePath("/reportes-y-apelaciones");
  revalidatePath("/sanciones", "layout");
  revalidatePath("/usuarios", "layout");
  revalidatePath("/sistema/campanas", "layout");
  return { ok: true };
}
