// Semana de bienvenida (2026-12-05; RF-GAM-106; lienzo «9. Semana de bienvenida»): los primeros `dias` días desde el
// primer inicio de sesión (usuarios.primer_inicio_sesion_en), con la bonificación de parametros_gamificacion
// (`bienvenida`, desde la versión 3). La bonificación la aplica recompensas.ts al aceptar el aporte; aquí solo se lee
// para mostrarla: el menú lateral, la franja de Inicio y la celebración única (usuarios.bienvenida_celebrada_en).

import { pool } from "@/lib/db";
import { leerParametros } from "./parametros";
import { MISIONES_DEL_CATALOGO } from "./catalogos";
import type { CelebracionDeBienvenida, SemanaDeBienvenida } from "./bienvenida-tipos";
import { posicionEnLaGuia } from "./guia-tipos";

const DIA_MS = 24 * 60 * 60 * 1000;

type Fila = { inicio: Date | null; celebrada: boolean; completadas: number; total: number };

async function leer(usuarioId: number | string): Promise<SemanaDeBienvenida | null> {
  const parametros = await leerParametros(pool);
  const bienvenida = parametros?.valores.bienvenida;
  if (!bienvenida || bienvenida.bonificacion <= 0) return null;
  const { rows } = await pool.query<Fila>(
    `SELECT u.primer_inicio_sesion_en AS inicio, u.bienvenida_celebrada_en IS NOT NULL AS celebrada,
            (SELECT COUNT(*) FROM mision_instancias mi JOIN misiones m ON m.id = mi.mision_id
              WHERE mi.usuario_id = u.id AND m.periodicidad = 'inicio' AND mi.completada_en IS NOT NULL)::int AS completadas,
            (SELECT COUNT(*) FROM misiones m WHERE m.periodicidad = 'inicio' AND m.activa)::int AS total
       FROM usuarios u WHERE u.id = $1`,
    [usuarioId],
  );
  const fila = rows[0];
  if (!fila?.inicio) return null;
  const inicio = new Date(fila.inicio).getTime();
  const fin = inicio + bienvenida.dias * DIA_MS;
  const ahora = Date.now();
  if (ahora < inicio || ahora >= fin) return null;
  return {
    dia: Math.min(bienvenida.dias, Math.floor((ahora - inicio) / DIA_MS) + 1),
    dias: bienvenida.dias,
    finEn: new Date(fin).toISOString(),
    bonificacion: bienvenida.bonificacion,
    completadas: Math.min(fila.completadas, fila.total),
    totalMisiones: fila.total,
    celebrada: fila.celebrada,
  };
}

/** La semana en curso, o null si ya pasó, si la cuenta no ha iniciado sesión o si los parámetros no la traen. Nunca lanza. */
export async function obtenerSemanaDeBienvenida(usuarioId: number | string): Promise<SemanaDeBienvenida | null> {
  try {
    return await leer(usuarioId);
  } catch (error) {
    console.error(`Error leyendo la semana de bienvenida del usuario ${usuarioId}`, error);
    return null;
  }
}

/** La celebración, solo dentro de la semana y si no se ha visto. Lanza si falla (la cola de celebraciones lo atrapa). */
export async function celebracionDeBienvenida(usuarioId: number | string): Promise<CelebracionDeBienvenida | null> {
  const semana = await leer(usuarioId);
  if (!semana || semana.celebrada) return null;
  const misiones = MISIONES_DEL_CATALOGO.filter((m) => m.periodicidad === "inicio" && m.activa)
    .sort((a, b) => posicionEnLaGuia(a.clave) - posicionEnLaGuia(b.clave))
    .map((m) => ({
    clave: m.clave,
    nombre: m.nombre,
    exp: m.recompensa && "cantidad" in m.recompensa ? m.recompensa.cantidad : 0,
  }));
  return { ...semana, misiones };
}

export async function marcarBienvenidaCelebrada(usuarioId: number | string): Promise<void> {
  await pool.query(`UPDATE usuarios SET bienvenida_celebrada_en = NOW() WHERE id = $1 AND bienvenida_celebrada_en IS NULL`, [usuarioId]);
}
