// Avatar de gamificación de una cuenta (2026-11-29): su etapa visual, su apariencia y el retrato de Inicio.
// Las capas y sus reglas están en avatar-capas.ts; aquí se leen los datos de la persona y se arma la imagen.
// Solo servidor.

import { readFile } from "fs/promises";
import sharp from "sharp";
import { pool } from "@/lib/db";
import {
  APARIENCIA_POR_DEFECTO,
  ANGULOS,
  BARBAS,
  BIGOTES,
  COLORES_DE_PELO,
  COLOR_DE_PELO_POR_DEFECTO,
  CUADRO,
  CUERPOS,
  PEINADOS,
  RETRATO,
  TONOS_DE_PIEL,
  capasDeLaFigura,
  etapaVisual,
  ETAPAS_VISUALES,
  leerManifiesto,
  rutaDeArchivo,
  type Apariencia,
  type Barba,
  type Bigote,
  type ColorDePelo,
  companiaEnElHombro,
  poseQueSeDibuja,
  type Cuerpo,
  type Manifiesto,
} from "./avatar-capas";
import { capaConPelo, capaTintada, etapaTintada, tintesDeLaEtapa } from "./avatar-tinte";
import { colorDeTunicaEfectivo, esColorDeTunica, rolDelColorDeTunica, type ColorDeTunica } from "./avatar-tunica";
import type { AvatarDeProgreso } from "./progreso-tipos";
import { OBJETOS_DE_ROL, POSES_DE_MANO, RANURAS_DE_OBJETO, type OrigenDeObjeto, type PoseDeMano, type RanuraDeObjeto } from "./objetos-avatar";
import { rolesDelAvatar } from "./avatar-roles";
import { DISENO_DE_LA_COMPANIA, lugarDeLaCompania } from "./avatar-compania";
import { TEXTOS } from "./textos";

/** Etapa visual de la cuenta, por su mayor rango alcanzado (rango_actual nunca baja). Sin progreso: etapa 1. */
export async function etapaDeLaCuenta(usuarioId: number | string): Promise<number> {
  const { rows } = await pool.query<{ rango: number | null }>(
    `SELECT rango_actual AS rango FROM usuario_progreso WHERE usuario_id = $1`,
    [usuarioId],
  );
  return etapaVisual(rows[0]?.rango ?? 1);
}

export type ObjetoPoseido = { clave: string; nombre: string; ranura: RanuraDeObjeto; origen: OrigenDeObjeto };

/**
 * Objetos del avatar que tiene la cuenta (activos en el catálogo): los de rango y sorpresa, del más antiguo al más nuevo,
 * y al final los de los roles vigentes (2026-12-11). Los de rol no están en usuario_objetos: se tienen mientras dure el rol.
 */
export async function objetosDeLaCuenta(usuarioId: number | string): Promise<ObjetoPoseido[]> {
  const [{ rows }, roles] = await Promise.all([
    pool.query<ObjetoPoseido>(
      `SELECT o.clave, o.nombre, o.categoria AS ranura, o.origen
         FROM usuario_objetos uo JOIN objetos o ON o.id = uo.objeto_id
        WHERE uo.usuario_id = $1 AND o.origen IS NOT NULL AND o.origen <> 'rol' AND o.activo
        ORDER BY uo.obtenido_en, o.id`,
      [usuarioId],
    ),
    rolesDelAvatar(usuarioId),
  ]);
  const deRol = OBJETOS_DE_ROL.filter((o) => o.rol && roles.has(o.rol)).map((o) => o.clave);
  if (deRol.length === 0) return rows;
  const { rows: delRol } = await pool.query<ObjetoPoseido>(
    `SELECT clave, nombre, categoria AS ranura, origen FROM objetos WHERE clave = ANY($1::text[]) AND activo ORDER BY id`,
    [deRol],
  );
  return [...rows, ...delRol];
}

/**
 * Nombres de los objetos de rol que la persona dejó puestos y hoy no puede llevar porque perdió el rol (2026-12-11).
 * Siguen guardados: guardarAvatar no los suelta y vuelven en cuanto recupera el rol. Los del rol «semanal» (el dragón)
 * van aparte, en `escapados`: de ellos no se dice que se quitaron, sino que se escaparon y hay que encontrarlos.
 */
