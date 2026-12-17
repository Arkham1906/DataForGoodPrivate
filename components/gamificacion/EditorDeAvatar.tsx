"use client";

// Pantalla «Avatar» de Mi progreso (2026-11-29; lienzos «Escritorio · Avatar interactivo», «Teléfono · Avatar» y
// «Estados»): a la izquierda la figura, que se gira arrastrándola o con las flechas, y a la derecha lo que se puede
// cambiar: «Objetos» (un objeto por lugar: cabeza, cuello, espalda, mano y compañía) y «Cómo te ves» (cuerpo, tono de
// piel y peinado). Los cambios son un borrador hasta «Guardar»; «Descartar» los quita.
//
// Se guarda con un solo PUT /api/avatar con todo lo que cambió (2026-12-03): el servidor valida todo antes y guarda
// de una vez, así que o queda todo o no queda nada. Si falla, el borrador sigue igual y «Reintentar» lo vuelve a mandar.
// Estados: cuenta nueva (sin objetos), no se guardó (sin red o un objeto que el servidor rechaza, con la ranura
// marcada) y cargando (silueta hasta tener todas las capas).
// Los objetos que aún no tiene se ven como candado con su rango, o «por descubrir» si son de misión sorpresa (de esos
// solo llega cuántos hay, no su nombre; 2026-12-03): el
// servidor no manda nada de ellos. Texto en TEXTOS.avatar.pantalla. Datos: app/(dashboard)/progreso/avatar/page.tsx.

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BASE_PATH } from "@/lib/base-path";
import { buttonClasses } from "@/components/ui/Button";
import {
  ANGULOS,
  BARBAS,
  AVES_DEL_HOMBRO,
  BIGOTES,
  chocaAlColgar,
  COLORES_DE_PELO,
  COLOR_DE_PELO_POR_DEFECTO,
  CUERPOS,
  MUESTRA_DE_PELO,
  PEINADOS,
  RANURAS,
  TONOS_DE_PIEL,
  type Apariencia,
  type Barba,
  type Bigote,
  type CapasDelManifiesto,
  type ColorDePelo,
  type Cuerpo,
  type Pose,
  type Ranura,
} from "@/lib/gamificacion/avatar-figura";
import { COLORES_DE_TUNICA, coloresDeTunicaDelRol, colorDeTunicaEfectivo, rolDelColorDeTunica, type ColorDeTunica } from "@/lib/gamificacion/avatar-tunica";
import { OBJETOS_DE_RANGO, type ObjetoDelAvatar, type RolDelAvatar } from "@/lib/gamificacion/objetos-avatar";
import { TEXTOS } from "@/lib/gamificacion/textos";
import FiguraDelAvatar from "./FiguraDelAvatar";
import { SiluetaDeLaFigura } from "./EsqueletoDelAvatar";
import FichaDeEspalda from "./FichaDeEspalda";

const T = TEXTOS.avatar.pantalla;

export type DatosDelEditor = {
  rango: number;
  nombreDelRango: string;
  etapa: number;
  totalDeEtapas: number;
  apariencia: Apariencia;
  /** Claves de los objetos que la persona ya tiene. */
  poseidos: string[];
  /**
   * Objetos que la persona puede ver (2026-12-03, RNF-GAM-14): todos los de rango y los de sorpresa que ya tiene. De los
   * de sorpresa que aún no gana solo llega cuántos hay por ranura (`sorpresasPorDescubrir`), nunca su nombre.
   */
  objetosVisibles: ObjetoDelAvatar[];
  sorpresasPorDescubrir: Record<Ranura, number>;
  /** Nombres de los objetos de rol que dejó puestos y hoy no puede llevar por haber perdido el rol (siguen guardados). */
  sinRol: string[];
  /** Objetos de los retos semanales (el dragón) que dejó puestos y hoy no lleva: se escaparon y hay que encontrarlos. */
  escapados: string[];
  /** Roles que la persona tiene hoy: cada uno da tres colores de túnica. */
  rolesVigentes: RolDelAvatar[];
  /** Color de túnica que eligió, aunque hoy no tenga el rol que lo da (se conserva para cuando lo recupere). */
  colorTunicaGuardado: ColorDeTunica | null;
  /** Color de capa (y del aro del pedestal) que eligió, con la misma regla que el de túnica. */
  colorCapaGuardado: ColorDeTunica | null;
  huella: string;
  capas: CapasDelManifiesto;
};

type Borrador = {
  cuerpo: Cuerpo;
  piel: (typeof TONOS_DE_PIEL)[number];
  peinado: string;
  colorPelo: ColorDePelo;
  bigote: Bigote | null;
  barba: Barba | null;
  /** El color elegido, aunque hoy no se vea (su rol se perdió); null, el color de la etapa. */
  colorTunica: ColorDeTunica | null;
  /** Igual que colorTunica, para la capa y el aro del pedestal. */
  colorCapa: ColorDeTunica | null;
  /** Guacamaya, águila o búho: en el hombro en vez de al lado. */
  companiaEnHombro: boolean;
  equipo: Record<Ranura, string | null>;
  pose: Pose;
};

const aBorrador = (a: Apariencia, colorTunica: ColorDeTunica | null, colorCapa: ColorDeTunica | null): Borrador => ({
  cuerpo: a.cuerpo,
  piel: a.piel,
  peinado: a.peinado,
  colorPelo: a.colorPelo ?? COLOR_DE_PELO_POR_DEFECTO,
  bigote: a.bigote ?? null,
  barba: a.barba ?? null,
  colorTunica,
  colorCapa,
  companiaEnHombro: !!a.companiaEnHombro,
  equipo: { cabeza: a.cabeza ?? null, cuello: a.cuello ?? null, espalda: a.espalda ?? null, mano: a.mano?.objeto ?? null, compania: a.compania ?? null },
  pose: a.mano?.pose ?? "colgado",
});

const aApariencia = (b: Borrador, roles: ReadonlySet<RolDelAvatar>): Apariencia => ({
  cuerpo: b.cuerpo,
  piel: b.piel,
  peinado: b.peinado,
  colorPelo: b.colorPelo,
  bigote: b.bigote,
  barba: b.barba,
  colorTunica: colorDeTunicaEfectivo(b.colorTunica, roles),
  colorCapa: colorDeTunicaEfectivo(b.colorCapa, roles),
  companiaEnHombro: b.companiaEnHombro,
  cabeza: b.equipo.cabeza,
  cuello: b.equipo.cuello,
  espalda: b.equipo.espalda,
  mano: b.equipo.mano ? { objeto: b.equipo.mano, pose: b.pose } : null,
  compania: b.equipo.compania,
});

