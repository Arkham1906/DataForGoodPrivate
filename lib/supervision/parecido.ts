// Índice de similitud entre dos campañas (2026-11-28, a pedido del usuario: "un índice de similitudes que
// compare por temática, título y descripción y lo muestre en porcentajes; si es mayor al 80 % que diga un
// mensaje, y así con todos los niveles"). Reemplaza la comparación del 2026-11-07 (coincide / no coincide en
// temática, subtemática, nombre, descripción y tipos de dato, con un puntaje sin mostrar).
//   - Temática: 100 % si es la misma (sin acentos ni mayúsculas), 0 % si no.
//   - Título y descripción: palabras clave en común (coeficiente de Dice: 2 × comunes / total de las dos),
//     normalizadas como las subtemáticas (singular, ortografía; palabrasQueImportan) y sin las palabras que
//     dice cualquier campaña. En el título también cuenta una errata ("potabel" = "potable").
//   - Índice: promedio ponderado de los tres (PESOS_DEL_INDICE) y su nivel (NIVELES_DE_SIMILITUD).
// Sin imports de servidor: es lógica pura y la usan lib/supervision/similares.ts y
// components/supervision/CampanasSimilares.

import { distancia, palabrasQueImportan } from "@/lib/etiquetas/sinonimos";
import { claveDeTematica } from "@/lib/tematicas/analizar";

export type Aspecto = "tematica" | "titulo" | "descripcion";

/** En el orden en que se muestran. */
export const NOMBRE_DE_ASPECTO: Record<Aspecto, string> = {
  tematica: "Temática",
  titulo: "Título",
  descripcion: "Descripción",
};

/** Cuánto pesa cada aspecto en el índice (suman 100). El título es lo que más delata una campaña repetida. */
export const PESOS_DEL_INDICE: Record<Aspecto, number> = { titulo: 40, descripcion: 35, tematica: 25 };

export type NivelDeSimilitud = "muy_alta" | "alta" | "media" | "baja";

export type DescripcionDeNivel = {
  nivel: NivelDeSimilitud;
  /** Desde qué índice (incluido) empieza el nivel. */
  desde: number;
  nombre: string;
  mensaje: string;
  tono: "danger" | "warn" | "info" | "default";
};

/** De mayor a menor. Por debajo del último nivel la campaña no se muestra como similar. */
export const NIVELES_DE_SIMILITUD: DescripcionDeNivel[] = [
  {
    nivel: "muy_alta",
    desde: 80,
    nombre: "Similitud muy alta",
    mensaje:
      "Es muy probable que sea la misma campaña. Revísala antes de aceptar: si está repetida, recházala con «Ya existe una campaña similar».",
    tono: "danger",
  },
  {
    nivel: "alta",
    desde: 60,
    nombre: "Similitud alta",
    mensaje: "Se parecen mucho. Compara su objetivo, su lugar y sus fechas antes de decidir.",
    tono: "warn",
  },
  {
    nivel: "media",
    desde: 40,
    nombre: "Similitud media",
    mensaje: "Comparten parte del tema o del texto. Puede ser complementaria: revisa si piden los mismos datos.",
    tono: "info",
  },
  {
    nivel: "baja",
    desde: 20,
    nombre: "Similitud baja",
    mensaje: "Solo coinciden en algo general, como la temática. Lo más probable es que sea otra campaña.",
    tono: "default",
  },
];

/** Índice mínimo para que una campaña salga en "Campañas similares". */
export const INDICE_MINIMO = NIVELES_DE_SIMILITUD[NIVELES_DE_SIMILITUD.length - 1].desde;

export function nivelDeSimilitud(indice: number): DescripcionDeNivel | null {
  return NIVELES_DE_SIMILITUD.find((n) => indice >= n.desde) ?? null;
}

export type Similitud = {
  /** De 0 a 100, entero. */
  indice: number;
  /** Cada aspecto de 0 a 100, entero. */
  porAspecto: Record<Aspecto, number>;
};

export type DatosParaComparar = {
  tematica: string;
  name: string;
  description: string;
};

/** Lo que dice cualquier campaña: que dos las compartan no significa que se parezcan. */
const PALABRAS_COMUNES = new Set(
  (
    "ante bajo cada cerca como cual cuando desde donde durante entre esta estas este esto estos hacer hasta " +
    "mas mediante mismo mucho muy nuestra nuestro otra otro para pero porque puede pueden sera sobre solo " +
    "tambien tiene todas todo todos tras ayuda ayudar campana colaborar dato datos enviar estado fotos fotografia " +
    "informacion mejorar municipio objetivo participar persona personas proyecto queremos recoleccion " +
    "recolectar recopilar registrar registro subir tepic buscamos comunidad lugar zona"
  ).split(" "),
);

/** Palabras con significado de un texto, normalizadas como las etiquetas (singular, ortografía). */
function palabrasClave(texto: string): string[] {
  const utiles = claveDeTematica(texto)
    .split(" ")
    .filter((p) => p.length >= 4 && !PALABRAS_COMUNES.has(p));
  return utiles.length > 0 ? [...new Set(palabrasQueImportan(utiles.join(" ")))] : [];
}

/** Dice: 2 × palabras en común / (palabras de A + palabras de B). Con `erratas`, una letra de diferencia cuenta. */
function dice(a: string[], b: string[], erratas: boolean): number {
  if (a.length === 0 || b.length === 0) return 0;
  const libres = [...b];
  let comunes = 0;
  for (const palabra of a) {
    let i = libres.indexOf(palabra);
    if (i < 0 && erratas && palabra.length >= 5) {
      i = libres.findIndex((otra) => otra.length >= 5 && distancia(palabra, otra) <= 1);
    }
    if (i >= 0) {
      comunes++;
      libres.splice(i, 1);
    }
  }
  return (2 * comunes) / (a.length + b.length);
}

function parecidoDeTitulos(a: string, b: string): number {
  const clavesA = palabrasClave(a);
  const clavesB = palabrasClave(b);
  // Un título hecho solo de palabras comunes ("Datos de la comunidad"): se compara completo.
  if (clavesA.length === 0 || clavesB.length === 0) {
    const llanoA = claveDeTematica(a);
    return llanoA !== "" && llanoA === claveDeTematica(b) ? 1 : 0;
  }
  return dice(clavesA, clavesB, true);
}

function parecidoDeDescripciones(a: string, b: string): number {
  return dice(palabrasClave(a), palabrasClave(b), false);
}

function mismaTematica(a: string, b: string): number {
  const claveA = claveDeTematica(a);
  return claveA !== "" && claveA === claveDeTematica(b) ? 1 : 0;
}

/** El índice de similitud de `b` respecto a `a` (es simétrico) y el porcentaje de cada aspecto. */
export function medirSimilitud(a: DatosParaComparar, b: DatosParaComparar): Similitud {
  const crudo: Record<Aspecto, number> = {
    tematica: mismaTematica(a.tematica, b.tematica),
    titulo: parecidoDeTitulos(a.name, b.name),
    descripcion: parecidoDeDescripciones(a.description, b.description),
  };
  const aspectos = Object.keys(NOMBRE_DE_ASPECTO) as Aspecto[];
  const indice = aspectos.reduce((total, x) => total + crudo[x] * PESOS_DEL_INDICE[x], 0);
  return {
    indice: Math.round(indice),
    porAspecto: Object.fromEntries(aspectos.map((x) => [x, Math.round(crudo[x] * 100)])) as Record<Aspecto, number>,
  };
}