export async function objetosDeRolSinRol(usuarioId: number | string): Promise<{ sinRol: string[]; escapados: string[] }> {
  const [fila, roles] = await Promise.all([filaDeAvatar(usuarioId), rolesDelAvatar(usuarioId)]);
  if (!fila) return { sinRol: [], escapados: [] };
  const puestos = new Set([fila.cabeza, fila.cuello, fila.espalda, fila.mano, fila.compania].filter((c): c is string => !!c));
  const sinElRol = OBJETOS_DE_ROL.filter((o) => puestos.has(o.clave) && !(o.rol && roles.has(o.rol)));
  return {
    sinRol: sinElRol.filter((o) => o.rol !== "semanal").map((o) => o.nombre),
    escapados: sinElRol.filter((o) => o.rol === "semanal").map((o) => o.nombre),
  };
}

/** Claves de lo que la cuenta tiene puesto ahora, en las cinco ranuras. */
export async function objetosPuestosDeLaCuenta(usuarioId: number | string): Promise<Set<string>> {
  const fila = await filaDeAvatar(usuarioId);
  return new Set(fila ? [fila.cabeza, fila.cuello, fila.espalda, fila.mano, fila.compania].filter((c): c is string => !!c) : []);
}

type FilaDeAvatar = {
  cuerpo: Cuerpo;
  piel: number;
  peinado: string;
  color_pelo: string;
  bigote: string | null;
  barba: string | null;
  mano_pose: PoseDeMano;
  cabeza: string | null;
  cuello: string | null;
  espalda: string | null;
  mano: string | null;
  compania: string | null;
  color_tunica: string | null;
  color_capa: string | null;
  compania_hombro: boolean;
};

async function filaDeAvatar(usuarioId: number | string): Promise<FilaDeAvatar | null> {
  const { rows } = await pool.query<FilaDeAvatar>(
    `SELECT a.cuerpo, a.piel, a.peinado, a.color_pelo, a.bigote, a.barba, a.mano_pose, a.color_tunica, a.color_capa, a.compania_hombro,
            c.clave AS cabeza, cu.clave AS cuello, e.clave AS espalda, m.clave AS mano, co.clave AS compania
       FROM usuario_avatar a
       LEFT JOIN objetos c ON c.id = a.cabeza_id
       LEFT JOIN objetos cu ON cu.id = a.cuello_id
       LEFT JOIN objetos e ON e.id = a.espalda_id
       LEFT JOIN objetos m ON m.id = a.mano_id
       LEFT JOIN objetos co ON co.id = a.compania_id
      WHERE a.usuario_id = $1`,
    [usuarioId],
  );
  return rows[0] ?? null;
}

/**
 * Apariencia de la cuenta: «Cómo te ves» y lo que lleva puesto. Sin fila, la de por defecto. Un objeto equipado que
 * ya no tiene (o se desactivó en el catálogo) no se dibuja.
 */
export async function aparienciaDeLaCuenta(usuarioId: number | string): Promise<Apariencia> {
  const [fila, objetos, roles] = await Promise.all([filaDeAvatar(usuarioId), objetosDeLaCuenta(usuarioId), rolesDelAvatar(usuarioId)]);
  if (!fila) return APARIENCIA_POR_DEFECTO;
  const tiene = new Set(objetos.map((o) => o.clave));
  const si = (clave: string | null) => (clave && tiene.has(clave) ? clave : null);
  const cuerpo = CUERPOS.includes(fila.cuerpo) ? fila.cuerpo : APARIENCIA_POR_DEFECTO.cuerpo;
  const peinado = PEINADOS[cuerpo].includes(fila.peinado) ? fila.peinado : PEINADOS[cuerpo][0];
  const mano = si(fila.mano);
  return {
    cuerpo,
    piel: (TONOS_DE_PIEL as readonly number[]).includes(fila.piel) ? (fila.piel as Apariencia["piel"]) : 1,
    peinado,
    colorPelo: (COLORES_DE_PELO as readonly string[]).includes(fila.color_pelo) ? (fila.color_pelo as ColorDePelo) : COLOR_DE_PELO_POR_DEFECTO,
    bigote: (BIGOTES as readonly string[]).includes(fila.bigote ?? "") ? (fila.bigote as Bigote) : null,
    barba: (BARBAS as readonly string[]).includes(fila.barba ?? "") ? (fila.barba as Barba) : null,
    cabeza: si(fila.cabeza),
    cuello: si(fila.cuello),
    espalda: si(fila.espalda),
    mano: mano ? { objeto: mano, pose: fila.mano_pose } : null,
    compania: si(fila.compania),
    colorTunica: colorDeTunicaEfectivo(fila.color_tunica, roles),
    colorCapa: colorDeTunicaEfectivo(fila.color_capa, roles),
    companiaEnHombro: !!fila.compania_hombro,
  };
}

