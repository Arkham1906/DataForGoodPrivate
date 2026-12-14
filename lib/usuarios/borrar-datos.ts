import { pool } from "@/lib/db";
import { borrarArchivo } from "@/lib/minio";
import { archivarAporteEliminado } from "@/lib/aportes/archivar-eliminado";
import { recalcularContadores } from "@/lib/aportes/comun";

export type ResumenDeBorrado = { eliminables: number; archivados: number; conservados: number };

export class DatosCambiaron extends Error {}

export async function resumenDeBorrado(usuarioId: number): Promise<ResumenDeBorrado> {
  const { rows: [r] } = await pool.query<ResumenDeBorrado>(
    `SELECT COUNT(*) FILTER (WHERE c.status <> 'finalizada')::int AS eliminables,
            COUNT(*) FILTER (WHERE c.status <> 'finalizada' AND a.status = 'aceptado')::int AS archivados,
            COUNT(*) FILTER (WHERE c.status = 'finalizada')::int AS conservados
     FROM aportes a JOIN campanas c ON c.id = a.campaign_id WHERE a.user_id = $1`, [usuarioId]);
  return r;
}

export async function borrarDatosDelPerfil(usuarioId: number): Promise<void> {
  const client = await pool.connect();
  let foto: string | null = null;
  try {
    await client.query("BEGIN");
    const { rows: [u] } = await client.query<{ avatar_foto: string | null }>(
      `SELECT avatar_foto FROM usuarios WHERE id = $1 FOR UPDATE`, [usuarioId]);
    if (!u) throw new Error("Cuenta no encontrada");
    foto = u.avatar_foto;
    await client.query(
      `UPDATE usuarios SET state = NULL, city = NULL, specialty = NULL, organizacion = NULL,
       intereses = '[]'::jsonb, intereses_texto = NULL, avatar = NULL, avatar_foto = NULL, updated_at = NOW()
       WHERE id = $1`, [usuarioId]);
    for (const tabla of ["usuario_etiquetas", "usuario_zona_detectada", "usuario_avisos_de_zona", "usuario_avatar", "usuario_preferencias"]) {
      await client.query(`DELETE FROM ${tabla} WHERE usuario_id = $1`, [usuarioId]);
    }
    await client.query(`INSERT INTO usuario_preferencias (usuario_id) VALUES ($1)`, [usuarioId]);
    await client.query(
      `INSERT INTO audit_log (actor_tipo, actor_id, accion, objetivo_tipo, objetivo_id)
       VALUES ('usuario', $1, 'usuario.borrar_perfil', 'usuario', $2)`, [usuarioId, String(usuarioId)]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
  if (foto) await borrarArchivo(foto).catch((e) => console.error("No se pudo limpiar la foto del perfil", e));
}

export async function borrarAportesDelUsuario(usuarioId: number, esperado: ResumenDeBorrado): Promise<ResumenDeBorrado> {
  const client = await pool.connect();
  const archivosABorrar: string[] = [];
  let resumen: ResumenDeBorrado;
  try {
    await client.query("BEGIN");
    // Mismo orden de bloqueo que edición/revisión: campaña y después aporte.
    const campanas = await client.query<{ id: number }>(
      `SELECT id FROM campanas WHERE id IN (SELECT campaign_id FROM aportes WHERE user_id = $1)
       ORDER BY id FOR NO KEY UPDATE`, [usuarioId]);
    const { rows } = await client.query<{
      id: number; campaign_id: number; status: string; finalizada: boolean; ruta: string | null; borrado_en: Date | null;
    }>(`SELECT a.id, a.campaign_id, a.status, c.status = 'finalizada' AS finalizada,
              ar.ruta, ar.borrado_en
       FROM aportes a JOIN campanas c ON c.id = a.campaign_id LEFT JOIN archivos ar ON ar.id = a.archivo_id
       WHERE a.user_id = $1 AND a.campaign_id = ANY($2::int[]) ORDER BY a.id FOR UPDATE OF a`, [usuarioId, campanas.rows.map((c) => c.id)]);
    const eliminables = rows.filter((a) => !a.finalizada);
    resumen = { eliminables: eliminables.length, archivados: eliminables.filter((a) => a.status === "aceptado").length,
      conservados: rows.length - eliminables.length };
    if (resumen.eliminables !== esperado.eliminables || resumen.archivados !== esperado.archivados || resumen.conservados !== esperado.conservados) {
      throw new DatosCambiaron("Tus aportes cambiaron. Vuelve a abrir la confirmación para revisar las cantidades.");
    }
    for (const aporte of eliminables) {
      await archivarAporteEliminado(client, aporte.id);
      await client.query(`DELETE FROM aportes WHERE id = $1 AND user_id = $2`, [aporte.id, usuarioId]);
      if (aporte.status !== "aceptado" && aporte.ruta && !aporte.borrado_en) archivosABorrar.push(aporte.ruta);
    }
    for (const id of new Set(eliminables.map((a) => a.campaign_id))) await recalcularContadores(id, client);
    await client.query(
      `INSERT INTO audit_log (actor_tipo, actor_id, accion, objetivo_tipo, objetivo_id, detalle)
       VALUES ('usuario', $1, 'usuario.borrar_aportes', 'usuario', $2, $3::jsonb)`,
      [usuarioId, String(usuarioId), JSON.stringify(resumen)]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
  await Promise.all(archivosABorrar.map((ruta) => borrarArchivo(ruta).catch((e) => console.error("No se pudo limpiar el archivo eliminado", e))));
  return resumen;
}
