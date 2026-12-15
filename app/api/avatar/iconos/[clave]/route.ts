// GET /api/avatar/iconos/<clave>?v=<huella> — icono de un objeto del avatar de la cuenta propia (2026-11-29), para las
// casillas del inventario de «Avatar» (/progreso/avatar). Solo con sesión y solo de un objeto que la persona ya tiene:
// de uno que aún no gana responde 404, igual que si no existiera (RNF-GAM-14). El icono se recorta de la capa del
// objeto (lib/gamificacion/avatar-iconos.ts). La URL lleva ?v=<huella>, que cambia con cada render: se guarda mucho tiempo.
// Peinados (2026-12-03): /api/avatar/iconos/peinado-<cuerpo>-<peinado>-t<piel>?c=<color de pelo>, la cabeza con ese
// peinado, esa piel y ese color (2026-12-06; sin color, el de por defecto), para «Cómo te ves». Bigotes y barbas:
// /api/avatar/iconos/vello-<bigote|barba>-<tipo | ninguno>-<cuerpo>-t<piel>?c=<color>. No se ganan: los ve cualquiera con sesión.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { objetosDeLaCuenta } from "@/lib/gamificacion/avatar";
import { componerIcono, componerIconoDePeinado, componerIconoDeVello } from "@/lib/gamificacion/avatar-iconos";
import { COLORES_DE_PELO, COLOR_DE_PELO_POR_DEFECTO, type ColorDePelo, type Cuerpo } from "@/lib/gamificacion/avatar-capas";

const PEINADO = /^peinado-(masculino|mujer|otro)-([a-z]{2,20})-t([1-3])$/;
// Bigotes y barbas (2026-12-06): vello-<bigote|barba>-<tipo | ninguno>-<cuerpo>-t<piel>?c=<color de pelo>.
const VELLO = /^vello-(bigote|barba)-([a-z]{2,10})-(masculino|mujer|otro)-t([1-3])$/;

export async function GET(request: Request, context: { params: Promise<{ clave: string }> }) {
  const noEncontrado = () => NextResponse.json({ error: "No existe ese icono" }, { status: 404 });
  const usuario = await getSessionUser();
  if (!usuario) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });
  try {
    const { clave } = await context.params;
    const peinado = PEINADO.exec(clave);
    const vello = VELLO.exec(clave);
    let imagen: Buffer | null;
    if (vello) {
      const color = new URL(request.url).searchParams.get("c") ?? COLOR_DE_PELO_POR_DEFECTO;
      if (!(COLORES_DE_PELO as readonly string[]).includes(color)) return noEncontrado();
      const tipo = vello[2] === "ninguno" || vello[2] === "ninguna" ? null : vello[2];
      imagen = await componerIconoDeVello(vello[1] as "bigote" | "barba", tipo, vello[3] as Cuerpo, Number(vello[4]), color as ColorDePelo);
    } else if (peinado) {
      const color = new URL(request.url).searchParams.get("c") ?? COLOR_DE_PELO_POR_DEFECTO;
      if (!(COLORES_DE_PELO as readonly string[]).includes(color)) return noEncontrado();
      imagen = await componerIconoDePeinado(peinado[1] as Cuerpo, peinado[2], Number(peinado[3]), color as ColorDePelo);
    } else {
      if (!/^[a-z0-9]{2,30}$/.test(clave)) return noEncontrado();
      // El ajolote (premio del reto semanal, 2026-12-15) es público: se muestra de ejemplo en la ayuda aunque aún no se gane.
      if (clave !== "ajolote") {
        const objetos = await objetosDeLaCuenta(usuario.id);
        if (!objetos.some((o) => o.clave === clave)) return noEncontrado();
      }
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
