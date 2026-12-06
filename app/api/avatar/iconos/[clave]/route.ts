// GET /api/avatar/iconos/<clave>?v=<huella> — icono de un objeto del avatar de la cuenta propia (2026-11-29), para las
// casillas del inventario de «Avatar» (/progreso/avatar). Solo con sesión y solo de un objeto que la persona ya tiene:
// de uno que aún no gana responde 404, igual que si no existiera (RNF-GAM-14). El icono se recorta de la capa del
// objeto (lib/gamificacion/avatar-iconos.ts). La URL lleva ?v=<huella>, que cambia con cada render: se guarda mucho tiempo.
// Peinados (2026-12-03): /api/avatar/iconos/peinado-<cuerpo>-<peinado>-t<piel>, la cabeza con ese peinado y esa piel,
// para «Cómo te ves». No se ganan: los ve cualquiera con sesión.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { objetosDeLaCuenta } from "@/lib/gamificacion/avatar";
import { componerIcono, componerIconoDePeinado } from "@/lib/gamificacion/avatar-iconos";
import type { Cuerpo } from "@/lib/gamificacion/avatar-capas";

const PEINADO = /^peinado-(hombre|mujer)-([a-z]{2,20})-t([1-3])$/;

export async function GET(_request: Request, context: { params: Promise<{ clave: string }> }) {
  const noEncontrado = () => NextResponse.json({ error: "No existe ese icono" }, { status: 404 });
  const usuario = await getSessionUser();
  if (!usuario) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });
  try {
    const { clave } = await context.params;
    const peinado = PEINADO.exec(clave);
    let imagen: Buffer | null;
    if (peinado) {
      imagen = await componerIconoDePeinado(peinado[1] as Cuerpo, peinado[2], Number(peinado[3]));
    } else {
      if (!/^[a-z0-9]{2,30}$/.test(clave)) return noEncontrado();
      const objetos = await objetosDeLaCuenta(usuario.id);
      if (!objetos.some((o) => o.clave === clave)) return noEncontrado();
      imagen = await componerIcono(clave);
    }
    if (!imagen) return noEncontrado();
    return new NextResponse(new Uint8Array(imagen), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Error armando el icono de un objeto del avatar", error);
    return NextResponse.json({ error: "No se pudo armar el icono" }, { status: 500 });
  }
}
