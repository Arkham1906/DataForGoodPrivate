// Reportes recibidos: solo los de las campañas del supervisor activo asignado.
// No atiende reportes contra sí mismo, presentados por él ni destinados al SuperUsuario.
// Sin supervisor activo los atiende el SuperUsuario, que conserva el acceso global (parámetro NULL).
// La misma condición protege consultas, contadores y acciones de resolución.

import { condicionDeRol } from "@/lib/usuarios/tabla-roles";
import { SQL_SANCION_BLOQUEANTE } from "@/lib/sanciones";

/** El supervisor asignado a la campaña `c` (alias) puede atenderla: tiene el rol, cuenta verificada, sin baja ni sanción. */
export function sqlTieneSupervisorActivo(c: string): string {
  return `EXISTS (
    SELECT 1 FROM usuarios u
    WHERE u.id = ${c}.supervisor_id
      AND ${condicionDeRol("u", "'supervisor'")}
      AND u.email_verificado
      AND u.eliminada_en IS NULL AND u.baja_solicitada_en IS NULL
      AND NOT ${SQL_SANCION_BLOQUEANTE}
  )`;
}

/** La campaña `c` no tiene quién atienda sus reportes de aportes: van a todos los supervisores. */
export function sqlSinResponsableDeReportes(c: string): string {
  return `(NOT ${c}.supervisado_por_root AND NOT ${sqlTieneSupervisorActivo(c)})`;
}

/**
 * El reporte `r` (de la campaña `c`) le toca al supervisor del parámetro `param` (p. ej. "$2").
 * Con el parámetro en NULL (SuperUsuario) siempre es true.
 * Los reportes iniciados por un supervisor (origen 'supervisor') quedan exclusivamente para el SuperUsuario.
 */
export function sqlReporteVisibleParaSupervisor(r: string, c: string, param: string): string {
  return `(${param}::int IS NULL OR (${r}.origen <> 'supervisor'
    AND ${r}.reportado_por IS DISTINCT FROM ${param}
    AND ${r}.reportado_id IS DISTINCT FROM ${param}
    AND ${c}.supervisor_id = ${param} AND ${sqlTieneSupervisorActivo(c)}))`;
}
