// Avatar de gamificación de una cuenta (2026-11-29): su etapa visual, su apariencia y el retrato de Inicio.
// Las capas y sus reglas están en avatar-capas.ts; aquí se leen los datos de la persona y se arma la imagen.
// Solo servidor.

import { readFile } from "fs/promises";
import sharp from "sharp";
import { pool } from "@/lib/db";
import {
  APARIENCIA_POR_DEFECTO,
  ANGULOS,
  CUADRO,
  RETRATO,
  capasDeLaFigura,
  etapaVisual,
  leerManifiesto,
  rutaDeArchivo,
  type Apariencia,
} from "./avatar-capas";

/** Etapa visual de la cuenta, por su mayor rango alcanzado (rango_actual nunca baja). Sin progreso: etapa 1. */
export async function etapaDeLaCuenta(usuarioId: number | string): Promise<number> {
  const { rows } = await pool.query<{ rango: number | null }>(
    `SELECT rango_actual AS rango FROM usuario_progreso WHERE usuario_id = $1`,
    [usuarioId],
  );
  return etapaVisual(rows[0]?.rango ?? 1);
}

/**
 * Apariencia de la cuenta. Pendiente: «Cómo te ves» y los cosméticos equipados todavía no se guardan; hasta
 * entonces todas usan la apariencia por defecto. Es el único lugar que cambia cuando existan esos datos.
 */
export async function aparienciaDeLaCuenta(usuarioId: number | string): Promise<Apariencia> {
  void usuarioId;
  return APARIENCIA_POR_DEFECTO;
}

/** Versión de la imagen: cambia con el render, la etapa o la apariencia. Va en la URL (?v=) para la caché. */
export function versionDelAvatar(huella: string, etapa: number, apariencia: Apariencia): string {
  const partes = [huella, etapa, apariencia.cuerpo, apariencia.piel, apariencia.peinado, apariencia.rostro ?? "",
    apariencia.cabeza ?? "", apariencia.cuello ?? "", apariencia.espalda ?? "",
    apariencia.mano ? `${apariencia.mano.objeto}:${apariencia.mano.pose}` : ""];
  return partes.join(".").replace(/[^a-z0-9.:]/gi, "");
}

/** Retrato de Inicio: las capas de frente (0°) apiladas, recortadas a cabeza y hombros. WebP de 128 px. */
export async function componerRetrato(etapa: number, apariencia: Apariencia): Promise<Buffer | null> {
  const datos = await leerManifiesto();
  if (!datos) return null;
  const { manifiesto } = datos;
  const indice = ANGULOS.indexOf(RETRATO.angulo as (typeof ANGULOS)[number]);
  const recortes: { input: Buffer }[] = [];
  for (const clave of capasDeLaFigura(apariencia, etapa)) {
    const relativa = manifiesto.capas[clave]?.frente;
    if (!relativa) continue; // una capa que falta no rompe el retrato
    const archivo = rutaDeArchivo(manifiesto, relativa);
    if (!archivo) continue;
    const recorte = await sharp(await readFile(archivo.ruta))
      .extract({
        left: indice * CUADRO.ancho + RETRATO.x,
        top: RETRATO.y,
        width: RETRATO.ancho,
        height: RETRATO.alto,
      })
      .png()
      .toBuffer();
    recortes.push({ input: recorte });
  }
  if (recortes.length === 0) return null;
  const lienzo = sharp({
    create: { width: RETRATO.ancho, height: RETRATO.alto, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  }).composite(recortes);
  return sharp(await lienzo.png().toBuffer())
    .resize(RETRATO.salida, RETRATO.salida)
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer();
}
