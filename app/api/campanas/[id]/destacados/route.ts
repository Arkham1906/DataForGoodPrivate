// GET /api/campanas/[id]/destacados — los aportes destacados de la campaña (RF-GAM-110 rehecho, 2026-12-06): los 3
// aceptados con la calificación más alta (lib/aportes/destacados.ts). Público, como la ficha de la campaña: solo
// devuelve aportes de campañas visibles (activa, pausada o finalizada); de otra, una lista vacía.

import { NextResponse } from "next/server";
import { aportesDestacadosDe } from "@/lib/aportes/destacados";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Campaña no válida" }, { status: 400 });
    return NextResponse.json({ data: await aportesDestacadosDe(id) });
  } catch (error) {
    console.error("Error leyendo los aportes destacados", error);
    return NextResponse.json({ error: "No se pudieron cargar los aportes destacados" }, { status: 500 });
  }
}
