import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { hasRootSession } from "@/lib/rootSession";
import { abrirArchivo } from "@/lib/minio";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!await hasRootSession()) return NextResponse.json({ error: "Solo el SuperUsuario puede consultar este historial" }, { status: 403 });
  const { id } = await context.params;
  if (!/^\d{1,9}$/.test(id)) return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });
  try {
    const { rows: [archivo] } = await pool.query<{ ruta: string; nombre_original: string | null }>(
      `SELECT ar.ruta, ar.nombre_original FROM aportes_eliminados e JOIN archivos ar ON ar.id = e.archivo_id
       WHERE e.id = $1 AND ar.borrado_en IS NULL`, [id]);
    if (!archivo) return NextResponse.json({ error: "Archivo no disponible" }, { status: 404 });
    const stream = await abrirArchivo(archivo.ruta);
    return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, { headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(archivo.nombre_original || `aporte-archivado-${id}`)}`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    console.error("No se pudo descargar el aporte archivado", error);
    return NextResponse.json({ error: "No se pudo abrir el archivo" }, { status: 500 });
  }
}
