// GET /api/avatar/capas/<ruta del manifiesto>?v=<huella> — una hoja de capas del avatar (2026-11-29), p. ej.
// /api/avatar/capas/frente/etapa_otro_e1.webp. Las capas de pelo y vello (peinado, pelobajo, bigote, barba) se piden con
// &c=<color de pelo> y salen teñidas (lib/gamificacion/avatar-tinte.ts); sin color, con el de por defecto. La capa de etapa
// puede pedirse con &t=<color de túnica> y &k=<color de capa>: sale con la túnica, la capa (etapas 5 y 6) y el aro del
// pedestal teñidos con sus máscaras, solo si la persona tiene hoy el rol que da cada color. Solo con sesión, si la etapa de la capa ya está alcanzada
// (RNF-GAM-14) y, si es de un objeto, si la persona lo tiene; si no, 404, igual que si no existiera. Solo se sirven archivos listados en el manifiesto.

import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { capaVisible, leerManifiesto, rutaDeArchivo } from "@/lib/gamificacion/avatar-capas";
import { COLORES_DE_PELO, COLOR_DE_PELO_POR_DEFECTO, type ColorDePelo } from "@/lib/gamificacion/avatar-figura";
import { capaConPelo, capaTintada, etapaTintada, tintesDeLaEtapa } from "@/lib/gamificacion/avatar-tinte";
import { esColorDeTunica, rolDelColorDeTunica, type ColorDeTunica } from "@/lib/gamificacion/avatar-tunica";
import { rolesDelAvatar } from "@/lib/gamificacion/avatar-roles";
import { etapaDeLaCuenta, objetosDeLaCuenta } from "@/lib/gamificacion/avatar";

export async function GET(request: Request, context: { params: Promise<{ ruta: string[] }> }) {
  const noEncontrada = () => NextResponse.json({ error: "No existe esa imagen" }, { status: 404 });
  const usuario = await getSessionUser();
  if (!usuario) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });
  try {
    const { ruta } = await context.params;
    const datos = await leerManifiesto();
    if (!datos) return noEncontrada();
    const archivo = rutaDeArchivo(datos.manifiesto, ruta.join("/"));
    if (!archivo) return noEncontrada();
    const [etapa, objetos] = await Promise.all([etapaDeLaCuenta(usuario.id), objetosDeLaCuenta(usuario.id)]);
    if (!capaVisible(archivo.clave, etapa, new Set(objetos.map((o) => o.clave)))) return noEncontrada();
    let cuerpo: Buffer;
    const parametros = new URL(request.url).searchParams;
    const tunica = archivo.clave.startsWith("etapa/") ? parametros.get("t") : null;
    const capaDeColor = archivo.clave.startsWith("etapa/") ? parametros.get("k") : null;
    if (tunica !== null || capaDeColor !== null) {
      const colores = [tunica, capaDeColor].filter((c): c is string => c !== null);
      if (!colores.every(esColorDeTunica)) return noEncontrada();
      const roles = await rolesDelAvatar(usuario.id);
      if (!colores.every((c) => roles.has(rolDelColorDeTunica(c as ColorDeTunica)))) return noEncontrada();
      const tintes = tintesDeLaEtapa(datos.manifiesto, archivo.clave, ruta[0] === "espalda" ? "espalda" : "frente", {
        tunica: tunica as ColorDeTunica | null,
        capa: capaDeColor as ColorDeTunica | null,
      });
      cuerpo = tintes.length > 0 ? await etapaTintada(archivo.ruta, tintes) : await readFile(archivo.ruta);
    } else if (capaConPelo(archivo.clave)) {
      const pedido = new URL(request.url).searchParams.get("c") ?? COLOR_DE_PELO_POR_DEFECTO;
      if (!(COLORES_DE_PELO as readonly string[]).includes(pedido)) return noEncontrada();
      cuerpo = await capaTintada(archivo.ruta, pedido as ColorDePelo);
    } else {
      cuerpo = await readFile(archivo.ruta);
    }
    return new NextResponse(new Uint8Array(cuerpo), {
      headers: {
        "Content-Type": "image/webp",
        // La URL lleva ?v=<huella>, que cambia con cada render: se puede guardar mucho tiempo, solo en el navegador.
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Error leyendo una capa del avatar", error);
    return NextResponse.json({ error: "No se pudo leer la imagen" }, { status: 500 });
  }
}
