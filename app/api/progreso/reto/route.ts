// /api/progreso/reto — el Reto del día de quien tiene la sesión (2026-12-04; lienzo «6. Reto del día»). Lo piden el chip
// del reto, la tarjeta de Inicio y la ventana de la cola de celebraciones.
//   GET: cómo va hoy (RetoDeHoy). El reloj es el del servidor.
//   POST { accion: "empezar" | "mastarde" }: arranca el reloj (una sola vez al día) o deja la ventana para después.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import {
  dejarElRetoParaDespues,
  empezarReto,
  retoDeHoy,
} from "@/lib/gamificacion/reto-del-dia";

export async function GET() {
  const user = await getSessionUser();
  if (!user)
    return NextResponse.json(
      { error: "Debes iniciar sesion" },
      { status: 401 },
    );
  return NextResponse.json(await retoDeHoy(Number(user.id)), {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user)
    return NextResponse.json(
      { error: "Debes iniciar sesion" },
      { status: 401 },
    );
  const { accion } = (await request.json().catch(() => ({}))) as {
    accion?: unknown;
  };
  if (accion === "empezar")
    return NextResponse.json(await empezarReto(Number(user.id)));
  if (accion === "mastarde") {
    await dejarElRetoParaDespues(Number(user.id));
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
}