/**
 * El color de túnica que la persona eligió, aunque hoy no tenga el rol que lo da (aparienciaDeLaCuenta solo da el que se
 * dibuja). Se conserva para cuando recupere el rol.
 */
export async function colorDeTunicaGuardado(usuarioId: number | string): Promise<ColorDeTunica | null> {
  const fila = await filaDeAvatar(usuarioId);
  return esColorDeTunica(fila?.color_tunica) ? fila.color_tunica : null;
}

/** Los colores de túnica y de capa que eligió, aunque hoy no tenga el rol que los da (se conservan). */
export async function coloresGuardados(usuarioId: number | string): Promise<{ tunica: ColorDeTunica | null; capa: ColorDeTunica | null }> {
  const fila = await filaDeAvatar(usuarioId);
  return {
    tunica: esColorDeTunica(fila?.color_tunica) ? fila.color_tunica : null,
    capa: esColorDeTunica(fila?.color_capa) ? fila.color_capa : null,
  };
}

/** Cambios de «Cómo te ves» y de lo equipado. Todo es opcional; lo que no viene se queda igual. */
export type CambiosDelAvatar = {
  cuerpo?: unknown;
  piel?: unknown;
  peinado?: unknown;
  /** Color de pelo (y de vello): uno de COLORES_DE_PELO. */
  colorPelo?: unknown;
  /** Un bigote de BIGOTES, o null para ninguno. */
  bigote?: unknown;
  /** Una barba de BARBAS, o null para ninguna. */
  barba?: unknown;
  /** Un color de COLORES_DE_TUNICA de un rol que la persona tiene hoy, o null para el color de su etapa. */
  colorTunica?: unknown;
  /** Color de la capa y del aro del pedestal: misma paleta y regla que la túnica; null para los de siempre. */
  colorCapa?: unknown;
  /** true: el ave de compañía (guacamaya, águila o búho) va en el hombro; false: al lado. */
  companiaEnHombro?: unknown;
  /**
   * Una ranura, o varias en una lista (2026-12-03): el objeto (su clave) o null para quitarlo; en «mano», también la
   * pose. Todo se valida antes de guardar y se guarda de una vez: o queda todo o no queda nada.
   */
  equipar?: CambioDeRanura | CambioDeRanura[];
};

export type CambioDeRanura = { ranura?: unknown; objeto?: unknown; pose?: unknown };

/** Por qué no se guardó: el mensaje para la persona y, si fue por un objeto, su ranura (para marcarla en la pantalla). */
export type ErrorDelAvatar = { error: string; ranura?: RanuraDeObjeto };

