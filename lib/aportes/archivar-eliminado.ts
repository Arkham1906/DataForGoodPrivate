import type { PoolClient } from "pg";

/**
 * Con el aporte bloqueado, guarda su historial antes del borrado. Los aceptados conservan su archivo.
 * `porSuperUsuario` (2026-12-14): lo borra el SuperUsuario y no quien lo envió, con su motivo.
 */
export async function archivarAporteEliminado(
  client: PoolClient,
  id: number | string,
  porSuperUsuario?: { motivo: string },
): Promise<void> {
  const registro = await client.query(
    `INSERT INTO aportes_eliminados
       (aporte_id, campana_id, campana_nombre, usuario_id, participante, tipo, estado, resumen,
        con_archivo, enviado_en, contenido, archivo_id, por_superusuario, motivo)
     SELECT a.id, a.campaign_id, c.name, a.user_id, a.participant_name, a.file_type, a.status,
            LEFT(a.description, 90), a.archivo_id IS NOT NULL, a.submitted_at,
            CASE WHEN a.status = 'aceptado' THEN to_jsonb(a) || jsonb_build_object(
              'respuestas', COALESCE((SELECT jsonb_agg(to_jsonb(r) || jsonb_build_object('opcion', to_jsonb(o)))
                FROM aporte_respuestas r JOIN checklist_opciones o ON o.id = r.opcion_id WHERE r.aporte_id = a.id), '[]'::jsonb)) END,
            CASE WHEN a.status = 'aceptado' THEN a.archivo_id END, $2::boolean, $3::text
       FROM aportes a JOIN campanas c ON c.id = a.campaign_id WHERE a.id = $1`,
    [id, Boolean(porSuperUsuario), porSuperUsuario?.motivo ?? null],
  );
  if (registro.rowCount !== 1) throw new Error("No se pudo guardar el aporte en el historial");
  // El trigger de DELETE borra OLD.archivo_id. La custodia pasa al historial antes de borrar el aporte.
  await client.query(`UPDATE aportes SET archivo_id = NULL WHERE id = $1 AND status = 'aceptado'`, [id]);
}
