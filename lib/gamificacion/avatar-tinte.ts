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
import { COLORES_DE_TUNICA, type ColorDeTunica } from "./avatar-tunica";
import { rutaDeArchivo, type Manifiesto } from "./avatar-capas";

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

/**
 * Luminancia mediana de la tela de la túnica en el render de cada etapa (escala 0-255), medida en las hojas de frente de
 * los tres cuerpos con la máscara «tunica» (los tres cuerpos dan casi lo mismo). La túnica de la etapa 1 es azul claro, la
 * 2 intermedio y de la 3 en adelante azul oscuro; al normalizar por etapa, un color se ve igual en todas.
 */
const LUMINANCIA_DE_LA_TUNICA: Record<number, number> = { 1: 163, 2: 115.7, 3: 95.7, 4: 95.7, 5: 95.9, 6: 95.7 };

/**
 * Luminancia mediana de la capa (etapas 5 y 6) y del aro del pedestal en el render, medidas igual que la de la túnica.
 * El aro de la etapa 6 es dorado (más claro).
 */
const LUMINANCIA_DE_LA_CAPA = 171.5;
const LUMINANCIA_DEL_ARO: Record<number, number> = { 1: 192, 2: 192, 3: 190.6, 4: 190.6, 5: 190.8, 6: 214.4 };

/** Qué parte de la etapa se tiñe: su máscara (capa del manifiesto), el color y la luminancia de referencia. */
export type ParteTenida = "tunica" | "manto" | "aro";
export const referenciaDeLaParte = (parte: ParteTenida, numeroDeEtapa: number): number =>
  parte === "tunica"
    ? (LUMINANCIA_DE_LA_TUNICA[numeroDeEtapa] ?? LUMINANCIA_DE_LA_TUNICA[3])
    : parte === "manto"
      ? LUMINANCIA_DE_LA_CAPA
      : (LUMINANCIA_DEL_ARO[numeroDeEtapa] ?? LUMINANCIA_DEL_ARO[3]);
export type TinteDeEtapa = { mascara: string; color: ColorDeTunica; referencia: number };

/**
 * Tiñe en el sitio una imagen de etapa (RGBA cruda) con una máscara (túnica, capa o aro del pedestal). El alfa de la
 * máscara dice cuánto de cada píxel es esa parte; ahí la luminancia de la etapa (sombras y brillos) se multiplica por el
 * color. Lo demás no cambia, y los bordes se mezclan sin halo porque el color sale del mismo píxel.
 */
export function tintarConMascara(etapa: Uint8Array, mascara: Uint8Array, color: ColorDeTunica, referencia: number): void {
  const [tr, tg, tb] = hexARgb(COLORES_DE_TUNICA[color].hex);
  for (let i = 0; i < etapa.length; i += 4) {
    const m = mascara[i + 3];
    const a = etapa[i + 3];
    if (m === 0 || a === 0) continue;
    const w = Math.min(1, m / a);
    const k = (0.2126 * etapa[i] + 0.7152 * etapa[i + 1] + 0.0722 * etapa[i + 2]) / referencia;
    etapa[i] = Math.round(etapa[i] * (1 - w) + suave(tr * k) * w);
    etapa[i + 1] = Math.round(etapa[i + 1] * (1 - w) + suave(tg * k) * w);
    etapa[i + 2] = Math.round(etapa[i + 2] * (1 - w) + suave(tb * k) * w);
  }
}

/** Número de etapa (1-6) de una clave «etapa/{cuerpo}/e{n}». */
export const etapaDeLaClave = (clave: string): number => Number(/\/e([1-6])$/.exec(clave)?.[1] ?? 3);

/**
 * Una hoja de etapa con sus partes teñidas (túnica, capa, aro), en ese orden. Con `recorte` devuelve solo ese cuadro en
 * PNG (para apilar en el servidor); sin él, la hoja completa en WebP, tal como la pide el navegador. Una máscara que no
 * tiene el mismo tamaño que la etapa se salta en vez de fallar.
 */
export async function etapaTintada(rutaDeLaEtapa: string, tintes: TinteDeEtapa[], recorte?: Recorte): Promise<Buffer> {
  const clave = recorte ? "" : `${rutaDeLaEtapa}|${tintes.map((t) => `${t.mascara}:${t.color}`).join("|")}`;
  if (clave) {
    const guardada = hojas.get(clave);
    if (guardada) return guardada;
  }
  const leer = async (ruta: string) => {
    let imagen = sharp(await readFile(ruta));
    if (recorte) imagen = imagen.extract(recorte);
    return imagen.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  };
  const [etapa, ...mascaras] = await Promise.all([leer(rutaDeLaEtapa), ...tintes.map((t) => leer(t.mascara))]);
  mascaras.forEach((mascara, i) => {
    if (etapa.info.width === mascara.info.width && etapa.info.height === mascara.info.height) {
      tintarConMascara(etapa.data, mascara.data, tintes[i].color, tintes[i].referencia);
    }
  });
  const imagen = sharp(etapa.data, { raw: { width: etapa.info.width, height: etapa.info.height, channels: 4 } });
  const salida = recorte ? await imagen.png().toBuffer() : await imagen.webp({ quality: 92, alphaQuality: 100 }).toBuffer();
  if (clave) {
    if (hojas.size >= HOJAS_EN_MEMORIA) hojas.delete(hojas.keys().next().value as string);
    hojas.set(clave, salida);
  }
  return salida;
}

/**
 * Los tintes de una capa de etapa para unos colores: la túnica con su color, y la capa (etapas 5 y 6) y el aro del
 * pedestal con el color de capa. Solo las máscaras que existen en el manifiesto. Sin colores, ninguno.
 */
export function tintesDeLaEtapa(
  manifiesto: Manifiesto,
  claveDeLaEtapa: string,
  vista: "frente" | "espalda",
  colores: { tunica?: ColorDeTunica | null; capa?: ColorDeTunica | null },
): TinteDeEtapa[] {
  if (!claveDeLaEtapa.startsWith("etapa/")) return [];
  const n = etapaDeLaClave(claveDeLaEtapa);
  const partes: [ParteTenida, ColorDeTunica | null | undefined][] = [["tunica", colores.tunica], ["manto", colores.capa], ["aro", colores.capa]];
  const tintes: TinteDeEtapa[] = [];
  for (const [parte, color] of partes) {
    if (!color) continue;
    const relativa = manifiesto.capas[claveDeLaEtapa.replace(/^etapa\//, `${parte}/`)]?.[vista];
    const archivo = relativa ? rutaDeArchivo(manifiesto, relativa) : null;
    if (archivo) tintes.push({ mascara: archivo.ruta, color, referencia: referenciaDeLaParte(parte, n) });
  }
  return tintes;
}
