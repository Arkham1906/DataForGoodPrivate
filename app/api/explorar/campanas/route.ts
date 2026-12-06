import type { NextRequest } from "next/server";
import { buscarCampanasParaExplorar } from "@/lib/campanas/publicas";
import { busquedaDeLaUrl, opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import { NOMBRES_DE_ESTADOS } from "@/lib/mexico-geo";

export async function GET(request: NextRequest) {
  const nombre = busquedaDeLaUrl(request.nextUrl.searchParams.get("q"));
  if (!nombre) return Response.json({ data: [] });
  const tematica = request.nextUrl.searchParams.get("tematica")?.trim() || undefined;
  const locationState = opcionDeLaUrl(request.nextUrl.searchParams.get("estado"), NOMBRES_DE_ESTADOS) || undefined;

  try {
    const data = await buscarCampanasParaExplorar({ nombre, tematica, locationState, orden: "recientes" }, { propagarError: true });
    return Response.json({ data });
  } catch (error) {
    console.error("Error buscando campañas públicas", error);
    return Response.json({ error: "No se pudo completar la búsqueda." }, { status: 503 });
  }
}