/** Valida y guarda. Devuelve el error para la persona, o null si se guardó. */
export async function guardarAvatar(usuarioId: number | string, cambios: CambiosDelAvatar): Promise<ErrorDelAvatar | null> {
  const T = TEXTOS.avatar.errores;
  const actual = await aparienciaDeLaCuenta(usuarioId);

  let cuerpo = actual.cuerpo;
  if (cambios.cuerpo !== undefined) {
    if (!CUERPOS.includes(cambios.cuerpo as Cuerpo)) return { error: T.cuerpo };
    cuerpo = cambios.cuerpo as Cuerpo;
  }
  let piel = actual.piel;
  if (cambios.piel !== undefined) {
    if (!(TONOS_DE_PIEL as readonly unknown[]).includes(cambios.piel)) return { error: T.piel };
    piel = cambios.piel as Apariencia["piel"];
  }
  let peinado = PEINADOS[cuerpo].includes(actual.peinado) ? actual.peinado : PEINADOS[cuerpo][0];
  if (cambios.peinado !== undefined) {
    if (typeof cambios.peinado !== "string" || !PEINADOS[cuerpo].includes(cambios.peinado)) return { error: T.peinado };
    peinado = cambios.peinado;
  }

  let colorPelo = actual.colorPelo ?? COLOR_DE_PELO_POR_DEFECTO;
  if (cambios.colorPelo !== undefined) {
    if (!(COLORES_DE_PELO as readonly unknown[]).includes(cambios.colorPelo)) return { error: T.colorPelo };
    colorPelo = cambios.colorPelo as ColorDePelo;
  }
  let bigote: Bigote | null = actual.bigote ?? null;
  if (cambios.bigote !== undefined) {
    if (cambios.bigote !== null && !(BIGOTES as readonly unknown[]).includes(cambios.bigote)) return { error: T.bigote };
    bigote = cambios.bigote as Bigote | null;
  }
  let barba: Barba | null = actual.barba ?? null;
  if (cambios.barba !== undefined) {
    if (cambios.barba !== null && !(BARBAS as readonly unknown[]).includes(cambios.barba)) return { error: T.barba };
    barba = cambios.barba as Barba | null;
  }

  const equipo: Record<RanuraDeObjeto, string | null> = {
    cabeza: actual.cabeza ?? null,
    cuello: actual.cuello ?? null,
    espalda: actual.espalda ?? null,
    mano: actual.mano?.objeto ?? null,
    compania: actual.compania ?? null,
  };
  // Un objeto de rol puesto cuyo rol se perdió no se dibuja (actual lo da como vacío), pero sigue guardado: si la persona
  // cambia otra cosa y guarda, no se suelta. Solo se suelta si ella toca esa ranura (2026-12-11).
  const guardada = await filaDeAvatar(usuarioId);
  const deRolGuardados: Partial<Record<RanuraDeObjeto, string>> = {};
  for (const r of RANURAS_DE_OBJETO) {
    const clave = guardada?.[r];
    if (clave && !equipo[r] && OBJETOS_DE_ROL.some((o) => o.clave === clave && o.ranura === r)) deRolGuardados[r] = clave;
  }
  // El color de túnica elegido se conserva aunque el rol se pierda; solo se cambia si ella lo toca, y solo a un color de un
  // rol que tiene hoy.
  let colorTunica: ColorDeTunica | null = esColorDeTunica(guardada?.color_tunica) ? guardada.color_tunica : null;
  if (cambios.colorTunica !== undefined) {
    if (cambios.colorTunica !== null && !esColorDeTunica(cambios.colorTunica)) return { error: T.colorTunica };
    if (cambios.colorTunica !== null && cambios.colorTunica !== colorTunica) {
      const roles = await rolesDelAvatar(usuarioId);
      if (!roles.has(rolDelColorDeTunica(cambios.colorTunica))) return { error: T.colorTunicaSinRol };
    }
    colorTunica = cambios.colorTunica;
  }
  // El color de capa sigue la misma regla.
  let colorCapa: ColorDeTunica | null = esColorDeTunica(guardada?.color_capa) ? guardada.color_capa : null;
  if (cambios.colorCapa !== undefined) {
    if (cambios.colorCapa !== null && !esColorDeTunica(cambios.colorCapa)) return { error: T.colorCapa };
    if (cambios.colorCapa !== null && cambios.colorCapa !== colorCapa) {
      const roles = await rolesDelAvatar(usuarioId);
      if (!roles.has(rolDelColorDeTunica(cambios.colorCapa))) return { error: T.colorCapaSinRol };
    }
    colorCapa = cambios.colorCapa;
  }
  let companiaEnHombro = !!guardada?.compania_hombro;
  if (cambios.companiaEnHombro !== undefined) {
    if (typeof cambios.companiaEnHombro !== "boolean") return { error: T.hombro };
    companiaEnHombro = cambios.companiaEnHombro;
  }

  const tocadas = new Set<RanuraDeObjeto>();
  let pose: PoseDeMano = actual.mano?.pose ?? guardada?.mano_pose ?? "colgado";
  if (cambios.equipar !== undefined) {
    const lista = Array.isArray(cambios.equipar) ? cambios.equipar : [cambios.equipar];
    if (lista.length > RANURAS_DE_OBJETO.length) return { error: T.ranura };
    const propios = await objetosDeLaCuenta(usuarioId);
    for (const cambio of lista) {
      const { ranura, objeto, pose: nuevaPose } = (cambio ?? {}) as CambioDeRanura;
      if (!RANURAS_DE_OBJETO.includes(ranura as RanuraDeObjeto)) return { error: T.ranura };
      const r = ranura as RanuraDeObjeto;
      tocadas.add(r);
      if (objeto === null) {
        equipo[r] = null;
      } else {
        if (typeof objeto !== "string") return { error: T.objeto, ranura: r };
        const propio = propios.find((o) => o.clave === objeto);
        if (!propio) return { error: T.noLoTienes, ranura: r };
        if (propio.ranura !== r) return { error: T.otraRanura, ranura: r };
        equipo[r] = objeto;
      }
      if (nuevaPose !== undefined) {
        if (r !== "mano" || !POSES_DE_MANO.includes(nuevaPose as PoseDeMano)) return { error: T.pose, ranura: r };
        pose = nuevaPose as PoseDeMano;
      }
    }
  }

  // Un objeto colgado y una cámara o unos binoculares se tapan: con uno de esos en el cuello, el objeto va en la mano.
  // Se mira el cuello que se ve (antes de reponer un objeto de rol guardado que hoy no se lleva).
  if (equipo.mano) pose = poseQueSeDibuja(pose, equipo.cuello);

  for (const [r, clave] of Object.entries(deRolGuardados) as [RanuraDeObjeto, string][]) {
    if (!tocadas.has(r)) equipo[r] = clave;
  }

  await pool.query(
    `INSERT INTO usuario_avatar (usuario_id, cuerpo, piel, peinado, color_pelo, bigote, barba, cabeza_id, cuello_id,
                                 espalda_id, mano_id, mano_pose, compania_id, color_tunica, color_capa, compania_hombro, actualizado_en)
     VALUES ($1, $2, $3, $4, $11, $12, $13,
             (SELECT id FROM objetos WHERE clave = $5), (SELECT id FROM objetos WHERE clave = $6),
             (SELECT id FROM objetos WHERE clave = $7), (SELECT id FROM objetos WHERE clave = $8), $9,
             (SELECT id FROM objetos WHERE clave = $10), $14, $15, $16, NOW())
     ON CONFLICT (usuario_id) DO UPDATE SET
       cuerpo = EXCLUDED.cuerpo, piel = EXCLUDED.piel, peinado = EXCLUDED.peinado,
       color_pelo = EXCLUDED.color_pelo, bigote = EXCLUDED.bigote, barba = EXCLUDED.barba,
       cabeza_id = EXCLUDED.cabeza_id, cuello_id = EXCLUDED.cuello_id, espalda_id = EXCLUDED.espalda_id,
       mano_id = EXCLUDED.mano_id, mano_pose = EXCLUDED.mano_pose, compania_id = EXCLUDED.compania_id,
       color_tunica = EXCLUDED.color_tunica, color_capa = EXCLUDED.color_capa, compania_hombro = EXCLUDED.compania_hombro,
       actualizado_en = NOW()`,
    [usuarioId, cuerpo, piel, peinado, equipo.cabeza, equipo.cuello, equipo.espalda, equipo.mano, pose, equipo.compania, colorPelo, bigote, barba, colorTunica, colorCapa, companiaEnHombro],
  );
  return null;
}