/** ¿Cambió «Cómo te ves»? (cuerpo, piel, peinado, color de pelo, color de túnica, bigote o barba) */
const cambioElAspecto = (a: Borrador, b: Borrador) =>
  a.cuerpo !== b.cuerpo || a.piel !== b.piel || a.peinado !== b.peinado || a.colorPelo !== b.colorPelo || a.bigote !== b.bigote || a.barba !== b.barba || a.colorTunica !== b.colorTunica || a.colorCapa !== b.colorCapa;
const cambioLaRanura = (a: Borrador, b: Borrador, r: Ranura) => a.equipo[r] !== b.equipo[r] || (r === "mano" && !!b.equipo.mano && a.pose !== b.pose);

/** Color del tono de piel, tomado de la propia figura (promedio de la capa de piel de frente). */
const COLOR_DE_PIEL: Record<(typeof TONOS_DE_PIEL)[number], string> = { 1: "#f6e8c7", 2: "#e4ac81", 3: "#9e6d58" };

const TRAZOS = {
  candado: "M7 11V7a5 5 0 0 1 10 0v4 M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z",
  prohibido: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M5.6 5.6l12.8 12.8",
  palomita: "M20 6 9 17l-5-5",
  alerta: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M12 8v4 M12 16h.01",
  izquierda: "M15 18l-6-6 6-6",
  derecha: "M9 18l6-6-6-6",
} as const;

function Icono({ trazo, className = "h-5 w-5", grosor = 1.9 }: { trazo: string; className?: string; grosor?: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className} fill="none" stroke="currentColor" strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round">
      <path d={trazo} />
    </svg>
  );
}

const ENFOQUE = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";
const ETIQUETA_MONO = "font-mono text-11 font-semibold uppercase tracking-wide text-system-500";

