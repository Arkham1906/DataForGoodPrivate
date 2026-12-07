// Iconos de los objetos del avatar (2026-11-29) para el inventario de «Avatar»: cada objeto se recorta de su propia
// capa (la misma imagen que se pinta sobre la figura), sin el cuerpo, ajustado a su silueta y cuadrado. Así no hace
// falta un segundo juego de imágenes que mantener: si se vuelve a renderizar una capa, el icono cambia con ella.
// Solo servidor: lee el disco y usa sharp. Los entrega /api/avatar/iconos/[clave] solo a quien tiene el objeto.

import { readFile } from "fs/promises";
import sharp from "sharp";
import {
  ANGULOS,
  BARBAS,
  BIGOTES,
  COLORES_DE_PELO,
  COLOR_DE_PELO_POR_DEFECTO,
  CUADRO,
  CUERPOS,
  PEINADOS,
  TONOS_DE_PIEL,
  leerManifiesto,
  rutaDeArchivo,
  type ColorDePelo,
  type Cuerpo,
} from "./avatar-capas";
import { tintarCrudo } from "./avatar-tinte";
import { objetoDelAvatar } from "./objetos-avatar-servidor";

/** Lado del icono entregado, en píxeles (se pinta a unos 40 a 56 px: sobra para pantallas de 3x). */
const LADO = 160;
/** Aire alrededor de la silueta, como parte del lado. */
const MARGEN = 0.1;

/** Prendas que cubren la coronilla: su capa no depende del peinado (cabeza/{prenda}/{cuerpo}). */
const CUBREN_EL_PEINADO = new Set(["gorra", "sombrero", "boina"]);
/** Cuerpo con el que se recorta el icono de un objeto (el antiguo «hombre» es hoy «otro»). */
const CUERPO_DEL_ICONO: Cuerpo = "otro";

/** Capa que representa a cada ranura: se usa el cuerpo y el peinado base, solo para que exista la imagen. En «mano» va la
 * pose colgada, que sí trae el objeto completo (en la pose «en la mano» la mano de la figura lo tapa en parte). */
function claveDeCapa(ranura: string, clave: string): { capa: string; vista: "frente" | "espalda" | "reposo" } | null {
  switch (ranura) {
    case "cabeza":
      return { capa: CUBREN_EL_PEINADO.has(clave) ? `cabeza/${clave}/${CUERPO_DEL_ICONO}` : `cabeza/${clave}/${CUERPO_DEL_ICONO}/lienzo`, vista: "frente" };
    case "cuello":
      return { capa: `cuello/${clave}/${CUERPO_DEL_ICONO}/abrigo`, vista: "frente" };
    case "espalda":
      return { capa: `espalda/${clave}/${CUERPO_DEL_ICONO}/abrigo`, vista: "espalda" };
    case "mano":
      return { capa: `mano/${clave}/${CUERPO_DEL_ICONO}/colgado-huevo`, vista: "frente" };
    case "compania":
      return { capa: `mascota/${clave}`, vista: "reposo" };
    default:
      return null;
  }
}