/** Versión de la imagen: cambia con el render, la etapa o la apariencia. Va en la URL (?v=) para la caché. */
export function versionDelAvatar(huella: string, etapa: number, apariencia: Apariencia): string {
  const partes = [huella, etapa, apariencia.cuerpo, apariencia.piel, apariencia.peinado, apariencia.colorPelo ?? "",
    apariencia.bigote ?? "", apariencia.barba ?? "", apariencia.rostro ?? "",
    apariencia.cabeza ?? "", apariencia.cuello ?? "", apariencia.espalda ?? "",
    apariencia.mano ? `${apariencia.mano.objeto}:${apariencia.mano.pose}` : "", apariencia.colorTunica ?? "", apariencia.colorCapa ?? "",
    companiaEnElHombro(apariencia) ? `h${apariencia.compania}` : ""];
  return partes.join(".").replace(/[^a-z0-9.:]/gi, "");
}

/** Avatar de Inicio y del sendero: etapa visual por el rango y la URL del retrato con su versión (2026-11-29). */
export async function avatarDeProgreso(usuarioId: number | string, rango: number): Promise<AvatarDeProgreso> {
  const etapa = etapaVisual(rango);
  const [apariencia, datos] = await Promise.all([aparienciaDeLaCuenta(usuarioId), leerManifiesto()]);
  return {
    etapa,
    totalDeEtapas: ETAPAS_VISUALES,
    retrato: datos ? `/api/avatar/retrato?v=${encodeURIComponent(versionDelAvatar(datos.huella, etapa, apariencia))}` : null,
  };
}

