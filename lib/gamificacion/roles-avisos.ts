// Avisos de cambio de rol del avatar (celebración al ganar un rol y ventana al perder uno con objetos puestos).
// Documento: claude/avisos-de-rol-implementacion.md. Solo servidor.
//
// Cómo funciona: cada vez que se piden las celebraciones, sincronizarRolesDeLaCuenta compara los roles vigentes
// (avatar-roles.ts) con el último cambio guardado de cada rol en rol_avisos y registra lo que cambió. Detectarlo al leer
// cubre cualquier causa (campaña aceptada o finalizada, rol asignado o revocado, revisión aceptada o retirada) sin
// enganchar cada sitio donde cambia un rol; el navegador vuelve a pedir las celebraciones con los avisos que ya existen
// (campaña aceptada, finalizada, rol asignado o revocado).
//
// Reglas:
//   - La primera vez que se evalúa una cuenta se guarda su estado de partida ya visto: nadie recibe «ahora eres…» por un
//     rol que ya tenía antes de que existieran estos avisos.
//   - Ganar y perder el mismo rol antes de ver la ventana no muestra nada: se cancelan las dos filas.
//   - Perder un rol solo avisa si la persona llevaba puesto un objeto o un color de túnica de ese rol; si no, no cambia
//     nada en su avatar.
//   - Si algo falla, no se registra ninguna pérdida y la cola de celebraciones sigue sin estos avisos.

import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { rolesDelAvatar } from "./avatar-roles";
import { colorDeTunicaGuardado, objetosPuestosDeLaCuenta } from "./avatar";
import { coloresDeTunicaDelRol, rolDelColorDeTunica } from "./avatar-tunica";
import { ROLES_DEL_AVATAR, objetosDelRol, type RolDelAvatar } from "./objetos-avatar";
import type { CelebracionDeRol } from "./celebraciones-tipos";

const ESTADOS_VIGENTES = ["aceptada", "activa", "pausada"];

type UltimoCambio = { id: number; rol: RolDelAvatar; tipo: "ganado" | "perdido"; vista: boolean };

async function guardar(cliente: PoolClient, usuarioId: number | string, rol: RolDelAvatar, tipo: "ganado" | "perdido", yaVisto: boolean): Promise<void> {
  await cliente.query(
    `INSERT INTO rol_avisos (usuario_id, rol, tipo, celebracion_vista_en) VALUES ($1, $2, $3, CASE WHEN $4 THEN NOW() END)`,
    [usuarioId, rol, tipo, yaVisto],
  );
}

async function marcarVisto(cliente: PoolClient, id: number): Promise<void> {
  await cliente.query(`UPDATE rol_avisos SET celebracion_vista_en = NOW() WHERE id = $1 AND celebracion_vista_en IS NULL`, [id]);
}

/** Registra los cambios de rol de la cuenta desde la última vez. Lanza si no puede leer los roles. */
export async function sincronizarRolesDeLaCuenta(usuarioId: number | string): Promise<void> {
  const [roles, puestos, color] = await Promise.all([rolesDelAvatar(usuarioId), objetosPuestosDeLaCuenta(usuarioId), colorDeTunicaGuardado(usuarioId)]);
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    // Dos peticiones a la vez de la misma persona no deben registrar el mismo cambio dos veces.
    await cliente.query("SELECT pg_advisory_xact_lock(hashtext('rol_avisos'), $1::int)", [usuarioId]);
    const { rows } = await cliente.query<UltimoCambio>(
      `SELECT DISTINCT ON (rol) id, rol, tipo, celebracion_vista_en IS NOT NULL AS vista
         FROM rol_avisos WHERE usuario_id = $1 ORDER BY rol, id DESC`,
      [usuarioId],
    );
    const ultimo = new Map(rows.map((r) => [r.rol, r]));
    for (const rol of ROLES_DEL_AVATAR) {
      const vigente = roles.has(rol);
      const u = ultimo.get(rol);
      if (!u) {
        await guardar(cliente, usuarioId, rol, vigente ? "ganado" : "perdido", true);
      } else if (vigente && u.tipo === "perdido") {
        // La pérdida sin ver se cancela con la recuperación: no hay nada que contar.
        if (!u.vista) await marcarVisto(cliente, u.id);
        await guardar(cliente, usuarioId, rol, "ganado", !u.vista);
      } else if (!vigente && u.tipo === "ganado") {
        if (!u.vista) {
          await marcarVisto(cliente, u.id);
          await guardar(cliente, usuarioId, rol, "perdido", true);
        } else {
          const llevaba = objetosDelRol(rol).some((o) => puestos.has(o.clave)) || (color !== null && rolDelColorDeTunica(color) === rol);
          await guardar(cliente, usuarioId, rol, "perdido", !llevaba);
        }
      }
    }
    await cliente.query("COMMIT");
  } catch (error) {
    await cliente.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }
}

