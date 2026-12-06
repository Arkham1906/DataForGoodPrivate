// Resumen del envío en «Aporte enviado» (RF-GAM-105; lienzo «10. Tarjeta al enviar», versión D, 2026-12-06): la EXP que
// daría al aceptarse y hasta tres líneas con lo que el envío ya hizo (racha, Reto del día terminado, misiones
// completadas). No concede nada: solo lee lo que ya se concedió o se calculará al aceptar.
// Nunca lanza: si algo falla, la ventana sale con su texto de siempre.

import { pool } from "@/lib/db";
import type { CalificacionDeAporte } from "@/lib/aportes/calificacion";
import { calcularExpDeAporte } from "./exp-reglas";
import { leerParametros } from "./parametros";
import type { MisionVigente } from "./misiones";
import type { AvanceDelReto } from "./reto-tipos";
import type { CambioDeRacha } from "./celebraciones-tipos";
import { MAXIMO_DE_LINEAS, type LineaDelEnvio, type ResumenDelEnvio } from "./resumen-del-envio-tipos";

const CALIFICACIONES: readonly CalificacionDeAporte[] = [1, 2, 3, 4, 5];

/** Las misiones que este envío completó (estaban sin completar antes y ya lo están). */
export function misionesCompletadasEnElEnvio(
  antes: readonly MisionVigente[],
  despues: readonly MisionVigente[],
): Extract<LineaDelEnvio, { tipo: "mision" }>[] {
  const previas = new Map(antes.map((m) => [m.id, m]));
  return despues
    .filter((m) => m.cuenta === "envio" && m.completada && !previas.get(m.id)?.completada)
    .map((m) => ({ tipo: "mision" as const, id: m.id, nombre: m.nombre, recompensa: m.recompensa }));
}

async function expDelAporte(usuarioId: number, aporteId: string | number, tipo: string): Promise<ResumenDelEnvio["exp"]> {
  const parametros = await leerParametros(pool);
  if (!parametros || !parametros.lanzamiento) return null;
  const bienvenida = parametros.valores.bienvenida;
  // Lo mismo que mira recompensas.ts al aceptar: el potenciador vigente y la semana de bienvenida a la hora de envío.
  const { rows } = await pool.query<{ potenciador: number | null; dentro: boolean }>(
    `SELECT (SELECT p.bonificacion::float8 FROM potenciadores p
              WHERE p.usuario_id = $1 AND p.activado_en IS NOT NULL
                AND p.activado_en <= a.submitted_at AND p.vence_en > a.submitted_at
              ORDER BY p.activado_en DESC LIMIT 1) AS potenciador,
            COALESCE(a.submitted_at >= u.primer_inicio_sesion_en
              AND a.submitted_at < u.primer_inicio_sesion_en + make_interval(days => $3), false) AS dentro
       FROM aportes a JOIN usuarios u ON u.id = $1
      WHERE a.id = $2`,
    [usuarioId, aporteId, bienvenida?.dias ?? 0],
  );
  const fila = rows[0];
  if (!fila) return null;
  const bonificacionPotenciador = fila.potenciador ?? 0;
  const bonificacionBienvenida = bienvenida && fila.dentro ? bienvenida.bonificacion : 0;
  const calculos = CALIFICACIONES.map((calificacion) =>
    calcularExpDeAporte({ tipo, calificacion, bonificacionPotenciador, bonificacionBienvenida }, parametros.valores),
  );
  const exps = calculos.map((c) => c.exp);
  if (exps.every((exp) => exp === 0)) return null;
  const conPotenciador = fila.potenciador != null;
  const conBienvenida = bonificacionBienvenida > 0;
  return {
    minimo: Math.min(...exps),
    maximo: Math.max(...exps),
    bonificacion: calculos[0].factor - 1,
    origen: conPotenciador && conBienvenida ? "ambos" : conPotenciador ? "potenciador" : conBienvenida ? "bienvenida" : null,
  };
}

export async function armarResumenDelEnvio(entrada: {
  usuarioId: number;
  aporteId: string | number;
  tipo: string;
  racha: CambioDeRacha | null;
  misionesAntes: readonly MisionVigente[] | null;
  misionesDespues: readonly MisionVigente[] | null;
  reto: AvanceDelReto | null;
}): Promise<ResumenDelEnvio | null> {
  try {
    const [exp, rachaR] = await Promise.all([
      expDelAporte(entrada.usuarioId, entrada.aporteId, entrada.tipo),
      pool.query<{ racha_actual: number }>(`SELECT racha_actual FROM usuario_progreso WHERE usuario_id = $1`, [entrada.usuarioId]),
    ]);
    const dia = entrada.racha?.ahora ?? rachaR.rows[0]?.racha_actual ?? 0;
    const lineas: LineaDelEnvio[] = [
      ...(dia > 0 ? [{ tipo: "racha" as const, dia, crecio: entrada.racha != null }] : []),
      ...(entrada.reto?.terminado ? [{ tipo: "reto" as const }] : []),
      ...(entrada.misionesAntes && entrada.misionesDespues
        ? misionesCompletadasEnElEnvio(entrada.misionesAntes, entrada.misionesDespues)
        : []),
    ].slice(0, MAXIMO_DE_LINEAS);
    if (!exp && lineas.length === 0) return null;
    return { exp, lineas };
  } catch (error) {
    console.error(`Error armando el resumen del envío del usuario ${entrada.usuarioId}`, error);
    return null;
  }
}
