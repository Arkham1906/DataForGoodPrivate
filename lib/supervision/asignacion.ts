// Asignar una campaña en revisión a un supervisor (2026-11-30, a pedido del usuario: "el SuperUsuario debe tener el
// poder de asignarle la campaña que no ha tomado nadie, siempre y cuando sea acorde a las preferencias del supervisor").
// Solo una campaña en revisión que nadie ha tomado (ni un supervisor ni el SuperUsuario), y solo a un supervisor activo
// que no sea su creador y que la tenga en su alcance temático (las temáticas del grupo de su especialidad,
// lib/supervision/alcance-tematico.ts): fuera de él no podría abrirla ni dictaminarla. Queda como si él la hubiera
// tomado (campanas.supervisor_id), con bitácora supervision.asignar y aviso campana_asignada al supervisor.
// La usan /supervisar/[campaignId] (lista y botón) y asignarSupervisorComoSuperUsuario (lib/supervision/acciones-root.ts).
//
// Cambiar el supervisor (2026-12-09, a pedido del usuario: "el superusuario puede cambiar al supervisor de una campaña
// con motivo"): en cualquier campaña que ya tiene quien la supervise (un supervisor o el SuperUsuario), en cualquier
// estado, se pasa a otro supervisor activo con las mismas reglas de arriba (no su creador, con la temática en su
// alcance) y un motivo obligatorio. El nuevo recibe campana_asignada y el anterior supervision_cambiada, los dos con
// el motivo; bitácora supervision.cambiar. Lo que dependía del anterior (reportes, datos abiertos por decidir,
// reanudar lo que pausó, el dictamen si sigue en revisión) pasa al nuevo, porque todo se lee de campanas.supervisor_id.

import { pool } from "@/lib/db";
import type { PoolClient } from "pg";
import { registrarAuditoria } from "@/lib/auditoria";
import { notificar } from "@/lib/notificaciones/notificaciones";
import {
  alcancesDeSupervisores,
  campanaEnAlcance,
  errorDeAlcance,
  sqlSupervisorActivo,
} from "@/lib/supervision/alcance-tematico";
import { claveDeTematica } from "@/lib/tematicas/analizar";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";

export type SupervisorElegible = {
  id: number;
  nombre: string;
  especialidad: string | null;
  /** Campañas en revisión que ya tiene a su cargo, para repartir la carga. */
  enRevision: number;
};

export type OpcionesDeAsignacion =
  /** Se puede asignar: los supervisores que la tienen en su alcance (puede estar vacía). */
  | { asignable: true; tematica: string; supervisores: SupervisorElegible[] }
  /** No se puede: ya la tomó alguien o no está en revisión. */
  | { asignable: false };

type CampanaLibre = { tematica: string; creatorId: number | null };

async function campanaLibre(campanaId: string | number): Promise<CampanaLibre | null> {
  const { rows } = await pool.query<{ tematica: string; creator_id: number | null }>(
    `SELECT COALESCE(NULLIF(tematica, ''), tag, '') AS tematica, creator_id FROM campanas
      WHERE id = $1 AND status = 'en_revision' AND supervisor_id IS NULL AND NOT supervisado_por_root`,
    [campanaId],
  );
  const fila = rows[0];
  return fila ? { tematica: fila.tematica, creatorId: fila.creator_id == null ? null : Number(fila.creator_id) } : null;
}

/** Supervisores activos con la temática en su alcance, sin los de `excluir` (el creador y, al cambiar, el actual). */
async function supervisoresElegibles(tematica: string, excluir: (number | null)[]): Promise<SupervisorElegible[]> {
  const alcances = await alcancesDeSupervisores();
  const ids = [...alcances.entries()]
    .filter(([id, alcance]) =>
      !excluir.includes(id) && campanaEnAlcance(tematica, { propias: alcance.tematicas.map(claveDeTematica) }),
    )
    .map(([id]) => id);
  if (ids.length === 0) return [];

  const { rows } = await pool.query<{ id: number; nombre: string; apellidos: string | null; specialty: string | null; en_revision: string }>(
    `SELECT u.id, u.nombre, u.apellidos, u.specialty,
            (SELECT COUNT(*) FROM campanas c WHERE c.supervisor_id = u.id AND c.status = 'en_revision') AS en_revision
       FROM usuarios u
      WHERE u.id = ANY($1::int[])`,
    [ids],
  );
  return rows
    .map((f) => ({
      id: Number(f.id),
      nombre: `${f.nombre ?? ""} ${f.apellidos ?? ""}`.trim() || "Supervisor",
      especialidad: f.specialty?.trim() || null,
      enRevision: Number(f.en_revision),
    }))
    // Primero quien tiene menos a su cargo; luego por nombre.
    .sort((a, b) => a.enRevision - b.enRevision || a.nombre.localeCompare(b.nombre, "es"));
}

/** A quién se le puede asignar la campaña: supervisores activos con su temática en el alcance, sin el creador. */
export async function opcionesDeAsignacion(campanaId: string | number): Promise<OpcionesDeAsignacion> {
  const campana = await campanaLibre(campanaId);
  if (!campana) return { asignable: false };
  return { asignable: true, tematica: campana.tematica, supervisores: await supervisoresElegibles(campana.tematica, [campana.creatorId]) };
}

