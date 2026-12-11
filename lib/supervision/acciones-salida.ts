"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { registrarAuditoria } from "@/lib/auditoria";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";
import { pool } from "@/lib/db";
import { RUTA_DEL_HISTORIAL_DE_SUPERVISION } from "@/lib/moderacion/rutas";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { getSessionUser } from "@/lib/session";
import { quitarRol } from "@/lib/usuarios/tabla-roles";
import { cancelarInvitacionesDeCampanaDe } from "@/lib/supervision/retiro-de-rol";

type Salida = { de: "rol" } | { de: "campaña"; id: number; motivo: string; enRevision: boolean };
type Fallo = { ok: false; error: string };
type Resultado = { ok: true } | Fallo;

async function dejarSupervision(salida: Salida): Promise<Resultado> {
  const usuario = await getSessionUser();
  if (!usuario?.role.includes("supervisor")) return { ok: false, error: "Debes tener el rol de supervisor." };

  const usuarioId = Number(usuario.id);
  const client = await pool.connect();
  const campanaId = salida.de === "campaña" ? salida.id : null;
  let campanas: { id: number; name: string; status: string; creator_id: number | null }[];
  try {
    await client.query("BEGIN");
    const rol = await client.query(
      "SELECT 1 FROM usuario_roles WHERE usuario_id = $1 AND rol = 'supervisor' FOR UPDATE",
      [usuarioId],
    );
    if (!rol.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, error: "El rol de supervisor ya no está activo." };
    }

    const actualizadas = await client.query<typeof campanas[number]>(
      `UPDATE campanas
          SET supervisor_id = NULL, supervisado_por_root = status <> 'en_revision', updated_at = NOW()
        WHERE supervisor_id = $1 AND ($2::int IS NULL OR (id = $2 AND (status = 'en_revision') = $3::boolean))
        RETURNING id, name, status, creator_id`,
      [usuarioId, campanaId, salida.de === "campaña" ? salida.enRevision : null],
    );
    campanas = actualizadas.rows;
    if (salida.de === "campaña" && campanas.length === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Cambió el estado o la asignación de la campaña. Recarga la ficha antes de continuar." };
    }

    const actor = { tipo: "usuario" as const, id: usuarioId };
    if (salida.de === "rol") {
      await quitarRol(client, usuarioId, "supervisor");
      // Sin el rol ya no podría aceptarlas (2026-12-11): se cierran, y su notificación lo dice.
      await cancelarInvitacionesDeCampanaDe(client, usuarioId);
      await registrarAuditoria({ actor, accion: "supervisor.renunciar", objetivo: { tipo: "usuario", id: usuarioId } }, client);
    }
    for (const campana of campanas) {
      await registrarAuditoria({
        actor,
        accion: "supervision.dejar_campana",
        objetivo: { tipo: "campana", id: campana.id },
        detalle: {
          nombre: campana.name,
          estado: campana.status,
          motivo: salida.de === "campaña" ? salida.motivo : "Renuncia al rol de supervisor",
        },
      }, client);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Error al dejar la supervisión", error);
    return { ok: false, error: "No se pudo completar la salida de supervisión. Intenta de nuevo." };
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
        ? `Quien supervisaba «${campana.name}» dejó la campaña. Volvió a Por supervisar para que otro supervisor la tome.`
        : `Quien supervisaba «${campana.name}» dejó la campaña. El SuperUsuario queda a cargo mientras la reasigna.`,
      campanaId: campana.id,
      enlace: `/mis-campanas/${campana.id}`,
    });
  }));
  return { ok: true };
}

export async function dejarDeSerSupervisor(): Promise<Fallo> {
  const resultado = await dejarSupervision({ de: "rol" });
  if (!resultado.ok) return resultado;
  revalidatePath("/", "layout");
  redirect("/inicio");
}

export async function dejarDeSupervisarCampana(id: string, motivoEntrada: string, enRevision: boolean): Promise<Fallo> {
  if (typeof id !== "string" || !/^\d{1,10}$/.test(id) || Number(id) < 1 || Number(id) > 2147483647 || typeof enRevision !== "boolean") {
    return { ok: false, error: "Campaña inválida." };
  }
  const motivo = typeof motivoEntrada === "string" ? motivoEntrada.trim() : "";
  if (!motivo || motivo.length > MAXIMO_MOTIVO_DE_SUPERVISION) {
    return { ok: false, error: `Escribe un motivo de hasta ${MAXIMO_MOTIVO_DE_SUPERVISION} caracteres.` };
  }
  const resultado = await dejarSupervision({ de: "campaña", id: Number(id), motivo, enRevision });
  if (!resultado.ok) return resultado;
  revalidatePath("/supervision", "layout");
  revalidatePath(RUTA_DEL_HISTORIAL_DE_SUPERVISION);
  redirect("/supervision/campanas");
}
