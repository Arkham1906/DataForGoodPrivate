// Reglas de la figura del avatar que no tocan el disco (2026-11-29): cuerpos, peinados, tonos, etapas, ángulos y qué
// capas forman una figura para una apariencia y una etapa. Sin imports de servidor: lo usan el servidor
// (avatar-capas.ts lo reexporta) y los componentes cliente que dibujan la figura (components/gamificacion/FiguraDelAvatar).
// Las imágenes y el manifiesto sí son de servidor y están en avatar-capas.ts.

import type { ColorDeTunica } from "./avatar-tunica";

// «otro» es el antiguo «hombre» (cambio del 6 dic 2026); el orden es el de la pantalla «Cómo te ves».
export const CUERPOS = ["masculino", "mujer", "otro"] as const;
export type Cuerpo = (typeof CUERPOS)[number];
/** Todos los cuerpos usan todos los peinados (cambio del 5 dic 2026). */
export const LISTA_DE_PEINADOS = ["lienzo", "fleco", "rizado", "melena", "coleta", "chongo", "largo", "rizadolargo", "libro", "modcut"] as const;
export const PEINADOS: Record<Cuerpo, readonly string[]> = {
  masculino: LISTA_DE_PEINADOS,
  mujer: LISTA_DE_PEINADOS,
  otro: LISTA_DE_PEINADOS,
};
/** Colores de pelo. Las capas de pelo y vello salen en gris del render y se tiñen con estos (avatar-tinte.ts). */
export const COLORES_DE_PELO = ["negro", "castano-oscuro", "castano-claro", "rubio", "pelirrojo", "canoso"] as const;
export type ColorDePelo = (typeof COLORES_DE_PELO)[number];
export const COLOR_DE_PELO_POR_DEFECTO: ColorDePelo = "castano-oscuro";
/** Color de cada opción, para las muestras de la pantalla y como objetivo del teñido. */
export const MUESTRA_DE_PELO: Record<ColorDePelo, string> = {
  negro: "#1f1b1a",
  "castano-oscuro": "#4a3326",
  "castano-claro": "#8a5a35",
  rubio: "#d6b25e",
  pelirrojo: "#b4482a",
  canoso: "#c9c9c9",
};
export const BIGOTES = ["clasico", "manubrio", "morsa"] as const;
export type Bigote = (typeof BIGOTES)[number];
export const BARBAS = ["perilla", "corta", "larga"] as const;
export type Barba = (typeof BARBAS)[number];
/** Tipos de capa que salen en gris y se tiñen con el color de pelo. */
export const TIPOS_DE_CAPA_CON_PELO: ReadonlySet<string> = new Set(["peinado", "pelobajo", "bigote", "barba"]);
export const TONOS_DE_PIEL = [1, 2, 3] as const;
export const ESTADOS_DEL_ROSTRO = ["abiertos", "cerrados", "feliz"] as const;
export const RANURAS = ["cabeza", "cuello", "espalda", "mano", "compania"] as const;
export type Ranura = (typeof RANURAS)[number];
export type Pose = "colgado" | "mano";

/**
 * Objetos de cuello que cuelgan sobre el mismo punto del pecho que un objeto de mano colgado: juntos se tapan. Con uno de
 * ellos puesto, el objeto de mano va en la mano. El pañuelo queda en el cuello y no choca. La lupa y el catalejo son de
 * cuello (en la mano casi no se veían) y cuelgan en ese mismo punto.
 */
export const CUELLO_QUE_CHOCA_AL_COLGAR: ReadonlySet<string> = new Set(["camara", "binoculares", "lupa", "catalejo"]);
export const chocaAlColgar = (cuello: string | null | undefined): boolean => !!cuello && CUELLO_QUE_CHOCA_AL_COLGAR.has(cuello);
/** La pose con que se dibuja el objeto de mano: colgado se vuelve «en la mano» si el cuello lleva algo que choca. */
export const poseQueSeDibuja = (pose: Pose, cuello: string | null | undefined): Pose => (pose === "colgado" && chocaAlColgar(cuello) ? "mano" : pose);

/** Lo que la persona eligió en «Cómo te ves» y lo que lleva puesto (un objeto por ranura). */
export type Apariencia = {
  cuerpo: Cuerpo;
  piel: (typeof TONOS_DE_PIEL)[number];
  peinado: string;
  /** Color de pelo (y de vello). Sin él, el de por defecto. */
  colorPelo?: ColorDePelo;
  /** null o sin él: sin bigote / sin barba. */
  bigote?: Bigote | null;
  barba?: Barba | null;
  rostro?: (typeof ESTADOS_DEL_ROSTRO)[number];
  cabeza?: string | null;
  cuello?: string | null;
  espalda?: string | null;
  mano?: { objeto: string; pose: Pose } | null;
  compania?: string | null;
  /** Color de túnica que se dibuja (el de un rol que la persona tiene hoy). Sin él, el color de su etapa. */
  colorTunica?: ColorDeTunica | null;
  /** Color de la capa (etapas 5 y 6) y del aro del pedestal, con la misma regla de roles. Sin él, los de siempre. */
  colorCapa?: ColorDeTunica | null;
  /** Un ave de AVES_DEL_HOMBRO va posada en el hombro (capa de la figura) en lugar de al lado. */
  companiaEnHombro?: boolean;
};

/** Aves que pueden ir posadas en el hombro de la figura en lugar de al lado (la persona elige). */
export const AVES_DEL_HOMBRO: readonly string[] = ["guacamaya", "aguila", "buho"];
/** ¿La compañía se dibuja en el hombro (capa de la figura) y no al lado? */
export const companiaEnElHombro = (a: Pick<Apariencia, "compania" | "companiaEnHombro">): boolean =>
  !!a.compania && !!a.companiaEnHombro && AVES_DEL_HOMBRO.includes(a.compania);