export type ResultadoDeAsignacion = { ok: true; mensaje: string } | { ok: false; error: string };

/** Asigna la campaña al supervisor. El SuperUsuario es quien asigna (la guardia está en la server action). */
export async function asignarCampanaASupervisor(
  campanaId: string | number,
  supervisorId: number,
): Promise<ResultadoDeAsignacion> {
  const campana = await campanaLibre(campanaId);
  if (!campana) return { ok: false, error: "Esta campaña ya no está libre: ya la tomó alguien o ya no está en revisión." };
  if (campana.creatorId === supervisorId) return { ok: false, error: "No se le puede asignar a quien la creó." };

  const elegido = await validarSupervisor(supervisorId, campana.tematica);
  if (!elegido.ok) return elegido;

  // Atómico: si en el mismo momento alguien la tomó, no se pisa.
  const asignada = await pool.query<{ name: string }>(
    `UPDATE campanas SET supervisor_id = $2, updated_at = NOW()
      WHERE id = $1 AND status = 'en_revision' AND supervisor_id IS NULL AND NOT supervisado_por_root
        AND EXISTS (SELECT 1 FROM usuario_roles WHERE usuario_id = $2 AND rol = 'supervisor' FOR KEY SHARE)
        AND (creator_id IS NULL OR creator_id <> $2)
      RETURNING name`,
    [campanaId, supervisorId],
  );
  const nombreDeCampana = asignada.rows[0]?.name;
  if (!nombreDeCampana) return { ok: false, error: "Esta campaña ya no está libre: alguien la tomó mientras tanto." };

  const nombreDelSupervisor = elegido.nombre;
  await registrarAuditoria({
    actor: { tipo: "superusuario" },
    accion: "supervision.asignar",
    objetivo: { tipo: "campana", id: campanaId },
    detalle: { nombre: nombreDeCampana, supervisorId, supervisor: nombreDelSupervisor },
  });
  await notificar({
    usuarioId: supervisorId,
    tipo: "campana_asignada",
    titulo: "Se te ha asignado una campaña para supervisar",
    mensaje: `El SuperUsuario te asignó "${nombreDeCampana}". Revísala y dictamina si se acepta o se rechaza.`,
    campanaId,
    enlace: `/supervision/${campanaId}`,
  });
  return { ok: true, mensaje: `Se asignó a ${nombreDelSupervisor}.` };
}

/** Que sea un supervisor activo y que la temática esté en su alcance; devuelve su nombre. */
export async function validarSupervisor(
  supervisorId: number,
  tematica: string,
  client: Pick<PoolClient, "query"> = pool,
): Promise<{ ok: true; nombre: string } | { ok: false; error: string }> {
  const supervisor = await client.query<{ nombre: string; apellidos: string | null }>(
    `SELECT u.nombre, u.apellidos FROM usuarios u WHERE u.id = $1 AND ${sqlSupervisorActivo("u")}`,
    [supervisorId],
  );
  const fila = supervisor.rows[0];
  if (!fila) {
    return { ok: false, error: "Esa persona no es un supervisor activo (sin el rol, suspendida, baneada o con baja)." };
  }
  const fuera = await errorDeAlcance(supervisorId, tematica, client);
  if (fuera) {
    return { ok: false, error: `No es acorde a sus preferencias: la campaña es de «${tematica || "sin temática"}» y no está entre las temáticas de su especialidad.` };
  }
  return { ok: true, nombre: `${fila.nombre ?? ""} ${fila.apellidos ?? ""}`.trim() || "el supervisor" };
}

// ── Cambiar el supervisor de una campaña (2026-12-09) ──────────────────────────────────────────────────────────

type CampanaSupervisada = {
  nombre: string;
  tematica: string;
  status: string;
  creatorId: number | null;
  /** null si la supervisa el SuperUsuario. */
  supervisorId: number | null;
  porSuperUsuario: boolean;
  /** "el SuperUsuario" o el nombre del supervisor. */
  actual: string;
};

async function campanaSupervisada(campanaId: string | number): Promise<CampanaSupervisada | null> {
  const { rows } = await pool.query<{
    name: string;
    tematica: string;
    status: string;
    creator_id: number | null;
    supervisor_id: number | null;
    supervisado_por_root: boolean;
    supervisor_nombre: string | null;
  }>(
    `SELECT c.name, COALESCE(NULLIF(c.tematica, ''), c.tag, '') AS tematica, c.status, c.creator_id, c.supervisor_id,
            COALESCE(c.supervisado_por_root, false) AS supervisado_por_root,
            NULLIF(TRIM(CONCAT_WS(' ', u.nombre, u.apellidos)), '') AS supervisor_nombre
       FROM campanas c
       LEFT JOIN usuarios u ON u.id = c.supervisor_id
      WHERE c.id = $1 AND (c.supervisor_id IS NOT NULL OR COALESCE(c.supervisado_por_root, false))`,
    [campanaId],
  );
  const fila = rows[0];
  if (!fila) return null;
  const porSuperUsuario = Boolean(fila.supervisado_por_root);
  return {
    nombre: fila.name,
    tematica: fila.tematica,
    status: fila.status,
    creatorId: fila.creator_id == null ? null : Number(fila.creator_id),
    supervisorId: porSuperUsuario || fila.supervisor_id == null ? null : Number(fila.supervisor_id),
    porSuperUsuario,
    actual: porSuperUsuario ? "el SuperUsuario" : fila.supervisor_nombre ?? "un supervisor",
  };
}

