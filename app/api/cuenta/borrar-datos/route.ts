import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { borrarAportesDelUsuario, borrarDatosDelPerfil, DatosCambiaron, resumenDeBorrado } from "@/lib/usuarios/borrar-datos";

export async function GET() {
  const usuario = await getSessionUser();
  if (!usuario) return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  try {
    return NextResponse.json(await resumenDeBorrado(usuario.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("No se pudo consultar el resumen de borrado", error);
    return NextResponse.json({ error: "No se pudieron consultar tus aportes" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const usuario = await getSessionUser();
  if (!usuario) return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const frase = body?.tipo === "perfil" ? "BORRAR PERFIL" : body?.tipo === "aportes" ? "BORRAR APORTES" : null;
  if (!frase || body?.confirmacion !== frase) return NextResponse.json({ error: "Escribe la confirmación indicada" }, { status: 400 });
  try {
    if (body.tipo === "perfil") {
      await borrarDatosDelPerfil(usuario.id);
      return NextResponse.json({ message: "Los datos de tu perfil se borraron" });
    }
    const resumen = body.resumen;
    if (!resumen || ![resumen.eliminables, resumen.archivados, resumen.conservados].every((n) => Number.isSafeInteger(n) && n >= 0)) {
      return NextResponse.json({ error: "Consulta primero el resumen de tus aportes" }, { status: 400 });
    }
    return NextResponse.json(await borrarAportesDelUsuario(usuario.id, resumen));
  } catch (error) {
    console.error("No se pudieron borrar los datos", error);
    return NextResponse.json({ error: error instanceof DatosCambiaron ? error.message : "No se pudieron borrar los datos. Inténtalo de nuevo." },
      { status: error instanceof DatosCambiaron ? 409 : 500 });
  }
}