/** Nombre de la campaña que hoy da el rol (la tocada más reciente), para decir «aceptó "X"». */
async function campanaDelRol(usuarioId: number | string, rol: RolDelAvatar): Promise<string | null> {
  if (rol === "creador") {
    const { rows } = await pool.query<{ name: string }>(
      `SELECT name FROM campanas WHERE creator_id = $1 AND status = ANY($2::text[]) ORDER BY updated_at DESC LIMIT 1`,
      [usuarioId, ESTADOS_VIGENTES],
    );
    return rows[0]?.name ?? null;
  }
  if (rol === "revisor") {
    const { rows } = await pool.query<{ name: string }>(
      `SELECT c.name FROM campana_revisores cr JOIN campanas c ON c.id = cr.campana_id
        WHERE cr.usuario_id = $1 AND cr.estado = 'aceptado' AND c.status = ANY($2::text[])
        ORDER BY c.updated_at DESC LIMIT 1`,
      [usuarioId, ESTADOS_VIGENTES],
    );
    return rows[0]?.name ?? null;
  }
  return null;
}

/**
 * Las ventanas de rol por celebrar: sincroniza y arma una de roles ganados y una de roles perdidos. Nunca lanza: si algo
 * falla, no hay ventanas de rol esta vez y lo demás de la cola sigue igual.
 */
export async function rolesPorCelebrar(usuarioId: number | string): Promise<{ ganados: CelebracionDeRol | null; perdidos: CelebracionDeRol | null }> {
  const nada = { ganados: null, perdidos: null };
  try {
    await sincronizarRolesDeLaCuenta(usuarioId);
    const { rows } = await pool.query<{ id: number; rol: RolDelAvatar; tipo: "ganado" | "perdido" }>(
      `SELECT id, rol, tipo FROM rol_avisos WHERE usuario_id = $1 AND celebracion_vista_en IS NULL ORDER BY id`,
      [usuarioId],
    );
    if (rows.length === 0) return nada;
    const [puestos, color] = await Promise.all([objetosPuestosDeLaCuenta(usuarioId), colorDeTunicaGuardado(usuarioId)]);
    const armar = async (tipo: "ganado" | "perdido"): Promise<CelebracionDeRol | null> => {
      const filas = rows.filter((r) => r.tipo === tipo);
      if (filas.length === 0) return null;
      const roles = [];
      for (const rol of ROLES_DEL_AVATAR) {
        if (!filas.some((f) => f.rol === rol)) continue;
        const delRol = objetosDelRol(rol);
        roles.push({
          rol,
          campana: tipo === "ganado" ? await campanaDelRol(usuarioId, rol) : null,
          objetos: (tipo === "ganado" ? delRol : delRol.filter((o) => puestos.has(o.clave))).map((o) => o.nombre),
          tunica: tipo === "ganado" ? coloresDeTunicaDelRol(rol).length > 0 : color !== null && rolDelColorDeTunica(color) === rol,
        });
      }
      return { ids: filas.map((f) => f.id), tipo, roles };
    };
    return { ganados: await armar("ganado"), perdidos: await armar("perdido") };
  } catch (error) {
    console.error(`Error leyendo los cambios de rol del usuario ${usuarioId}`, error);
    return nada;
  }
}

/** Marca vistas las ventanas de rol cerradas. Solo las de la persona y solo las que seguían pendientes. */
export async function marcarRolesVistos(usuarioId: number | string, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  await pool.query(
    `UPDATE rol_avisos SET celebracion_vista_en = NOW() WHERE usuario_id = $1 AND id = ANY($2::int[]) AND celebracion_vista_en IS NULL`,
    [usuarioId, ids],
  );
}
