// /api/progreso/reto — el Reto del día de quien tiene la sesión (2026-12-04; lienzo «6. Reto del día»). Lo piden el chip
// del reto, la tarjeta de Inicio y la ventana de la cola de celebraciones.
//   GET: cómo va hoy (RetoDeHoy). El reloj es el del servidor.
//   POST { accion: "empezar" | "mastarde" | "cambiar", cual?: 0..2 }: arranca el reloj (una sola vez al día), deja la ventana para
//   después o cambia la misión de ahora (v2, 2026-12-06). { accion: "recompensa", objeto: "potenciador" | "protector" }:
//   elige la recompensa al completar 3 misiones.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import {
  cambiarMision,
  dejarElRetoParaDespues,
  empezarReto,
  retoDeHoy,
} from "@/lib/gamificacion/reto-del-dia";
import { elegirRecompensaDelReto } from "@/lib/gamificacion/inventario";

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
  const { accion, objeto, cual } = (await request.json().catch(() => ({}))) as {
    accion?: unknown;
    objeto?: unknown;
    cual?: unknown;
  };
  if (accion === "cambiar") {
    return NextResponse.json(await cambiarMision(Number(user.id), typeof cual === "number" ? cual : 0));
  }
  if (accion === "recompensa") {
    if (objeto !== "potenciador" && objeto !== "protector") {
      return NextResponse.json({ error: "Elige potenciador o protector" }, { status: 400 });
    }
    const resultado = await elegirRecompensaDelReto(Number(user.id), objeto);
    if (!resultado) return NextResponse.json({ error: "No hay recompensa por elegir" }, { status: 409 });
    return NextResponse.json({ resultado });
  }
  if (accion === "empezar")
    return NextResponse.json(await empezarReto(Number(user.id)));
  if (accion === "mastarde") {
    await dejarElRetoParaDespues(Number(user.id));
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
}