export type OpcionesDeCambio =
  /** Ya la supervisa alguien: a quién más se le puede pasar (puede estar vacía). */
  | { cambiable: true; tematica: string; actual: string; supervisores: SupervisorElegible[] }
  /** Nadie la supervisa todavía (para eso está "Asignar") o no existe. */
  | { cambiable: false };

/** A quién se le puede pasar una campaña que ya tiene supervisor: los elegibles, sin el creador ni el actual. */
export async function opcionesDeCambio(campanaId: string | number): Promise<OpcionesDeCambio> {
  const campana = await campanaSupervisada(campanaId);
  if (!campana) return { cambiable: false };
  const supervisores = await supervisoresElegibles(campana.tematica, [campana.creatorId, campana.supervisorId]);
  return { cambiable: true, tematica: campana.tematica, actual: campana.actual, supervisores };
}

/**
 * Pasa la campaña a otro supervisor, con motivo. El SuperUsuario es quien cambia (la guardia está en la server
 * action). Atómico: si en el mismo momento cambió quién la supervisa, no se pisa.
 */
export async function cambiarSupervisorDeCampana(
  campanaId: string | number,
  supervisorId: number,
  motivoEntrada: unknown,
): Promise<ResultadoDeAsignacion> {
  const motivo = String(motivoEntrada ?? "").trim();
  if (!motivo) return { ok: false, error: "Escribe el motivo del cambio." };
  if (motivo.length > MAXIMO_MOTIVO_DE_SUPERVISION) {
    return { ok: false, error: `El motivo admite hasta ${MAXIMO_MOTIVO_DE_SUPERVISION} caracteres.` };
  }

  const campana = await campanaSupervisada(campanaId);
  if (!campana) return { ok: false, error: "Esta campaña no tiene quien la supervise: asígnala en vez de cambiarla." };
  if (campana.supervisorId === supervisorId) return { ok: false, error: "Esa persona ya la supervisa." };
  if (campana.creatorId === supervisorId) return { ok: false, error: "No se le puede asignar a quien la creó." };

  const elegido = await validarSupervisor(supervisorId, campana.tematica);
  if (!elegido.ok) return elegido;

  const cambiada = await pool.query<{ name: string }>(
    `UPDATE campanas SET supervisor_id = $2, supervisado_por_root = false, updated_at = NOW()
      WHERE id = $1 AND supervisor_id IS NOT DISTINCT FROM $3::int AND COALESCE(supervisado_por_root, false) = $4
        AND (creator_id IS NULL OR creator_id <> $2)
        AND EXISTS (SELECT 1 FROM usuario_roles WHERE usuario_id = $2 AND rol = 'supervisor' FOR KEY SHARE)
      RETURNING name`,
    [campanaId, supervisorId, campana.supervisorId, campana.porSuperUsuario],
  );
  const nombreDeCampana = cambiada.rows[0]?.name;
  if (!nombreDeCampana) return { ok: false, error: "Quién la supervisa cambió mientras tanto. Vuelve a cargar la página." };

  await registrarAuditoria({
    actor: { tipo: "superusuario" },
    accion: "supervision.cambiar",
    objetivo: { tipo: "campana", id: campanaId },
    detalle: {
      nombre: nombreDeCampana,
      anteriorId: campana.supervisorId,
      anterior: campana.porSuperUsuario ? "SuperUsuario" : campana.actual,
      supervisorId,
      supervisor: elegido.nombre,
      estado: campana.status,
      motivo,
    },
  });

  const enRevision = campana.status === "en_revision";
  await notificar({
    usuarioId: supervisorId,
    tipo: "campana_asignada",
    titulo: "Se te ha asignado una campaña para supervisar",
    mensaje: enRevision
      ? `El SuperUsuario te pasó "${nombreDeCampana}". Revísala y dictamina si se acepta o se rechaza. Motivo: ${motivo}`
      : `El SuperUsuario te pasó "${nombreDeCampana}": desde ahora la supervisas tú. Motivo: ${motivo}`,
    campanaId,
    enlace: `/supervision/${campanaId}`,
    metadata: { motivo },
  });
  if (campana.supervisorId != null) {
    await notificar({
      usuarioId: campana.supervisorId,
      tipo: "supervision_cambiada",
      titulo: "Ya no supervisas una campaña",
      mensaje: `El SuperUsuario pasó "${nombreDeCampana}" a otro supervisor. Motivo: ${motivo}`,
      campanaId,
      metadata: { motivo },
    });
  }
  return { ok: true, mensaje: `Ahora la supervisa ${elegido.nombre}.` };
}