/** Mientras no exista «Cómo te ves» (datos pendientes), todas las cuentas usan esta apariencia. */
export const APARIENCIA_POR_DEFECTO: Apariencia = { cuerpo: "otro", piel: 1, peinado: "lienzo", colorPelo: COLOR_DE_PELO_POR_DEFECTO, bigote: null, barba: null };

/** Rango 1-20 → etapa visual 1-6 (1-4, 5-8, 9-12, 13-16, 17-19, 20). No retrocede: se usa el mayor rango alcanzado. */
export function etapaVisual(rango: number): number {
  const r = Math.min(20, Math.max(1, Math.trunc(rango)));
  return r === 20 ? 6 : Math.floor((r - 1) / 4) + 1;
}
export const ETAPAS_VISUALES = 6;

/** Forma del torso por etapa visual: decide la variante de lo que se apoya en el cuerpo. */
function forma(etapa: number): "huevo" | "abrigo" | "capa" {
  return etapa <= 2 ? "huevo" : etapa <= 4 ? "abrigo" : "capa";
}
const formaCorta = (etapa: number) => (etapa <= 2 ? "huevo" : "abrigo");
/** Lo que cubre la coronilla: con esto puesto, la capa del peinado no va y entra el pelo bajo la prenda (pelobajo). */
const CUBRE_EL_PEINADO = new Set(["gorra", "sombrero", "boina"]);

export const ANGULOS = [-90, -60, -30, 0, 30, 60, 90] as const;
export const CUADRO = { ancho: 600, alto: 800 } as const;

/** Claves de capa, de abajo hacia arriba, para una apariencia y una etapa. Vista "espalda": solo 180°. */
export function capasDeLaFigura(apariencia: Apariencia, etapa: number, vista: "frente" | "espalda" = "frente"): string[] {
  const { cuerpo } = apariencia;
  const f = forma(etapa);
  const claves = [`etapa/${cuerpo}/e${etapa}`, `piel/${cuerpo}/t${apariencia.piel}/e${etapa}`];
  if (vista === "frente") {
    claves.push(`rostro/${cuerpo}/${apariencia.rostro ?? "abiertos"}`);
    // El vello no tiene vista de espalda.
    if (apariencia.bigote) claves.push(`bigote/${apariencia.bigote}/${cuerpo}`);
    if (apariencia.barba) claves.push(`barba/${apariencia.barba}/${cuerpo}`);
  }
  // Gorra, sombrero y boina (2026-12-06): el pelo que queda bajo la prenda es su propia capa (pelobajo) y la capa del
  // peinado no va, en los 3 cuerpos. De espalda no hay capa de sombrero (solo se renderiza de frente): ahí va el peinado.
  const cubre = vista === "frente" && !!apariencia.cabeza && CUBRE_EL_PEINADO.has(apariencia.cabeza);
  if (cubre) {
    claves.push(`pelobajo/${apariencia.cabeza}/${cuerpo}/${apariencia.peinado}`);
  } else {
    claves.push(
      vista === "frente"
        ? `peinado/${cuerpo}/${apariencia.peinado}`
        : `peinado/${cuerpo}/${apariencia.peinado}/${f === "capa" ? "concapa" : "sincapa"}`,
    );
  }
  if (apariencia.espalda) claves.push(`espalda/${apariencia.espalda}/${cuerpo}/${f}`);
  if (vista === "frente") {
    // La mano va antes que el cuello. Un objeto de mano colgado y uno de cuello que cuelga del pecho (cámara, binoculares,
    // lupa, catalejo) no van juntos: con uno de esos en el cuello, el de mano se dibuja en la mano (poseQueSeDibuja).
    if (apariencia.mano) {
      const pose = poseQueSeDibuja(apariencia.mano.pose, apariencia.cuello) === "mano" ? "mano" : `colgado-${formaCorta(etapa)}`;
      claves.push(`mano/${apariencia.mano.objeto}/${cuerpo}/${pose}`);
    }
    if (apariencia.cuello) claves.push(`cuello/${apariencia.cuello}/${cuerpo}/${formaCorta(etapa)}`);
  }
  // El ave en el hombro es parte de la figura: gira con ella y tiene vista de espalda.
  if (companiaEnElHombro(apariencia)) claves.push(`hombro/${apariencia.compania}/${cuerpo}/${f}`);
  if (vista === "frente") {
    // La prenda que cubre no depende del peinado; las demás (laurel, lentes, audífonos) se recortan contra él.
    if (apariencia.cabeza) claves.push(cubre ? `cabeza/${apariencia.cabeza}/${cuerpo}` : `cabeza/${apariencia.cabeza}/${cuerpo}/${apariencia.peinado}`);
  }
  return claves;
}

/** Primer rango de cada etapa visual: 1, 5, 9, 13, 17 y 20. */
export function primerRangoDeEtapa(etapa: number): number {
  return etapa >= ETAPAS_VISUALES ? 20 : (Math.max(1, Math.trunc(etapa)) - 1) * 4 + 1;
}

/** Rango en que el avatar vuelve a cambiar de etapa, o null si ya está en la última. */
export function proximoCambioDeEtapa(rango: number): number | null {
  const etapa = etapaVisual(rango);
  return etapa >= ETAPAS_VISUALES ? null : primerRangoDeEtapa(etapa + 1);
}

/** Archivos de cada capa del manifiesto (vista → ruta relativa dentro de /api/avatar/capas/). */
export type CapasDelManifiesto = Record<string, Partial<Record<"frente" | "espalda" | "reposo" | "contenta", string>>>;
