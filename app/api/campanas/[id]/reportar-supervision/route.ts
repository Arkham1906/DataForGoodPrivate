import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { reportarCampana } from "@/lib/reportes/reportes";

// El destino lo decide el servidor. Se puede reportar antes de dictaminar:
// no toma la campaña, no la rechaza ni sanciona al creador.
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
    if (!user.role.includes("supervisor")) {
      return NextResponse.json({ error: "Solo un supervisor puede enviar este reporte" }, { status: 403 });
    }
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Los datos del reporte no son válidos" }, { status: 400 });
    }
    const resultado = await reportarCampana({
      campanaId: Number(id), usuarioId: Number(user.id),
      motivo: body.motivo, descripcion: body.descripcion, desdeSupervision: true,
    });
    if (!resultado.ok) return NextResponse.json({
      error: resultado.error,
      ...(resultado.status === 409 ? { message: "Ya reportaste esta campaña. El reporte quedó registrado; recarga para consultar su estado." } : {}),
    }, { status: resultado.status });
    return NextResponse.json({ message: "Reporte enviado. Pendiente de revisión por el SuperUsuario." }, { status: 201 });
  } catch (error) {
    console.error("Error reportando desde supervisión", error);
    return NextResponse.json({ error: "No se pudo enviar el reporte" }, { status: 500 });
  }
}