/** Caché del servidor de retratos ya armados, por versión. Acotada: se expulsa la entrada más antigua. */
/**
 * Una capa de la figura lista para apilar en el servidor: el pelo y el vello teñidos con el color de pelo, la etapa con
 * el color de túnica (si lo hay y existe su máscara), o la imagen tal cual.
 */
async function recorteDeLaCapa(
  manifiesto: Manifiesto,
  clave: string,
  ruta: string,
  apariencia: Apariencia,
  cuadro: { left: number; top: number; width: number; height: number },
): Promise<Buffer> {
  if (capaConPelo(clave)) return capaTintada(ruta, apariencia.colorPelo ?? COLOR_DE_PELO_POR_DEFECTO, cuadro);
  const tintes = tintesDeLaEtapa(manifiesto, clave, "frente", { tunica: apariencia.colorTunica, capa: apariencia.colorCapa });
  if (tintes.length > 0) return etapaTintada(ruta, tintes, cuadro);
  return sharp(await readFile(ruta)).extract(cuadro).png().toBuffer();
}

const RETRATOS_EN_MEMORIA = 200;
const retratos = new Map<string, Buffer>();

/** Retrato de Inicio: las capas de frente (0°) apiladas en el orden de la figura, recortadas a cabeza y hombros. WebP de 128 px. */
export async function componerRetrato(etapa: number, apariencia: Apariencia): Promise<Buffer | null> {
  const datos = await leerManifiesto();
  if (!datos) return null;
  const { manifiesto, huella } = datos;
  const version = versionDelAvatar(huella, etapa, apariencia);
  const guardado = retratos.get(version);
  if (guardado) return guardado;

  const indice = ANGULOS.indexOf(RETRATO.angulo as (typeof ANGULOS)[number]);
  const recortes: { input: Buffer }[] = [];
  for (const clave of capasDeLaFigura(apariencia, etapa)) {
    const relativa = manifiesto.capas[clave]?.frente;
    if (!relativa) continue; // una capa que falta no rompe el retrato
    const archivo = rutaDeArchivo(manifiesto, relativa);
    if (!archivo) continue;
    const cuadro = { left: indice * CUADRO.ancho + RETRATO.x, top: RETRATO.y, width: RETRATO.ancho, height: RETRATO.alto };
    // El pelo y el vello salen del render en gris y la túnica lleva su máscara: se tiñen con los colores elegidos (avatar-tinte.ts).
    recortes.push({ input: await recorteDeLaCapa(manifiesto, clave, archivo.ruta, apariencia, cuadro) });
  }
  if (recortes.length === 0) return null;
  const lienzo = sharp({
    create: { width: RETRATO.ancho, height: RETRATO.alto, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  }).composite(recortes);
  const imagen = await sharp(await lienzo.png().toBuffer())
    .resize(RETRATO.salida, RETRATO.salida)
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer();
  if (retratos.size >= RETRATOS_EN_MEMORIA) retratos.delete(retratos.keys().next().value as string);
  retratos.set(version, imagen);
  return imagen;
}

/** Versión de la figura de un participante: la del retrato más la compañía, que en la figura sí se dibuja. */
export function versionDeLaFigura(huella: string, etapa: number, apariencia: Apariencia): string {
  return `${versionDelAvatar(huella, etapa, apariencia)}.${(apariencia.compania ?? "").replace(/[^a-z0-9]/gi, "")}.${DISENO_DE_LA_COMPANIA}`;
}

/**
 * Lo que identifica la figura de un participante (2026-12-03): su etapa, su apariencia y la versión que va en la URL
 * (?v=) y en el ETag. Solo consulta la base y el manifiesto: no arma la imagen. null si aún no hay imágenes.
 */
export async function figuraDeParticipante(usuarioId: number | string): Promise<{ etapa: number; apariencia: Apariencia; version: string } | null> {
  const [etapa, apariencia, datos] = await Promise.all([etapaDeLaCuenta(usuarioId), aparienciaDeLaCuenta(usuarioId), leerManifiesto()]);
  if (!datos) return null;
  return { etapa, apariencia, version: versionDeLaFigura(datos.huella, etapa, apariencia) };
}

/** Caché del servidor de figuras de participantes ya armadas, por versión (~35 KB cada una). Se expulsa la más antigua. */
const FIGURAS_EN_MEMORIA = 100;
const figuras = new Map<string, Buffer>();

/**
 * Figura frontal de un participante: solo sus capas alcanzadas y objetos equipados. Armarla cuesta ~0.5 s de CPU, así
 * que se guarda por versión: la misma etapa, apariencia y render dan la misma imagen, y cualquier cambio da otra versión.
 */
export async function componerFiguraDeParticipante(etapa: number, apariencia: Apariencia): Promise<Buffer | null> {
  const datos = await leerManifiesto();
  if (!datos) return null;
  const version = versionDeLaFigura(datos.huella, etapa, apariencia);
  const guardada = figuras.get(version);
  if (guardada) {
    // Al usarla pasa al final: la que se expulsa es la que lleva más tiempo sin pedirse.
    figuras.delete(version);
    figuras.set(version, guardada);
    return guardada;
  }
  const capas: { input: Buffer; left?: number; top?: number }[] = [];
  const indice = ANGULOS.indexOf(0);
  for (const clave of capasDeLaFigura(apariencia, etapa, "frente")) {
    const relativa = datos.manifiesto.capas[clave]?.frente;
    if (!relativa) continue;
    const archivo = rutaDeArchivo(datos.manifiesto, relativa);
    if (!archivo) continue;
    const cuadro = { left: indice * CUADRO.ancho, top: 0, width: CUADRO.ancho, height: CUADRO.alto };
    capas.push({ input: await recorteDeLaCapa(datos.manifiesto, clave, archivo.ruta, apariencia, cuadro) });
  }
  if (capas.length === 0) return null;
  // El ave en el hombro ya va en las capas de la figura; si no, la compañía va al lado.
  if (apariencia.compania && !companiaEnElHombro(apariencia)) {
    const relativa = datos.manifiesto.capas[`mascota/${apariencia.compania}`]?.reposo;
    const archivo = relativa ? rutaDeArchivo(datos.manifiesto, relativa) : null;
    if (archivo) {
      // Mismo tamaño y lugar que en el navegador (avatar-compania.ts): ancho, izquierda y abajo como parte del cuadro.
      const { ancho, izquierda, abajo } = lugarDeLaCompania(apariencia.compania);
      const lado = Math.round((CUADRO.ancho * ancho) / 100);
      capas.push({
        input: await sharp(await readFile(archivo.ruta)).resize(lado, lado).png().toBuffer(),
        left: Math.round((CUADRO.ancho * izquierda) / 100),
        top: CUADRO.alto - Math.round((CUADRO.alto * abajo) / 100) - lado,
      });
    }
  }
  const imagen = await sharp({
    create: { width: CUADRO.ancho, height: CUADRO.alto, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  }).composite(capas).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
  if (figuras.size >= FIGURAS_EN_MEMORIA) figuras.delete(figuras.keys().next().value as string);
  figuras.set(version, imagen);
  return imagen;
}