/** Caja que ocupa lo no transparente de una imagen RGBA, o null si está vacía. */
function cajaOpaca(datos: Buffer, ancho: number, alto: number): { left: number; top: number; width: number; height: number } | null {
  let x0 = ancho;
  let y0 = alto;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      if (datos[(y * ancho + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

/** Icono WebP de un objeto, o null si el objeto o su capa no existen. */
export async function componerIcono(clave: string): Promise<Buffer | null> {
  const objeto = objetoDelAvatar(clave);
  if (!objeto) return null;
  const destino = claveDeCapa(objeto.ranura, clave);
  const datos = await leerManifiesto();
  if (!destino || !datos) return null;
  const relativa = datos.manifiesto.capas[destino.capa]?.[destino.vista];
  const archivo = relativa ? rutaDeArchivo(datos.manifiesto, relativa) : null;
  if (!archivo) return null;

  let imagen = sharp(await readFile(archivo.ruta));
  // Las hojas de frente traen 7 ángulos en fila: se toma el de 0°.
  if (destino.vista === "frente") {
    imagen = imagen.extract({ left: ANGULOS.indexOf(0) * CUADRO.ancho, top: 0, width: CUADRO.ancho, height: CUADRO.alto });
  }
  const { data, info } = await imagen.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const caja = cajaOpaca(data, info.width, info.height);
  if (!caja) return null;

  const recorte = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract(caja)
    .resize(Math.round(LADO * (1 - 2 * MARGEN)), Math.round(LADO * (1 - 2 * MARGEN)), { fit: "inside" })
    .png()
    .toBuffer();
  return sharp({ create: { width: LADO, height: LADO, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: recorte, gravity: "centre" }])
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer();
}

/** Cuadro de 0° de una capa de frente, en RGBA crudo (600x800). */
async function cuadroDeFrente(relativa: string, manifiesto: Parameters<typeof rutaDeArchivo>[0]): Promise<Buffer | null> {
  const archivo = rutaDeArchivo(manifiesto, relativa);
  if (!archivo) return null;
  return sharp(await readFile(archivo.ruta))
    .extract({ left: ANGULOS.indexOf(0) * CUADRO.ancho, top: 0, width: CUADRO.ancho, height: CUADRO.alto })
    .ensureAlpha()
    .raw()
    .toBuffer();
}

/**
 * Icono de un peinado para «Cómo te ves» (2026-12-03; lienzo aprobado el 29 nov): la cabeza de frente con la piel
 * elegida, la cara y el peinado, recortada alrededor del pelo y la cara. Sale de las mismas capas que la figura.
 * Los peinados no se ganan: cualquiera con sesión los ve. null si el peinado no es de ese cuerpo o falta una capa.
 */
export async function componerIconoDePeinado(
  cuerpo: Cuerpo,
  peinado: string,
  piel: number,
  color: ColorDePelo = COLOR_DE_PELO_POR_DEFECTO,
): Promise<Buffer | null> {
  if (!CUERPOS.includes(cuerpo) || !PEINADOS[cuerpo].includes(peinado) || !(TONOS_DE_PIEL as readonly number[]).includes(piel)) return null;
  if (!(COLORES_DE_PELO as readonly string[]).includes(color)) return null;
  const datos = await leerManifiesto();
  if (!datos) return null;
  const { capas } = datos.manifiesto;
  const rutas = [capas[`piel/${cuerpo}/t${piel}/e1`]?.frente, capas[`rostro/${cuerpo}/abiertos`]?.frente, capas[`peinado/${cuerpo}/${peinado}`]?.frente];
  if (rutas.some((r) => !r)) return null;
  const cuadros = await Promise.all(rutas.map((r) => cuadroDeFrente(r as string, datos.manifiesto)));
  if (cuadros.some((c) => !c)) return null;
  const [piel_, rostro, pelo] = cuadros as Buffer[];
  tintarCrudo(pelo, color);

  // Caja: la del pelo junto con la de la cara, cuadrada y un poco más abajo para que entre la barbilla.
  const cajaPelo = cajaOpaca(pelo, CUADRO.ancho, CUADRO.alto);
  const cajaCara = cajaOpaca(rostro, CUADRO.ancho, CUADRO.alto);
  if (!cajaPelo || !cajaCara) return null;
  const x0 = Math.min(cajaPelo.left, cajaCara.left);
  const y0 = Math.min(cajaPelo.top, cajaCara.top);
  const x1 = Math.max(cajaPelo.left + cajaPelo.width, cajaCara.left + cajaCara.width);
  const y1 = Math.max(cajaPelo.top + cajaPelo.height, cajaCara.top + cajaCara.height);
  const lado = Math.round(Math.max(x1 - x0, y1 - y0) * 1.18);
  const left = Math.max(0, Math.min(CUADRO.ancho - lado, Math.round((x0 + x1) / 2 - lado / 2)));
  const top = Math.max(0, Math.min(CUADRO.alto - lado, Math.round((y0 + y1) / 2 - lado / 2 + lado * 0.07)));

  const crudo = { raw: { width: CUADRO.ancho, height: CUADRO.alto, channels: 4 as const } };
  const figura = await sharp(piel_, crudo)
    .composite([{ input: rostro, ...crudo }, { input: pelo, ...crudo }])
    .png()
    .toBuffer();
  return sharp(figura)
    .extract({ left, top, width: lado, height: lado })
    .resize(LADO, LADO)
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer();
}

/**
 * Recorte del icono de bigote y de barba, en múltiplos del ancho de la caja del rostro (ojos, cejas y boca) de la capa
 * `rostro`: el lado del cuadrado y cuánto sube su borde superior sobre el rostro. Medidos con la hoja de prueba del 6 dic
 * (cara ≈ 2.3 veces el ancho del rostro; la barba larga baja ≈ 1.9 por debajo de la boca): hay que confirmarlos con el
 * render final. Todos los iconos de una sección comparten recorte para que se vean a la misma escala.
 */
const RECORTE_DE_VELLO = {
  bigote: { lado: 2.2, sobre: 0.1 },
  barba: { lado: 3.1, sobre: 0.35 },
} as const;

/**
 * Icono de un bigote o de una barba para «Cómo te ves» (2026-12-06): la cara de frente con la piel elegida, el rostro y
 * el vello teñido con el color de pelo. `tipo` null es «ninguno»: la misma cara sin vello. Sale de las mismas capas que la
 * figura. null si el tipo no existe o falta una capa.
 */
export async function componerIconoDeVello(
  clase: "bigote" | "barba",
  tipo: string | null,
  cuerpo: Cuerpo,
  piel: number,
  color: ColorDePelo,
): Promise<Buffer | null> {
  const tipos: readonly string[] = clase === "bigote" ? BIGOTES : BARBAS;
  if (tipo !== null && !tipos.includes(tipo)) return null;
  if (!CUERPOS.includes(cuerpo) || !(TONOS_DE_PIEL as readonly number[]).includes(piel) || !(COLORES_DE_PELO as readonly string[]).includes(color)) return null;
  const datos = await leerManifiesto();
  if (!datos) return null;
  const { capas } = datos.manifiesto;
  const rutas = [capas[`piel/${cuerpo}/t${piel}/e1`]?.frente, capas[`rostro/${cuerpo}/abiertos`]?.frente];
  if (tipo !== null) rutas.push(capas[`${clase}/${tipo}/${cuerpo}`]?.frente);
  if (rutas.some((r) => !r)) return null;
  const cuadros = await Promise.all(rutas.map((r) => cuadroDeFrente(r as string, datos.manifiesto)));
  if (cuadros.some((c) => !c)) return null;
  const [piel_, rostro, vello] = cuadros as (Buffer | undefined)[];
  const cajaCara = cajaOpaca(rostro as Buffer, CUADRO.ancho, CUADRO.alto);
  if (!cajaCara) return null;
  if (vello) tintarCrudo(vello, color);

  const { lado: medida, sobre } = RECORTE_DE_VELLO[clase];
  const lado = Math.min(CUADRO.ancho, Math.round(cajaCara.width * medida));
  const left = Math.max(0, Math.min(CUADRO.ancho - lado, Math.round(cajaCara.left + cajaCara.width / 2 - lado / 2)));
  const top = Math.max(0, Math.min(CUADRO.alto - lado, Math.round(cajaCara.top - cajaCara.width * sobre)));

  const crudo = { raw: { width: CUADRO.ancho, height: CUADRO.alto, channels: 4 as const } };
  const encima = [{ input: rostro as Buffer, ...crudo }, ...(vello ? [{ input: vello, ...crudo }] : [])];
  const figura = await sharp(piel_ as Buffer, crudo).composite(encima).png().toBuffer();
  return sharp(figura)
    .extract({ left, top, width: lado, height: lado })
    .resize(LADO, LADO)
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer();
}
