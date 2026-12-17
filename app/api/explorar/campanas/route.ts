import type { NextRequest } from "next/server";
import { buscarCampanasParaExplorar } from "@/lib/campanas/publicas";
import { busquedaDeLaUrl, opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import { NOMBRES_DE_ESTADOS } from "@/lib/mexico-geo";

export async function GET(request: NextRequest) {
  const busqueda = busquedaDeLaUrl(request.nextUrl.searchParams.get("q"));
  if (!busqueda) return Response.json({ data: [] });
  const tematica = request.nextUrl.searchParams.get("tematica")?.trim() || undefined;
  const locationState = opcionDeLaUrl(request.nextUrl.searchParams.get("estado"), NOMBRES_DE_ESTADOS) || undefined;

  try {
    const data = await buscarCampanasParaExplorar({ busqueda, tematica, locationState, orden: "recientes" }, { propagarError: true });
    const hayEnOtraTematica = Boolean(tematica && data.length === 0 && (
      await buscarCampanasParaExplorar({ busqueda, locationState, limite: 1 }, { propagarError: true })
    ).length > 0);
    return Response.json({ data, hayEnOtraTematica });
  } catch (error) {
    console.error("Error buscando campañas públicas", error);
    return Response.json({ error: "No se pudo completar la búsqueda." }, { status: 503 });
  }
}
