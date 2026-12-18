// Roles vigentes de la cuenta para el avatar (2026-12-11; decisiones del 9 y 10 dic, claude/decisiones-avatar-roles-2026-12-09.md).
// Un objeto de rol (lib/datos/objetos-rol.json) se lleva solo mientras el rol está vigente; al perderlo se queda
// guardado (no se borra lo equipado) y vuelve con el rol. Solo servidor.
//   - creador: tiene una campaña propia aceptada, activa o pausada (una finalizada o rechazada ya no cuenta).
//   - revisor: tiene una asignación aceptada en una campaña aceptada, activa o pausada. Es la misma regla que la del
//     creador y solo vale para el avatar: los permisos de revisión (getSessionUser) no cambian.
//   - supervisor: lo asigna el SuperUsuario (usuario_roles).
//   - semanal (2026-12-15, reto semanal): completó las misiones semanales de ESTA semana (lunes a domingo, Tepic), sin
//     contar la sorpresa. Es estricto: el lunes se pierde y vuelve al completar las de la semana nueva. Una misión que se
//     acepta tarde cuenta para la semana de su periodo, no para la de hoy.

import { pool } from "@/lib/db";
import { GRUPO_DE_LA_SORPRESA } from "./misiones-sorpresa";
import { OBJETOS_DE_ROL, type RolDelAvatar } from "./objetos-avatar";

const ESTADOS_VIGENTES = ["aceptada", "activa", "pausada"];

/** True si todas las semanales normales de la semana en curso están completadas (y hay al menos una). */
export async function retoSemanalCompleto(usuarioId: number | string): Promise<boolean> {
  const { rows } = await pool.query<{ completo: boolean }>(
    `SELECT COUNT(*) > 0 AND COUNT(*) = COUNT(i.completada_en) AS completo
       FROM mision_instancias i JOIN misiones m ON m.id = i.mision_id
      WHERE i.usuario_id = $1 AND m.periodicidad = 'semanal' AND m.grupo IS DISTINCT FROM $2
        AND i.periodo_inicio <= NOW() AND i.periodo_fin > NOW()`,
    [usuarioId, GRUPO_DE_LA_SORPRESA],
  );
  return rows[0]?.completo === true;
}

/**
 * Roles que dio el panel de pruebas (2026-12-17): «Desbloquear todos los objetos» también guarda los objetos de rol
 * (clave de idempotencia «prueba:…»), y aquí cuentan como si la cuenta tuviera ese rol, para que se vean, se puedan
 * poner y den sus colores de túnica. Sin el panel (PRUEBAS_DE_GAMIFICACION) nadie tiene esas filas; «Quitar objetos»
 * las borra y todo vuelve a depender de los roles reales.
 */
async function rolesDePrueba(usuarioId: number | string): Promise<RolDelAvatar[]> {
  const { rows } = await pool.query<{ clave: string }>(
    `SELECT o.clave FROM usuario_objetos uo JOIN objetos o ON o.id = uo.objeto_id
      WHERE uo.usuario_id = $1 AND o.origen = 'rol' AND uo.clave_idempotencia LIKE 'prueba:%'`,
    [usuarioId],
  );
  const claves = new Set(rows.map((r) => r.clave));
  return OBJETOS_DE_ROL.flatMap((o) => (o.rol && claves.has(o.clave) ? [o.rol] : []));
}

export async function rolesDelAvatar(usuarioId: number | string): Promise<Set<RolDelAvatar>> {
  const [{ rows }, semanal, deprueba] = await Promise.all([
    pool.query<{ creador: boolean; revisor: boolean; supervisor: boolean }>(
      `SELECT
        EXISTS (SELECT 1 FROM campanas c WHERE c.creator_id = $1 AND c.status = ANY($2::text[])) AS creador,
        EXISTS (SELECT 1 FROM campana_revisores cr JOIN campanas c ON c.id = cr.campana_id
                 WHERE cr.usuario_id = $1 AND cr.estado = 'aceptado' AND c.status = ANY($2::text[])) AS revisor,
        EXISTS (SELECT 1 FROM usuario_roles ur WHERE ur.usuario_id = $1 AND ur.rol = 'supervisor') AS supervisor`,
      [usuarioId, ESTADOS_VIGENTES],
    ),
    retoSemanalCompleto(usuarioId),
    rolesDePrueba(usuarioId),
  ]);
  const fila = rows[0];
  const roles = new Set<RolDelAvatar>();
  if (fila?.creador) roles.add("creador");
  if (fila?.revisor) roles.add("revisor");
  if (fila?.supervisor) roles.add("supervisor");
  if (semanal) roles.add("semanal");
  for (const rol of deprueba) roles.add(rol);
  return roles;
}
