"use server";

// El SuperUsuario borra un aporte de cualquier persona (2026-12-14, a pedido del usuario: "darle el poder al
// superusuario de borrar aportes"). Decisiones del usuario: motivo obligatorio y aviso a quien lo envió (sin cuenta no
// hay a quién avisar); en cualquier campaña, también finalizada (sale de sus datos abiertos, que se arman al
// descargarlos); y la EXP ganada se queda, como cuando la persona borra el suyo (DELETE /api/aportes/[id]).
// Queda en «Eliminados» (aportes_eliminados, con por_superusuario y motivo) y en la bitácora (aporte.eliminar).
// Los reportes pendientes del aporte se cierran como descartados con una nota: sin aporte ya no se podrían resolver.
// Si un supervisor pidió una sanción por esos reportes, primero se resuelve su pedido.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { archivarAporteEliminado } from "@/lib/aportes/archivar-eliminado";
import { recalcularContadores } from "@/lib/aportes/comun";
import { columnasDeArchivo } from "@/lib/aportes/tabla-archivos";
import { registrarAuditoria } from "@/lib/auditoria";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";
import { pool } from "@/lib/db";
import { borrarArchivo } from "@/lib/minio";
import { RUTA_REPORTES_ROOT, rutaDeCampanaRoot } from "@/lib/moderacion/rutas";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { hasRootSession } from "@/lib/rootSession";

/** A dónde ir al terminar, si se borró desde la pantalla del propio aporte (que ya no existe). */
export type DestinoAlBorrar = "reportes" | "participante" | "aportes";

export async function borrarAporteComoSuperUsuario(
  aporteId: string,
  motivoEntrada: string,
  destino?: DestinoAlBorrar,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await hasRootSession())) return { ok: false, error: "No autorizado." };
  if (!/^\d{1,9}$/.test(String(aporteId))) return { ok: false, error: "Aporte no encontrado." };
  const motivo = typeof motivoEntrada === "string" ? motivoEntrada.trim() : "";
  if (!motivo) return { ok: false, error: "Escribe el motivo." };
  if (motivo.length > MAXIMO_MOTIVO_DE_SUPERVISION) {
    return { ok: false, error: `El motivo admite hasta ${MAXIMO_MOTIVO_DE_SUPERVISION} caracteres.` };
  }
  const id = Number(aporteId);

  let borrado: { campanaId: number; campana: string; usuarioId: number | null; archivo: string | null };
  let quedanDeLaPersona = false;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Mismo orden de bloqueo que la revisión y la edición: campaña y después aporte.
    const { rows: [campana] } = await client.query<{ id: number; name: string }>(
      `SELECT id, name FROM campanas WHERE id = (SELECT campaign_id FROM aportes WHERE id = $1) FOR NO KEY UPDATE`,
      [id],
    );
    const { rows: [aporte] } = campana
      ? await client.query<{ user_id: number | null; status: string; file_path: string | null; archivo_borrado_en: Date | null }>(
          `SELECT a.user_id, a.status, ${columnasDeArchivo("a")} FROM aportes a WHERE a.id = $1 FOR UPDATE OF a`,
          [id],
        )
      : { rows: [] };
    if (!campana || !aporte) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Este aporte ya no existe." };
    }

    const { rows: reportes } = await client.query<{ id: number; ticket_id: number | null }>(
      `SELECT id, ticket_id FROM reportes WHERE tipo = 'aporte' AND aporte_id = $1 AND estado = 'pendiente' FOR UPDATE`,
      [id],
    );
    if (reportes.some((r) => r.ticket_id !== null)) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Un supervisor pidió una sanción por este aporte. Primero resuélvela en Reportes de conducta." };
    }
    if (reportes.length > 0) {
      await client.query(
        `UPDATE reportes SET estado = 'descartado', nota_de_resolucion = $2, resuelto_en = NOW() WHERE id = ANY($1::int[])`,
        [reportes.map((r) => r.id), `El SuperUsuario borró el aporte. Motivo: ${motivo}`],
      );
    }

    await archivarAporteEliminado(client, id, { motivo });
    await client.query(`DELETE FROM aportes WHERE id = $1`, [id]);
    await recalcularContadores(campana.id, client);
    if (destino === "participante" && aporte.user_id != null) {
      const quedan = await client.query(`SELECT 1 FROM aportes WHERE campaign_id = $1 AND user_id = $2 LIMIT 1`, [campana.id, aporte.user_id]);
      quedanDeLaPersona = Boolean(quedan.rowCount);
    }
    await client.query("COMMIT");

    borrado = {
      campanaId: campana.id,
      campana: campana.name,
      usuarioId: aporte.user_id,
      // El de un aceptado se conserva en el historial (archivarAporteEliminado).
      archivo: aporte.status !== "aceptado" && !aporte.archivo_borrado_en ? aporte.file_path || null : null,
    };
    await registrarAuditoria({
      actor: { tipo: "superusuario" },
      accion: "aporte.eliminar",
      objetivo: { tipo: "aporte", id },
      detalle: { campanaId: campana.id, usuarioId: aporte.user_id, estado: aporte.status, motivo, reportes: reportes.map((r) => r.id) },
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(`Error borrando el aporte ${id} como SuperUsuario`, error);
    return { ok: false, error: "No se pudo borrar el aporte." };
  } finally {
    client.release();
  }

  if (borrado.archivo) {
    await borrarArchivo(borrado.archivo).catch((e) => console.error(`No se pudo borrar de MinIO el archivo del aporte ${id}`, e));
  }
  if (borrado.usuarioId != null) {
    await notificar({
      usuarioId: borrado.usuarioId,
      tipo: "aporte_eliminado",
      titulo: "Se eliminó uno de tus aportes",
      mensaje: `La administración eliminó un aporte que enviaste a «${borrado.campana}». Motivo: ${motivo}`,
      campanaId: borrado.campanaId,
      metadata: { aporteId: String(id) },
    });
  }

  revalidatePath("/aportes", "layout");
  revalidatePath("/sistema", "layout");
  revalidatePath(RUTA_REPORTES_ROOT, "layout");

  if (destino === "reportes") redirect(`${RUTA_REPORTES_ROOT}?tipo=contenido`);
  // Sin cuenta no hay lista de la persona: a los aportes de la campaña.
  if (destino === "aportes") redirect(`/aportes?campana=${borrado.campanaId}`);
  if (destino === "participante") {
    const participantes = `${rutaDeCampanaRoot(String(borrado.campanaId))}/participantes`;
    redirect(quedanDeLaPersona ? `${participantes}/${borrado.usuarioId}/aportes` : participantes);
  }
  return { ok: true };
}
