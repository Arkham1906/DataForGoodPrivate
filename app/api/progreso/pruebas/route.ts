// /api/progreso/pruebas — herramientas de prueba de la gamificación (2026-12-04; panel flotante 2026-12-05). Apagadas (404) salvo con
// PRUEBAS_DE_GAMIFICACION=1 en el entorno. Cada persona actúa solo sobre su cuenta. Ver lib/gamificacion/pruebas.ts.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { ACCIONES_DE_PRUEBA, ejecutarPrueba, pruebasHabilitadas, type AccionDePrueba } from "@/lib/gamificacion/pruebas";

// POST { accion, medalla? }: ejecuta una prueba (lista en ACCIONES_DE_PRUEBA). Responde { mensaje, racha? }.
export async function POST(request: Request) {
  if (!pruebasHabilitadas()) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });
    const { accion, medalla } = (await request.json().catch(() => ({}))) as { accion?: unknown; medalla?: unknown };
    if (!(ACCIONES_DE_PRUEBA as readonly unknown[]).includes(accion)) return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
    const resultado = await ejecutarPrueba(Number(user.id), accion as AccionDePrueba, {
      medalla: typeof medalla === "string" && /^[a-z0-9_]{1,60}$/.test(medalla) ? medalla : undefined,
    });
    return NextResponse.json({ ok: true, ...resultado });
  } catch (error) {
    console.error("Error en las herramientas de prueba", error);
    return NextResponse.json({ error: "No se pudo ejecutar la prueba" }, { status: 500 });
  }
}
