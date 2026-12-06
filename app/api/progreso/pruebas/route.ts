// /api/progreso/pruebas — herramientas de prueba de las misiones (2026-12-04). Apagadas (404) salvo con
// PRUEBAS_DE_GAMIFICACION=1 en el entorno. Cada persona actúa solo sobre su cuenta. Ver lib/gamificacion/pruebas.ts.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { ACCIONES_DE_PRUEBA, ejecutarPrueba, pruebasHabilitadas, type AccionDePrueba } from "@/lib/gamificacion/pruebas";

// POST { accion: "reiniciar" | "sorpresa" | "quitarSorpresas" }
export async function POST(request: Request) {
  if (!pruebasHabilitadas()) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });
    const { accion } = (await request.json().catch(() => ({}))) as { accion?: unknown };
    if (!ACCIONES_DE_PRUEBA.includes(accion as AccionDePrueba)) return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
    const mensaje = await ejecutarPrueba(Number(user.id), accion as AccionDePrueba);
    return NextResponse.json({ ok: true, mensaje });
  } catch (error) {
    console.error("Error en las herramientas de prueba", error);
    return NextResponse.json({ error: "No se pudo ejecutar la prueba" }, { status: 500 });
  }
}