/** Casilla del inventario: marcada con borde azul y palomita; la que aún no se gana va punteada y sin acción. */
function Casilla({
  marcada = false,
  bloqueada = false,
  etiqueta,
  alPulsar,
  desactivada = false,
  conError = false,
  conPie = false,
  children,
}: {
  marcada?: boolean;
  bloqueada?: boolean;
  etiqueta: string;
  alPulsar?: () => void;
  desactivada?: boolean;
  conError?: boolean;
  /** Deja abajo, dentro de la casilla, el hueco para un segundo botón que se coloca encima (no puede ir anidado). */
  conPie?: boolean;
  children: ReactNode;
}) {
  const base = "relative flex h-full min-h-[92px] w-full flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-12 font-semibold leading-tight";
  if (bloqueada) {
    return (
      <div role="img" aria-label={etiqueta} className={`${base} border border-dashed border-system-300 bg-system-50 text-system-600`}>
        {children}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={alPulsar}
      disabled={desactivada}
      aria-pressed={marcada}
      aria-label={etiqueta}
      className={`${base} ${conPie ? "pb-11" : ""} transition-[border-color,background-color,scale] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none motion-reduce:active:scale-100 ${ENFOQUE} ${
        marcada
          ? "border-2 border-brand-600 bg-brand-50 text-system-900"
          : conError
            ? "border-2 border-error-600 bg-error-50 text-system-900"
            : "border border-system-200 bg-white text-system-900 hover:border-brand-600"
      }`}
    >
      {children}
      {marcada && (
        <span aria-hidden="true" className="avatar-palomita absolute right-1.5 top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-brand-600 text-white">
          <Icono trazo={TRAZOS.palomita} className="h-3 w-3" grosor={3} />
        </span>
      )}
    </button>
  );
}

function IconoDelObjeto({ clave, huella }: { clave: string; huella: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- icono privado del servidor, ya optimizado (WebP 160x160)
    <img src={`${BASE_PATH}/api/avatar/iconos/${clave}?v=${encodeURIComponent(huella)}`} alt="" width={40} height={40} draggable={false} className="h-10 w-10 select-none object-contain" />
  );
}

/** Objetos de una ranura en el orden del inventario: los que tiene (por rango), los que faltan (por rango) y los de sorpresa por descubrir. */
function objetosDeLaRanura(ranura: Ranura, poseidos: ReadonlySet<string>, datos: Pick<DatosDelEditor, "objetosVisibles" | "sorpresasPorDescubrir">) {
  const todos = datos.objetosVisibles.filter((o) => o.ranura === ranura);
  const porRango = (a: ObjetoDelAvatar, b: ObjetoDelAvatar) => (a.rango ?? 99) - (b.rango ?? 99);
  const tiene = todos.filter((o) => poseidos.has(o.clave)).sort(porRango);
  // Los de rango primero, por rango; después los de rol (2026-12-11).
  const faltan = todos.filter((o) => !poseidos.has(o.clave) && (o.origen === "rango" || o.origen === "rol")).sort((a, b) => (a.origen === b.origen ? porRango(a, b) : a.origen === "rango" ? -1 : 1));
  const porDescubrir = datos.sorpresasPorDescubrir[ranura] ?? 0;
  return { total: todos.length + porDescubrir, tiene, faltan, porDescubrir };
}

const ORDEN_DE_ANGULOS = ANGULOS as readonly number[];
const INDICE_DE_FRENTE = ORDEN_DE_ANGULOS.indexOf(0);
/** Píxeles de arrastre que valen un ángulo. */
const PX_POR_ANGULO = 42;
/** Cuánto dura la sonrisa después de guardar (lienzo aprobado: «el rostro pasa un momento a feliz»). */
const DURACION_DEL_FESTEJO = 1400;
const POSES = ["colgado", "mano"] as const satisfies readonly Pose[];

export default function EditorDeAvatar({ datos }: { datos: DatosDelEditor }) {
  const router = useRouter();
  const { apariencia: inicial, huella, capas, etapa } = datos;
  const roles = useMemo(() => new Set<RolDelAvatar>(datos.rolesVigentes), [datos.rolesVigentes]);
  const poseidos = useMemo(() => new Set(datos.poseidos), [datos.poseidos]);

  const [guardado, setGuardado] = useState<Borrador>(() => aBorrador(inicial, datos.colorTunicaGuardado, datos.colorCapaGuardado));
  const [borrador, setBorrador] = useState<Borrador>(() => aBorrador(inicial, datos.colorTunicaGuardado, datos.colorCapaGuardado));
  const [pestana, setPestana] = useState<"objetos" | "aspecto">("aspecto");
  /** Pestaña de la sección de colores del atuendo. */
  const [parteDeColor, setParteDeColor] = useState<"tunica" | "capa">("tunica");
  const [indice, setIndice] = useState(INDICE_DE_FRENTE);
  /** Objeto de espalda cuya ficha está abierta (frente y espalda lado a lado). */
  const [fichaDe, setFichaDe] = useState<string | null>(null);
  /** Tras guardar, por un momento: la figura sonríe y da un saltito, y la compañía se alegra. */
  const [festejando, setFestejando] = useState(false);
  const [lista, setLista] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState<{ tipo: "red" | "servidor"; texto: string; ranura?: Ranura } | null>(null);
  const origenDeLaFicha = useRef<HTMLElement | null>(null);
  const finDelFestejo = useRef<number | null>(null);
  const arrastre = useRef<{ x: number; indice: number } | null>(null);

  const hayCambios =
    cambioElAspecto(guardado, borrador) || RANURAS.some((r) => cambioLaRanura(guardado, borrador, r)) || guardado.companiaEnHombro !== borrador.companiaEnHombro;
  const sinObjetos = poseidos.size === 0;
  /** El color de túnica que se ve ahora (el elegido solo cuenta si tiene el rol que lo da). */
  const efectivoDeLaTunica = colorDeTunicaEfectivo(borrador.colorTunica, roles);
  const efectivoDeLaCapa = colorDeTunicaEfectivo(borrador.colorCapa, roles);

  // Avisa si se intenta salir con cambios sin guardar.
  useEffect(() => {
    if (!hayCambios) return;
    const alSalir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", alSalir);
    return () => window.removeEventListener("beforeunload", alSalir);
  }, [hayCambios]);

  const alListaLaFigura = useCallback(() => setLista(true), []);

  const aparienciaDeLaFigura = useMemo(() => ({ ...aApariencia(borrador, roles), rostro: festejando ? ("feliz" as const) : undefined }), [borrador, roles, festejando]);

  // El rostro feliz y la compañía contenta se piden de antemano: al guardar cambian sin esperar a la red.
  useEffect(() => {
    if (!lista) return;
    const urls = [capas[`rostro/${borrador.cuerpo}/feliz`]?.frente, borrador.equipo.compania ? capas[`mascota/${borrador.equipo.compania}`]?.contenta : undefined];
    for (const relativa of urls) if (relativa) new Image().src = `${BASE_PATH}/api/avatar/capas/${relativa}?v=${encodeURIComponent(huella)}`;
  }, [lista, capas, huella, borrador.cuerpo, borrador.equipo.compania]);
  useEffect(() => () => void (finDelFestejo.current && window.clearTimeout(finDelFestejo.current)), []);

  const editar = (cambios: (b: Borrador) => Borrador) => {
    setBorrador(cambios);
    setError(null);
    setAviso("");
  };
  const poner = (ranura: Ranura, clave: string | null) => {
    // Una cámara o unos binoculares tapan lo que cuelga del pecho: el objeto de mano colgado pasa a la mano y se avisa.
    const pasaALaMano = ranura === "cuello" && chocaAlColgar(clave) && !!borrador.equipo.mano && borrador.pose === "colgado";
    // Un objeto de mano nuevo con cámara o binoculares puestos tampoco se cuelga.
    const enLaMano = pasaALaMano || (ranura === "mano" && !!clave && chocaAlColgar(borrador.equipo.cuello));
    editar((b) => ({ ...b, equipo: { ...b.equipo, [ranura]: clave }, pose: enLaMano ? "mano" : b.pose }));
    if (pasaALaMano) {
      const nombre = datos.objetosVisibles.find((o) => o.clave === borrador.equipo.mano)?.nombre;
      if (nombre) setAviso(T.pasaALaMano(nombre));
    }
  };
  /** Con cámara o binoculares en el cuello no se puede colgar el objeto de mano. */
  const sinColgar = chocaAlColgar(borrador.equipo.cuello);
  const cambiarCuerpo = (cuerpo: Cuerpo) => editar((b) => (b.cuerpo === cuerpo ? b : { ...b, cuerpo }));

  const girar = (paso: number) => setIndice((i) => Math.min(ORDEN_DE_ANGULOS.length - 1, Math.max(0, i + paso)));
  const puedeGirar = lista;

  const alPulsarEscenario = (e: PointerEvent<HTMLDivElement>) => {
    if (!puedeGirar) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    arrastre.current = { x: e.clientX, indice };
  };
  const alMoverEscenario = (e: PointerEvent<HTMLDivElement>) => {
    const a = arrastre.current;
    if (!a || !puedeGirar) return;
    // Arrastrar a la derecha vuelve la cara de la figura hacia la derecha.
    setIndice(Math.min(ORDEN_DE_ANGULOS.length - 1, Math.max(0, a.indice + Math.round((e.clientX - a.x) / PX_POR_ANGULO))));
  };
  const alSoltarEscenario = () => {
    arrastre.current = null;
  };
  const alTeclearEnEscenario = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!puedeGirar) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      girar(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      girar(1);
    }
  };

  const verDeEspalda = (clave: string) => {
    origenDeLaFicha.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setFichaDe(clave);
  };
  /** Grupo de opciones de la pose: las flechas cambian de opción y mueven el foco (patrón radiogroup de WAI-ARIA). */
  const alTeclearPose = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) || !borrador.equipo.mano) return;
    e.preventDefault();
    const siguiente = POSES[(POSES.indexOf(borrador.pose) + 1) % POSES.length];
    if (siguiente === "colgado" && sinColgar) return;
    editar((b) => ({ ...b, pose: siguiente }));
    document.getElementById(`avatar-pose-${siguiente}`)?.focus();
  };
  /** Grupo «Al lado / En el hombro»: las flechas alternan entre las dos opciones (patrón radiogroup de WAI-ARIA). */
  const alTeclearHombro = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const siguiente = !borrador.companiaEnHombro;
    editar((b) => ({ ...b, companiaEnHombro: siguiente }));
    document.getElementById(`avatar-hombro-${siguiente ? "si" : "no"}`)?.focus();
  };
  const cerrarFicha = () => {
    setFichaDe(null);
    const volver = origenDeLaFicha.current;
    origenDeLaFicha.current = null;
    window.setTimeout(() => {
      if (volver?.isConnected) volver.focus();
    }, 0);
  };

  const descartar = () => {
    setBorrador(guardado);
    setError(null);
    setAviso("");
  };

  async function guardar() {
    if (guardando || !hayCambios) return;
    setGuardando(true);
    setError(null);
    setAviso("");
    // Solo lo que cambió, en una sola petición: «Cómo te ves» (los tres juntos, porque el peinado se valida contra el
    // cuerpo) y las ranuras que cambiaron.
    const cambios: Record<string, unknown> = {};
    if (cambioElAspecto(guardado, borrador)) Object.assign(cambios, {
        cuerpo: borrador.cuerpo,
        piel: borrador.piel,
        peinado: borrador.peinado,
        colorPelo: borrador.colorPelo,
        bigote: borrador.bigote,
        barba: borrador.barba,
      });
    // El color de túnica va aparte y solo si cambió: así no se manda un color guardado de un rol que hoy no se tiene.
    if (guardado.colorTunica !== borrador.colorTunica) cambios.colorTunica = borrador.colorTunica;
    if (guardado.colorCapa !== borrador.colorCapa) cambios.colorCapa = borrador.colorCapa;
    if (guardado.companiaEnHombro !== borrador.companiaEnHombro) cambios.companiaEnHombro = borrador.companiaEnHombro;
    const equipar = RANURAS.filter((r) => cambioLaRanura(guardado, borrador, r)).map((ranura) => ({
      ranura,
      objeto: borrador.equipo[ranura],
      ...(ranura === "mano" && borrador.equipo.mano ? { pose: borrador.pose } : {}),
    }));
    if (equipar.length > 0) cambios.equipar = equipar;

    let respuesta: Response;
    try {
      respuesta = await fetch(`${BASE_PATH}/api/avatar`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cambios) });
    } catch {
      setError({ tipo: "red", texto: T.noSeGuardo });
      setGuardando(false);
      return;
    }
    if (!respuesta.ok) {
      const json = (await respuesta.json().catch(() => null)) as { error?: string; ranura?: string } | null;
      if (respuesta.status >= 500 || !json?.error) {
        setError({ tipo: "red", texto: T.noSeGuardo });
      } else {
        // El servidor rechazó algo; si fue un objeto, dice de qué ranura (casi siempre: ya no está en el inventario).
        const ranura = RANURAS.find((r) => r === json.ranura);
        const sinInventario = ranura && json.error === TEXTOS.avatar.errores.noLoTienes;
        setError({ tipo: "servidor", ranura, texto: sinInventario ? T.noEstaEnTuInventario(T.ranuras[ranura]) : json.error });
      }
      setGuardando(false);
      return;
    }
    setGuardado(borrador);
    setGuardando(false);
    setAviso(T.guardado);
    setFestejando(true);
    if (finDelFestejo.current) window.clearTimeout(finDelFestejo.current);
    finDelFestejo.current = window.setTimeout(() => setFestejando(false), DURACION_DEL_FESTEJO);
    router.refresh();
  }

  const bloqueado = error?.tipo === "servidor"; // «Guardar» espera a que cambie algo, para no repetir el mismo rechazo
  const huboError = error !== null;

  // ── Figura ────────────────────────────────────────────────────────────────
  const grados = ORDEN_DE_ANGULOS[indice];
  const tarjetaDeLaFigura = (
    <section aria-label={T.figura(datos.nombreDelRango, etapa)} className="rounded-lg border border-system-200 bg-white p-5 shadow-sm max-md:p-4 lg:sticky lg:top-4">
      <p className="font-mono text-11 font-bold uppercase tracking-wide text-brand-700">{T.eyebrow(datos.rango, etapa, datos.totalDeEtapas)}</p>
      <h2 className="mt-0.5 text-20 font-extrabold leading-tight text-system-900 max-md:text-xl">{datos.nombreDelRango}</h2>

      <div
        tabIndex={0}
        role="group"
        aria-label={`${T.figura(datos.nombreDelRango, etapa)}. ${T.anguloActual(grados)}.`}
        aria-describedby="avatar-giro"
        onPointerDown={alPulsarEscenario}
        onPointerMove={alMoverEscenario}
        onPointerUp={alSoltarEscenario}
        onPointerCancel={alSoltarEscenario}
        onKeyDown={alTeclearEnEscenario}
        className={`relative mt-3 aspect-[17/18] w-full touch-pan-y select-none overflow-hidden rounded-xl bg-system-100 ${puedeGirar ? "cursor-grab active:cursor-grabbing" : ""} ${ENFOQUE}`}
      >
        {!lista && <SiluetaDeLaFigura className="absolute inset-0 rounded-none" />}
        {/* El saltito va en un envoltorio: la figura no se vuelve a montar ni a cargar. */}
        <span className={`block h-full w-full ${festejando ? "avatar-salto" : ""}`}>
          <FiguraDelAvatar
            apariencia={aparienciaDeLaFigura}
            etapa={etapa}
            capas={capas}
            huella={huella}
            angulo={ORDEN_DE_ANGULOS[indice]}
            companiaContenta={festejando}
            alListaLaFigura={alListaLaFigura}
            textoAlRedibujar={T.redibujando}
            amplia
            className="h-full w-full"
          />
        </span>
        <span aria-hidden="true" className="absolute right-3 top-3 rounded-pill bg-white/85 px-2.5 py-0.5 font-mono text-11 font-semibold text-system-700">
          {T.angulo(grados)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => girar(-1)}
          disabled={!puedeGirar || indice === 0}
          aria-label={T.girarIzquierda}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-system-300 bg-white text-system-900 transition-[scale] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${ENFOQUE}`}
        >
          <Icono trazo={TRAZOS.izquierda} />
        </button>
        <div role="group" aria-label={T.anguloActual(grados)} className="flex items-center">
          {ORDEN_DE_ANGULOS.map((angulo, i) => (
            <button
              key={angulo}
              type="button"
              onClick={() => setIndice(i)}
              disabled={!puedeGirar}
              aria-label={T.angulo(angulo)}
              aria-current={i === indice ? "true" : undefined}
              className={`flex h-7 w-6 items-center justify-center disabled:cursor-not-allowed ${ENFOQUE}`}
            >
              <span className={`block rounded-full transition-[background-color,width,height] ${i === indice ? "h-3 w-3 bg-brand-600" : "h-2 w-2 bg-system-300"}`} />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => girar(1)}
          disabled={!puedeGirar || indice === ORDEN_DE_ANGULOS.length - 1}
          aria-label={T.girarDerecha}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-system-300 bg-white text-system-900 transition-[scale] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${ENFOQUE}`}
        >
          <Icono trazo={TRAZOS.derecha} />
        </button>
      </div>
      <p id="avatar-giro" className="mt-3 text-center text-12 text-system-600">
        <span className="max-md:hidden">{T.giroEscritorio}</span>
        <span className="md:hidden">{T.giroMovil}</span>
      </p>

      <div className="mt-4 space-y-1 border-t border-system-200 pt-4 text-13 text-system-600 max-md:hidden">
        <p>{T.soloTu}</p>
      </div>
    </section>
  );

  // ── Inventario ────────────────────────────────────────────────────────────
  const ranuraDelInventario = (ranura: Ranura) => {
    const { total, tiene, faltan, porDescubrir } = objetosDeLaRanura(ranura, poseidos, datos);
    const puesto = borrador.equipo[ranura];
    const nombreDeRanura = T.ranuras[ranura];
    const marcadoConError = error?.ranura === ranura;
    const unoALaVez = ranura === "cuello" && tiene.length > 1;
    const titulo = `ranura-${ranura}`;
    return (
      <section aria-labelledby={titulo} className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id={titulo} className="flex items-baseline gap-1.5 text-14 font-extrabold text-system-900">
            {nombreDeRanura}
            <span className={ETIQUETA_MONO}>{T.deTotal(tiene.length, total)}</span>
          </h3>
          {unoALaVez && (
            <p className="text-12 text-system-600">
              <span className="max-md:hidden">{T.unoALaVez(tiene.map((o) => o.nombre))}</span>
              <span className="md:hidden">{T.unoALaVezCorto}</span>
            </p>
          )}
          {ranura === "mano" && (
            <div className="flex items-center gap-2 text-12 text-system-600">
              <span id="avatar-pose" className="max-md:sr-only">
                {T.comoLoLleva}
              </span>
              <div role="radiogroup" aria-labelledby="avatar-pose" onKeyDown={alTeclearPose} className="flex gap-1.5">
                {POSES.map((pose) => (
                  <button
                    key={pose}
                    id={`avatar-pose-${pose}`}
                    type="button"
                    role="radio"
                    aria-checked={borrador.pose === pose}
                    tabIndex={borrador.pose === pose ? 0 : -1}
                    disabled={!puesto || (pose === "colgado" && sinColgar)}
                    onClick={() => editar((b) => ({ ...b, pose }))}
                    className={`min-h-9 rounded-pill border px-3.5 text-13 font-bold disabled:cursor-not-allowed disabled:opacity-45 ${ENFOQUE} ${
                      borrador.pose === pose ? "border-brand-600 bg-brand-50 text-system-900" : "border-system-300 bg-white text-system-700 hover:border-brand-600"
                    }`}
                  >
                    {T.poses[pose]}
                  </button>
                ))}
              </div>
            </div>
          )}
          {ranura === "compania" && puesto && AVES_DEL_HOMBRO.includes(puesto) && (
            <div className="flex items-center gap-2 text-12 text-system-600">
              <span id="avatar-hombro" className="max-md:sr-only">
                {T.dondeVa}
              </span>
              <div role="radiogroup" aria-labelledby="avatar-hombro" onKeyDown={alTeclearHombro} className="flex gap-1.5">
                {([false, true] as const).map((enHombro) => (
                  <button
                    key={String(enHombro)}
                    id={`avatar-hombro-${enHombro ? "si" : "no"}`}
                    type="button"
                    role="radio"
                    aria-checked={borrador.companiaEnHombro === enHombro}
                    tabIndex={borrador.companiaEnHombro === enHombro ? 0 : -1}
                    onClick={() => editar((b) => ({ ...b, companiaEnHombro: enHombro }))}
                    className={`min-h-9 rounded-pill border px-3.5 text-13 font-bold ${ENFOQUE} ${
                      borrador.companiaEnHombro === enHombro ? "border-brand-600 bg-brand-50 text-system-900" : "border-system-300 bg-white text-system-700 hover:border-brand-600"
                    }`}
                  >
                    {enHombro ? T.enElHombro : T.alLado}
                  </button>
                ))}
              </div>
            </div>
          )}
          {ranura === "mano" && puesto && sinColgar && borrador.equipo.cuello && (
            <p className="text-12 text-system-600">{T.sinColgar[borrador.equipo.cuello]}</p>
          )}
        </div>

        <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1.5 md:mx-0 md:grid md:grid-cols-[repeat(auto-fill,minmax(88px,1fr))] md:overflow-visible md:px-0 md:pb-0">
          <li className="w-[88px] shrink-0 md:w-auto">
            <Casilla marcada={puesto === null} etiqueta={T.nadaEn(nombreDeRanura)} alPulsar={() => poner(ranura, null)} conError={marcadoConError}>
              <Icono trazo={TRAZOS.prohibido} className="h-7 w-7 text-system-500" grosor={1.7} />
              <span>{T.nada}</span>
            </Casilla>
          </li>
          {tiene.map((o) => (
            <li key={o.clave} className="w-[88px] shrink-0 md:w-auto">
              <div className="relative flex h-full flex-col">
                <Casilla marcada={puesto === o.clave} etiqueta={o.nombre} alPulsar={() => poner(ranura, o.clave)} conError={marcadoConError && puesto === o.clave} conPie={ranura === "espalda"}>
                  {o.origen === "sorpresa" && (
                    <span className="absolute left-1 top-1 rounded bg-warning-100 px-1 font-mono text-11 font-bold uppercase tracking-wide text-warning-700">{T.sorpresa}</span>
                  )}
                  {o.origen === "rol" && o.rol && (
                    <span className="absolute left-1 top-1 rounded bg-brand-100 px-1 font-mono text-[8.5px] font-bold uppercase tracking-wide text-brand-700">{T.roles[o.rol]}</span>
                  )}
                  <IconoDelObjeto clave={o.clave} huella={huella} />
                  <span className="line-clamp-2 md:line-clamp-3">{o.nombre}</span>
                </Casilla>
                {ranura === "espalda" && (
                  <button type="button" onClick={() => verDeEspalda(o.clave)} aria-label={T.verDeEspaldaDe(o.nombre)} className={`absolute inset-x-1 bottom-1 min-h-9 rounded-lg border-t border-system-200 px-0.5 text-11 font-semibold leading-tight text-brand-700 hover:bg-brand-50 hover:underline md:text-12 ${ENFOQUE}`}>
                    {T.verDeEspalda}
                  </button>
                )}
              </div>
            </li>
          ))}
          {faltan.map((o) => (
            <li key={o.clave} className="w-[88px] shrink-0 md:w-auto">
              <Casilla bloqueada etiqueta={o.origen === "rol" && o.rol ? T.bloqueadoPorRol(o.nombre, o.rol) : T.bloqueadoPorRango(o.nombre, o.rango ?? 0)}>
                <Icono trazo={TRAZOS.candado} className="h-4 w-4 text-system-500" />
                <span className="line-clamp-3">{o.nombre}</span>
                <span className={ETIQUETA_MONO}>{o.origen === "rol" && o.rol ? T.rolDe[o.rol] : T.rango(o.rango ?? 0)}</span>
              </Casilla>
            </li>
          ))}
          {porDescubrir > 0 && (
            <li className="w-[88px] shrink-0 md:w-auto">
              <Casilla bloqueada etiqueta={T.bloqueadoPorSorpresa(porDescubrir)}>
                <Icono trazo={TRAZOS.candado} className="h-4 w-4 text-system-500" />
                <span>{T.porDescubrir(porDescubrir)}</span>
                <span className={ETIQUETA_MONO}>{T.sorpresa}</span>
              </Casilla>
            </li>
          )}
        </ul>

      </section>
    );
  };

  const primerObjeto = OBJETOS_DE_RANGO.filter((o) => o.origen === "rango" && o.rango).sort((a, b) => (a.rango ?? 99) - (b.rango ?? 99))[0];
  const objetos = sinObjetos ? (
    <div className="space-y-4">
      <div className="rounded-xl bg-brand-50 px-4 py-3">
        <p className="text-14 font-extrabold text-system-900">{T.sinObjetosTitulo}</p>
        {primerObjeto && <p className="mt-0.5 text-13 text-system-700">{T.sinObjetos(primerObjeto.nombre, primerObjeto.rango ?? 2)}</p>}
      </div>
      <ul className="flex flex-wrap gap-2">
        {RANURAS.map((r) => (
          <li key={r} className="rounded-pill border border-dashed border-system-300 px-3 py-1 font-mono text-11 font-semibold uppercase tracking-wide text-system-600">
            {T.ranuras[r]} {T.deTotal(0, objetosDeLaRanura(r, poseidos, datos).total)}
          </li>
        ))}
      </ul>
      <div className="flex justify-end">
        <button type="button" onClick={() => setPestana("aspecto")} className={`${buttonClasses("secondary", "md", "min-h-11 border-brand-300 text-brand-700")}`}>
          {T.elegirComoTeVes}
        </button>
      </div>
    </div>
  ) : (
    <div className="space-y-6">
      {datos.sinRol.length > 0 && (
        <div role="status" className="rounded-xl bg-brand-50 px-4 py-3">
          <p className="text-[14px] font-extrabold text-system-900">{T.sinRolTitulo(datos.sinRol)}</p>
          <p className="mt-0.5 text-[13.5px] text-system-600">{T.sinRolTexto}</p>
        </div>
      )}
      {datos.escapados.map((nombre) => (
        <div key={nombre} role="status" className="rounded-xl bg-brand-50 px-4 py-3">
          <p className="text-[14px] font-extrabold text-system-900">{T.escapadoTitulo(nombre)}</p>
          <p className="mt-0.5 text-[13.5px] text-system-600">{T.escapadoTexto}</p>
        </div>
      ))}
      {RANURAS.map((r) => (
        <div key={r}>{ranuraDelInventario(r)}</div>
      ))}
    </div>
  );

  /** Sección de bigote o de barba: «ninguno» y un icono por tipo (cara con piel, rostro y vello, en el color elegido). */
  const vello = <Tipo extends string>(
    clase: "bigote" | "barba",
    titulo: string,
    nombres: Record<string, string>,
    tipos: readonly Tipo[],
    ninguno: string,
    actual: Tipo | null,
    elegir: (tipo: Tipo | null) => void,
  ) => (
    <section aria-labelledby={`aspecto-${clase}`} className="space-y-2.5">
      <h3 id={`aspecto-${clase}`} className="text-14 font-extrabold text-system-900">
        {titulo}
      </h3>
      <ul className="grid max-w-sm grid-cols-4 gap-2">
        {([null, ...tipos] as (Tipo | null)[]).map((tipo) => {
          const nombre = nombres[tipo ?? ninguno] ?? tipo ?? ninguno;
          return (
            <li key={tipo ?? ninguno}>
              <Casilla marcada={actual === tipo} etiqueta={nombre} alPulsar={() => elegir(tipo)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- icono privado del servidor, ya optimizado (WebP 160x160) */}
                <img
                  src={`${BASE_PATH}/api/avatar/iconos/vello-${clase}-${tipo ?? ninguno}-${borrador.cuerpo}-t${borrador.piel}?v=${encodeURIComponent(huella)}&c=${borrador.colorPelo}`}
                  alt=""
                  width={44}
                  height={44}
                  draggable={false}
                  className="h-11 w-11 select-none object-contain"
                />
                <span>{nombre}</span>
              </Casilla>
            </li>
          );
        })}
      </ul>
    </section>
  );

  /**
   * Colores del atuendo en una sola sección compacta: dos pestañas (túnica / capa y pedestal) y la paleta en filas, una por
   * rol, con muestras redondas. Así «Cómo te ves» no crece con dos cuadrículas largas.
   */
  const coloresDelAtuendo = () => {
    const parte = parteDeColor;
    const elegido = parte === "tunica" ? borrador.colorTunica : borrador.colorCapa;
    const efectivo = parte === "tunica" ? efectivoDeLaTunica : efectivoDeLaCapa;
    const poner = (color: ColorDeTunica | null) => editar((b) => (parte === "tunica" ? { ...b, colorTunica: color } : { ...b, colorCapa: color }));
    const base = parte === "tunica" ? T.tunicaBase : T.capaBase;
    const muestraBase = parte === "tunica" ? "linear-gradient(135deg, #4f8cc6 50%, #1f4a8c 50%)" : "linear-gradient(135deg, #22a58c 50%, #2ab09a 50%)";
    const muestra = (marcada: boolean) =>
      `grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-[box-shadow] motion-reduce:transition-none ${ENFOQUE} ${
        marcada ? "border-white shadow-[0_0_0_2px_var(--color-brand-600)]" : "border-system-300 hover:shadow-[0_0_0_2px_var(--color-system-300)]"
      }`;
    const filas: { clave: string; titulo: string; colores: (ColorDeTunica | null)[]; tieneElRol: boolean; rol?: "creador" | "revisor" | "supervisor" }[] = [
      { clave: "base", titulo: base, colores: [null], tieneElRol: true },
      ...(["creador", "revisor", "supervisor"] as const).map((rol) => ({
        clave: rol,
        titulo: T.gruposDeTunica[rol],
        colores: coloresDeTunicaDelRol(rol),
        tieneElRol: roles.has(rol),
        rol,
      })),
    ];
    return (
      <section aria-labelledby="aspecto-colores" className="space-y-3">
        <h3 id="aspecto-colores" className="text-[15px] font-extrabold text-system-900">
          {T.coloresDelAtuendo}
        </h3>
        <div role="tablist" aria-label={T.coloresDelAtuendo} onKeyDown={alTeclearColores} className="inline-flex rounded-pill bg-system-100 p-1">
          {(["tunica", "capa"] as const).map((p) => (
            <button
              key={p}
              id={`avatar-colores-${p}`}
              type="button"
              role="tab"
              aria-selected={parteDeColor === p}
              aria-controls="avatar-colores-panel"
              tabIndex={parteDeColor === p ? 0 : -1}
              onClick={() => setParteDeColor(p)}
              className={`min-h-10 rounded-pill px-4 text-13 font-bold transition-[background-color,box-shadow] motion-reduce:transition-none ${ENFOQUE} ${
                parteDeColor === p ? "bg-white text-system-900 shadow-sm" : "text-system-600 hover:text-system-900"
              }`}
            >
              {p === "tunica" ? T.pestanaTunica : T.pestanaCapa}
            </button>
          ))}
        </div>
        <div id="avatar-colores-panel" role="tabpanel" aria-labelledby={`avatar-colores-${parteDeColor}`} className="space-y-2.5">
          {elegido && !roles.has(rolDelColorDeTunica(elegido)) && (
            <p role="status" className="max-w-sm rounded-lg bg-system-100 px-3 py-2 text-[12.5px] text-system-700">
              {(parte === "tunica" ? T.tunicaAviso : T.capaAviso)(T.coloresDeTunica[elegido], T.tunicaDelRol[rolDelColorDeTunica(elegido)])}
            </p>
          )}
          <ul className="max-w-sm divide-y divide-system-100 rounded-xl border border-system-200">
            {filas.map((fila) => (
              <li key={fila.clave} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0 text-13 font-semibold text-system-800">
                  {fila.titulo}
                  {!fila.tieneElRol && fila.rol && <span className="block text-11 font-medium text-system-500">{T.tunicaSinRol(T.tunicaDelRol[fila.rol])}</span>}
                </span>
                <span className="flex gap-2">
                  {fila.colores.map((color) => {
                    const nombre = color ? T.coloresDeTunica[color] : base;
                    const fondo = color ? { backgroundColor: COLORES_DE_TUNICA[color].hex } : { background: muestraBase };
                    if (!fila.tieneElRol) {
                      return (
                        <span key={nombre} role="img" aria-label={`${nombre}. ${T.tunicaSinRol(T.tunicaDelRol[fila.rol ?? "creador"])}`} className="grid h-10 w-10 place-items-center rounded-full border border-dashed border-system-300 opacity-60" style={fondo}>
                          <Icono trazo={TRAZOS.candado} className="h-4 w-4 text-white drop-shadow" />
                        </span>
                      );
                    }
                    return (
                      <button key={nombre} type="button" aria-pressed={efectivo === color} aria-label={nombre} title={nombre} onClick={() => poner(color)} className={muestra(efectivo === color)} style={fondo}>
                        {efectivo === color && <Icono trazo={TRAZOS.palomita} className="h-4 w-4 text-white drop-shadow" grosor={2.4} />}
                      </button>
                    );
                  })}
                </span>
              </li>
            ))}
          </ul>
          <p className="max-w-sm text-[12.5px] text-system-600">
            <span className="font-semibold text-system-800">{T.colorElegido(efectivo ? T.coloresDeTunica[efectivo] : base)}</span>{" "}
            {parte === "tunica" ? T.tunicaNota : T.capaNota(etapa >= 5)}
          </p>
        </div>
      </section>
    );
  };
  /** Pestañas de colores: las flechas cambian de pestaña y mueven el foco. */
  const alTeclearColores = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const siguiente = parteDeColor === "tunica" ? "capa" : "tunica";
    setParteDeColor(siguiente);
    document.getElementById(`avatar-colores-${siguiente}`)?.focus();
  };

  const aspecto = (
    <div className="space-y-6">
      <section aria-labelledby="aspecto-cuerpo" className="space-y-2.5">
        <h3 id="aspecto-cuerpo" className="text-14 font-extrabold text-system-900">
          {T.cuerpo}
        </h3>
        <ul className="grid max-w-sm grid-cols-2 gap-2">
          {CUERPOS.map((c) => (
            <li key={c}>
              <Casilla marcada={borrador.cuerpo === c} etiqueta={T.cuerpos[c]} alPulsar={() => cambiarCuerpo(c)}>
                <span className="text-13">{T.cuerpos[c]}</span>
              </Casilla>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="aspecto-piel" className="space-y-2.5">
        <h3 id="aspecto-piel" className="text-14 font-extrabold text-system-900">
          {T.piel}
        </h3>
        <ul className="grid max-w-sm grid-cols-3 gap-2">
          {TONOS_DE_PIEL.map((tono) => (
            <li key={tono}>
              <Casilla marcada={borrador.piel === tono} etiqueta={T.tono(tono)} alPulsar={() => editar((b) => ({ ...b, piel: tono }))}>
                <span aria-hidden="true" className="block h-8 w-8 rounded-full border border-system-300" style={{ backgroundColor: COLOR_DE_PIEL[tono] }} />
                <span>{T.tono(tono)}</span>
              </Casilla>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="aspecto-peinado" className="space-y-2.5">
        <h3 id="aspecto-peinado" className="text-14 font-extrabold text-system-900">
          {T.peinado}
        </h3>
        <ul className="grid max-w-sm grid-cols-3 gap-2 sm:max-w-[520px] sm:grid-cols-5">
          {PEINADOS[borrador.cuerpo].map((p) => (
            <li key={p}>
              <Casilla marcada={borrador.peinado === p} etiqueta={T.peinados[p] ?? p} alPulsar={() => editar((b) => ({ ...b, peinado: p }))}>
                {/* La cabeza con ese peinado y la piel elegida (se recorta de las mismas capas de la figura). */}
                {/* eslint-disable-next-line @next/next/no-img-element -- icono privado del servidor, ya optimizado (WebP 160x160) */}
                <img
                  src={`${BASE_PATH}/api/avatar/iconos/peinado-${borrador.cuerpo}-${p}-t${borrador.piel}?v=${encodeURIComponent(huella)}&c=${borrador.colorPelo}`}
                  alt=""
                  width={48}
                  height={48}
                  draggable={false}
                  className="h-12 w-12 select-none object-contain"
                />
                <span className="text-13">{T.peinados[p] ?? p}</span>
              </Casilla>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="aspecto-color-pelo" className="space-y-2.5">
        <h3 id="aspecto-color-pelo" className="text-14 font-extrabold text-system-900">
          {T.colorDePelo}
        </h3>
        <ul className="grid max-w-sm grid-cols-3 gap-2">
          {COLORES_DE_PELO.map((color) => (
            <li key={color}>
              <Casilla marcada={borrador.colorPelo === color} etiqueta={T.coloresDePelo[color]} alPulsar={() => editar((b) => ({ ...b, colorPelo: color }))}>
                <span aria-hidden="true" className="block h-8 w-8 rounded-full border border-system-300" style={{ backgroundColor: MUESTRA_DE_PELO[color] }} />
                <span>{T.coloresDePelo[color]}</span>
              </Casilla>
            </li>
          ))}
        </ul>
        <p className="max-w-sm text-12 text-system-600">{T.colorDePeloNota}</p>
      </section>
      {vello("bigote", T.bigote, T.bigotes, BIGOTES, "ninguno", borrador.bigote, (tipo) => editar((b) => ({ ...b, bigote: tipo })))}
      {vello("barba", T.barba, T.barbas, BARBAS, "ninguna", borrador.barba, (tipo) => editar((b) => ({ ...b, barba: tipo })))}
      {coloresDelAtuendo()}
    </div>
  );

  const alTeclearPestanas = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const siguiente = pestana === "objetos" ? "aspecto" : "objetos";
    setPestana(siguiente);
    document.getElementById(`avatar-pestana-${siguiente}`)?.focus();
  };

  // ── Barra de guardado: en escritorio, el pie del panel; en teléfono, una barra fija abajo solo si hay algo que decir ──
  const barra = (
    <div
      className={`border-t border-system-200 bg-white px-5 py-3.5 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:px-4 max-md:pb-[max(0.875rem,env(safe-area-inset-bottom))] max-md:shadow-[0_-4px_16px_rgba(0,0,0,0.08)] ${
        hayCambios || huboError ? "" : "max-md:hidden"
      }`}
    >
      {huboError && (
        <div role="alert" className="mb-3 rounded-xl border border-system-200 bg-white p-3.5 max-md:mb-2.5 max-md:border-0 max-md:p-0">
          <p className="flex items-start gap-2 text-13 font-bold text-error-700">
            <Icono trazo={TRAZOS.alerta} className="mt-0.5 h-[18px] w-[18px] shrink-0" />
            <span>{error?.texto}</span>
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <p className={`text-13 max-md:flex-1 ${hayCambios ? "font-semibold text-warning-700" : "text-system-600"}`}>{hayCambios ? T.sinGuardar : T.asiSeVe}</p>
        <div className="flex items-center gap-2 max-md:flex-1 max-md:justify-end">
          {hayCambios && (
            <button type="button" onClick={descartar} disabled={guardando} className={buttonClasses("secondary", "md", "min-h-11")}>
              {T.descartar}
            </button>
          )}
          <button
            type="button"
            onClick={guardar}
            disabled={!hayCambios || guardando || bloqueado}
            className={buttonClasses("primary", "md", "min-h-11 min-w-28 disabled:border-system-200 disabled:bg-system-200 disabled:text-system-600 disabled:opacity-100")}
          >
            {guardando ? T.guardando : error?.tipo === "red" ? T.reintentar : T.guardar}
          </button>
        </div>
      </div>
    </div>
  );

  const objetoDeLaFicha = fichaDe ? datos.objetosVisibles.find((o) => o.clave === fichaDe) : undefined;

  return (
    <div className={`grid items-start gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] ${hayCambios || huboError ? "max-md:pb-24" : ""}`}>
      {tarjetaDeLaFigura}
      {objetoDeLaFicha && (
        <FichaDeEspalda
          objeto={objetoDeLaFicha}
          apariencia={aApariencia(borrador, roles)}
          puesto={borrador.equipo.espalda === objetoDeLaFicha.clave}
          etapa={etapa}
          capas={capas}
          huella={huella}
          alCambiar={(clave) => poner("espalda", clave)}
          alCerrar={cerrarFicha}
        />
      )}

      <section className="min-w-0 overflow-hidden rounded-lg border border-system-200 bg-white shadow-sm">
        <div className="space-y-5 p-5 max-md:p-4">
          <div role="tablist" aria-label={T.pestanas.etiqueta} onKeyDown={alTeclearPestanas} className="inline-flex rounded-pill bg-system-100 p-1 max-md:flex">
            {(["aspecto", "objetos"] as const).map((clave) => (
              <button
                key={clave}
                id={`avatar-pestana-${clave}`}
                type="button"
                role="tab"
                aria-selected={pestana === clave}
                aria-controls={`avatar-panel-${clave}`}
                tabIndex={pestana === clave ? 0 : -1}
                onClick={() => setPestana(clave)}
                className={`min-h-11 rounded-pill px-6 text-14 font-bold transition-[background-color,box-shadow] max-md:flex-1 ${ENFOQUE} ${
                  pestana === clave ? "bg-white text-system-900 shadow-sm" : "text-system-600 hover:text-system-900"
                }`}
              >
                {clave === "objetos" ? T.pestanas.objetos : T.pestanas.comoTeVes}
              </button>
            ))}
          </div>
          <p className="text-13 text-system-600">{pestana === "objetos" ? T.introObjetos : T.introComoTeVes}</p>
          <div id={`avatar-panel-${pestana}`} role="tabpanel" aria-labelledby={`avatar-pestana-${pestana}`}>
            {pestana === "objetos" ? objetos : aspecto}
          </div>
        </div>
        {barra}
      </section>

      <p role="status" aria-live="polite" className="sr-only">
        {aviso}
      </p>
    </div>
  );
}
