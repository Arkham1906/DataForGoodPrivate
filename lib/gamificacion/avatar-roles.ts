// Roles vigentes de la cuenta para el avatar (2026-12-11; decisiones del 9 y 10 dic, claude/decisiones-avatar-roles-2026-12-09.md).
// Un objeto de rol (lib/datos/objetos-rol.json) se lleva solo mientras el rol está vigente; al perderlo se queda
// guardado (no se borra lo equipado) y vuelve con el rol. Solo servidor.
//   - creador: tiene una campaña propia aceptada, activa o pausada (una finalizada o rechazada ya no cuenta).
//   - revisor: tiene una asignación aceptada en una campaña aceptada, activa o pausada. Es la misma regla que la del
//     creador y solo vale para el avatar: los permisos de revisión (getSessionUser) no cambian.
//   - supervisor: lo asigna el SuperUsuario (usuario_roles).

import { pool } from "@/lib/db";
import type { RolDelAvatar } from "./objetos-avatar";

const ESTADOS_VIGENTES = ["aceptada", "activa", "pausada"];

export async function rolesDelAvatar(usuarioId: number | string): Promise<Set<RolDelAvatar>> {
  const { rows } = await pool.query<{ creador: boolean; revisor: boolean; supervisor: boolean }>(
    `SELECT
        EXISTS (SELECT 1 FROM campanas c WHERE c.creator_id = $1 AND c.status = ANY($2::text[])) AS creador,
        EXISTS (SELECT 1 FROM campana_revisores cr JOIN campanas c ON c.id = cr.campana_id
                 WHERE cr.usuario_id = $1 AND cr.estado = 'aceptado' AND c.status = ANY($2::text[])) AS revisor,
        EXISTS (SELECT 1 FROM usuario_roles ur WHERE ur.usuario_id = $1 AND ur.rol = 'supervisor') AS supervisor`,
    [usuarioId, ESTADOS_VIGENTES],
  );
  const fila = rows[0];
  const roles = new Set<RolDelAvatar>();
  if (fila?.creador) roles.add("creador");
  if (fila?.revisor) roles.add("revisor");
  if (fila?.supervisor) roles.add("supervisor");
  return roles;
}
