// PATCH /api/progreso/destacados { mostrarDestacados: boolean } — si los aportes de la persona con sesión pueden salir
// como destacados en las campañas (RF-GAM-110 rehecho, 2026-12-06). Lo usa el interruptor de Mi cuenta
// (MostrarMisDestacados.tsx), como PATCH /api/progreso/lideres.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { guardarMostrarDestacados } from "@/lib/aportes/destacados";

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (!body || typeof body.mostrarDestacados !== "boolean" || Object.keys(body).length !== 1) {
      return NextResponse.json({ error: "Manda solo { mostrarDestacados: true | false }" }, { status: 400 });
    }
    await guardarMostrarDestacados(Number(user.id), body.mostrarDestacados);
    return NextResponse.json({ mostrarDestacados: body.mostrarDestacados });
  } catch (error) {
    console.error("Error guardando si muestra sus aportes destacados", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }
}
