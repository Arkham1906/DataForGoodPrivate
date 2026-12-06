// GET /api/avatar/participantes/<id>?v=<versión> — figura frontal del avatar de un participante, para su perfil
// (/participantes/[id]). Con sesión, y solo de quien aparece en la clasificación (respeta «ocultarme»); si no, 404.
//
// Caché (2026-12-03): armar la figura cuesta ~0.5 s de CPU, así que no se arma en cada petición.
// - En el servidor, componerFiguraDeParticipante la guarda en memoria por versión (render, etapa y apariencia).
// - En el navegador: la página pide la URL con ?v=<versión>; si coincide con la actual, se guarda un año (immutable),
//   porque cualquier cambio de etapa o de lo que lleva puesto da otra versión y otra URL. Sin ?v= o con una vieja,
//   se responde «no-cache» con ETag: el navegador pregunta y, si no cambió, recibe 304 sin que se arme nada.
// `private`: solo la caché del navegador de quien la pidió, nunca una compartida.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { apareceEnLaClasificacion } from "@/lib/gamificacion/clasificacion";
import { componerFiguraDeParticipante, figuraDeParticipante } from "@/lib/gamificacion/avatar";

const UN_ANO = "private, max-age=31536000, immutable";
const REVALIDAR = "private, no-cache";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await getSessionUser();
  if (!usuario) return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return NextResponse.json({ error: "Participante no encontrado" }, { status: 404 });
  }
  try {
    const participanteId = Number(id);
    if (!(await apareceEnLaClasificacion(participanteId))) {
      return NextResponse.json({ error: "Participante no encontrado" }, { status: 404 });
    }
    const figura = await figuraDeParticipante(participanteId);
    if (!figura) return NextResponse.json({ error: "El avatar aún no tiene imágenes" }, { status: 404 });

    const etag = `"${figura.version}"`;
    const cacheControl = new URL(request.url).searchParams.get("v") === figura.version ? UN_ANO : REVALIDAR;
    const cabeceras = { ETag: etag, "Cache-Control": cacheControl, "X-Content-Type-Options": "nosniff" };
    if (request.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers: cabeceras });

    const imagen = await componerFiguraDeParticipante(figura.etapa, figura.apariencia);
    if (!imagen) return NextResponse.json({ error: "El avatar aún no tiene imágenes" }, { status: 404 });
    return new NextResponse(new Uint8Array(imagen), { headers: { ...cabeceras, "Content-Type": "image/webp" } });
  } catch (error) {
    console.error("Error armando el avatar del participante", error);
    return NextResponse.json({ error: "No se pudo mostrar el avatar" }, { status: 500 });
  }
}
