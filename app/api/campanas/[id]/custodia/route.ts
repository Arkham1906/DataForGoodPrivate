// POST /api/campanas/[id]/custodia — entrega una campaña activa o pausada a la custodia del SuperUsuario.
// Acceso: creador de la campaña con sesión. La operación exige un motivo y conserva el creador original.

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { entregarCampanaACustodia } from "@/lib/campanas/entregar-custodia";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });

    const idParametro = (await params).id;
    if (!/^\d{1,9}$/.test(idParametro)) {
      return NextResponse.json({ error: "El id de la campaña es inválido." }, { status: 400 });
    }
    const id = Number(idParametro);

    const body = await request.json().catch(() => ({}));
    const resultado = await entregarCampanaACustodia(id, Number(user.id), body?.motivo);
    if (!resultado.ok) {
      return NextResponse.json({ error: resultado.error }, { status: resultado.status });
    }
    return NextResponse.json({ message: resultado.mensaje });
  } catch (error) {
    console.error("Error entregando campaña a custodia", error);
    return NextResponse.json({ error: "No se pudo entregar la campaña al SuperUsuario." }, { status: 500 });
  }
}
