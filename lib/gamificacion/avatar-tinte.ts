// Teñido del pelo y del vello del avatar (2026-12-06). El generador renderiza pelo, pelo bajo sombrero, bigote y barba
// en gris neutro (claude/scripts/avatar/figura-lienzo.py, PELO_GRIS); aquí se tiñen con el color de pelo que la persona
// eligió. Solo servidor: lee el disco y usa sharp.
//
// Cada píxel se pasa a luminancia y esa luminancia se multiplica por el color objetivo. Así el color sale uniforme aunque
// el gris del render traiga matices de las luces (cálidas y frías) y se conservan las sombras y los brillos del pelo.
// La luminancia de referencia es la mediana medida en el render del 6 dic (0.513, entre 0.451 y 0.557). Los brillos que
// pasarían de 255 (rubio, canoso) se comprimen con una curva suave en vez de cortarse.

import { readFile } from "fs/promises";
import sharp from "sharp";
import { MUESTRA_DE_PELO, TIPOS_DE_CAPA_CON_PELO, type ColorDePelo } from "./avatar-figura";

/** Luminancia media del gris del render, en la escala 0-255. */
const LUMINANCIA_DE_REFERENCIA = 0.513 * 255;
/** Desde este valor los canales se comprimen hacia 255 en vez de cortarse. */
const RODILLA = 200;

const hexARgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const suave = (v: number): number => (v <= RODILLA ? v : RODILLA + (255 - RODILLA) * (1 - Math.exp(-(v - RODILLA) / (255 - RODILLA))));

/** ¿Esta clave de capa sale en gris y se tiñe? (peinado, pelobajo, bigote y barba) */
export function capaConPelo(clave: string): boolean {
  return TIPOS_DE_CAPA_CON_PELO.has(clave.split("/")[0]);
}

/** Tiñe en el sitio una imagen RGBA cruda (4 canales). El alfa no cambia. */
export function tintarCrudo(datos: Uint8Array, color: ColorDePelo): void {
  const [tr, tg, tb] = hexARgb(MUESTRA_DE_PELO[color]);
  for (let i = 0; i < datos.length; i += 4) {
    if (datos[i + 3] === 0) continue;
    const k = (0.2126 * datos[i] + 0.7152 * datos[i + 1] + 0.0722 * datos[i + 2]) / LUMINANCIA_DE_REFERENCIA;
    datos[i] = Math.round(suave(tr * k));
    datos[i + 1] = Math.round(suave(tg * k));
    datos[i + 2] = Math.round(suave(tb * k));
  }
}

type Recorte = { left: number; top: number; width: number; height: number };

/** Hojas teñidas ya armadas, por archivo y color. Acotada: se expulsa la más antigua. */
const HOJAS_EN_MEMORIA = 40;
const hojas = new Map<string, Buffer>();

/**
 * Una capa de pelo o vello teñida. Con `recorte` devuelve solo ese cuadro en PNG (para apilar en el servidor); sin él,
 * la hoja completa en WebP, tal como la pide el navegador.
 */
export async function capaTintada(ruta: string, color: ColorDePelo, recorte?: Recorte): Promise<Buffer> {
  const clave = recorte ? "" : `${ruta}|${color}`;
  if (clave) {
    const guardada = hojas.get(clave);
    if (guardada) return guardada;
  }
  let imagen = sharp(await readFile(ruta));
  if (recorte) imagen = imagen.extract(recorte);
  const { data, info } = await imagen.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  tintarCrudo(data, color);
  const tintada = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
  const salida = recorte ? await tintada.png().toBuffer() : await tintada.webp({ quality: 92, alphaQuality: 100 }).toBuffer();
  if (clave) {
    if (hojas.size >= HOJAS_EN_MEMORIA) hojas.delete(hojas.keys().next().value as string);
    hojas.set(clave, salida);
  }
  return salida;
}
