import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { borrarCampanasDeCuenta } from "@/lib/campanas/borrar-campanas-de-cuenta";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const resultado = await borrarCampanasDeCuenta(Number(user.id), {
      confirmacion: body.confirmacion,
      campanaIds: body.campanaIds,
    });
    if (!resultado.ok) {
      return NextResponse.json({ error: resultado.error }, { status: resultado.status });
    }
    return NextResponse.json({ data: { borradas: resultado.borradas, enCustodia: resultado.enCustodia } });
  } catch (error) {
    console.error("Error borrando campañas desde Mi cuenta", error);
    return NextResponse.json({ error: "No se pudieron borrar y transferir tus campañas." }, { status: 500 });
  }
}