// PATCH /api/usuarios/[id]/preferencias — Preferencias de "Comunicación y notificaciones" de /cuenta
// (solo la cuenta propia). Body con una o varias de: avisosCampanasNuevas, avisosAportes,
// recordatorioSemanal, resumenMensual y notificaciones (el interruptor general, 2026-10-19) (booleanos). Lista y columnas en lib/usuarios/preferencias-opciones.ts.
// Y avisosDeProgreso (2026-12-06, RF-GAM-61): { rangos?, medallas?, misiones?, racha?, reto?, objetos? } booleanos, que se
// mezclan con lo guardado en usuario_preferencias.avisos_gamificacion.

import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { AVISOS_DE_PROGRESO, TODAS_LAS_PREFERENCIAS } from "@/lib/usuarios/preferencias-opciones";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });
    const { id } = await context.params;
    if (Number(id) !== Number(user.id)) {
      return NextResponse.json({ error: "Solo puedes cambiar tus propias preferencias" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const cambios = TODAS_LAS_PREFERENCIAS.filter((o) => body && o.clave in body);
    const desconocidas = Object.keys(body ?? {}).filter(
      (k) => k !== "avisosDeProgreso" && !TODAS_LAS_PREFERENCIAS.some((o) => o.clave === k),
    );
    // Avisos de tu progreso: solo claves conocidas y booleanas.
    const progreso: unknown = body?.avisosDeProgreso;
    const progresoValido =
      progreso === undefined ||
      (typeof progreso === "object" &&
        progreso !== null &&
        Object.keys(progreso).length > 0 &&
        Object.entries(progreso).every(
          ([clave, valor]) => AVISOS_DE_PROGRESO.some((a) => a.clave === clave) && typeof valor === "boolean",
        ));
    if (
      (cambios.length === 0 && progreso === undefined) ||
      desconocidas.length > 0 ||
      !progresoValido ||
      cambios.some((o) => typeof body[o.clave] !== "boolean")
    ) {
      return NextResponse.json(
        { error: `Manda true o false en: ${TODAS_LAS_PREFERENCIAS.map((o) => o.clave).join(", ")}` },
        { status: 400 },
      );
    }

    // Las columnas salen de la lista fija, nunca del body. Tabla usuario_preferencias desde el 2026-10-30.
    const asignaciones = cambios.map((o, i) => `${o.columna} = $${i + 2}`);
    const valores: unknown[] = [user.id, ...cambios.map((o) => body[o.clave] as boolean)];
    if (progreso !== undefined) {
      valores.push(JSON.stringify(progreso));
      asignaciones.push(`avisos_gamificacion = avisos_gamificacion || $${valores.length}::jsonb`);
    }
    await pool.query(`UPDATE usuario_preferencias SET ${asignaciones.join(", ")} WHERE usuario_id = $1`, valores);
    return NextResponse.json({
      data: {
        ...Object.fromEntries(cambios.map((o) => [o.clave, body[o.clave]])),
        ...(progreso !== undefined ? { avisosDeProgreso: progreso } : {}),
      },
    });
  } catch (error) {
    console.error("Error guardando las preferencias", error);
    return NextResponse.json({ error: "No se pudieron guardar las preferencias" }, { status: 500 });
  }
}
