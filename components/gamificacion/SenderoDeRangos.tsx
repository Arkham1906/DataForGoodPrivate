"use client";

// Sendero de rangos de la Trayectoria (2026-11-12; prototipo A «Ventana del sendero», SRS v1.3: RF-GAM-22, 78 a 83).
// 2026-11-22 (pedido del responsable): el camino va de arriba abajo, del rango 1 al 20, y los 20 rangos están en un
// área con desplazamiento que abre centrada en el rango actual; «Ir a tu rango» vuelve a él. Así se recorre todo el
// camino completado sin tapas plegables (antes: ventana de 5 rangos, de abajo arriba, con el resto plegado).
//
// Cada fila es un solo botón (círculo + textos) que abre la ficha del rango (FichaDeRango, el estado vive en
// TrayectoriaDeRangos). Solo pinta lo que el servidor envió (RNF-GAM-14): un rango avistado u oculto no trae nombre.
// Las animaciones están en app/globals.css («Sendero de rangos») y respetan el movimiento reducido.
// 2026-12-17 (pedido del Dr., lienzo «Rangos: sendero a lo ancho»): el sendero ocupa todo el ancho, ya no hay tarjeta
// «Tu rango» a un lado. Lo que pide completar tu rango (`panel`) va debajo de tu avatar y la fila crece con él; tu rango
// muestra su nombre. En teléfono el camino se pega a la izquierda (círculos más chicos) para dejarle sitio al panel.

import { TEXTOS } from "@/lib/gamificacion/textos";
import Ayuda from "./Ayuda";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useEsEscritorio } from "./reto/useEsEscritorio";
import type { EslabonDeLaTrayectoria, HitoDelRecorrido } from "@/lib/gamificacion/mi-progreso-tipos";
import type { EstadoDeRango } from "@/lib/gamificacion/rangos";
import AvatarDeGamificacion from "./AvatarDeGamificacion";
import { recompensasDelAvatar } from "@/lib/gamificacion/avatar-recompensas";
import type { AvatarDeProgreso } from "@/lib/gamificacion/progreso-tipos";

const nf = new Intl.NumberFormat("es-MX");

/** Alto del área con desplazamiento: deja ver tu rango con su panel y las paradas que siguen. */
const ALTO_VISIBLE = 820;
/** Las filas lejanas aparecen todas a la vez: el retraso de entrada se corta en este número de filas. */
const RETRASO_MAXIMO = 6;
/** Alto de cada fila del camino y geometría del trazo, en px. */
const ALTO_DE_FILA = 104;
/** Aire arriba y abajo del camino, para que el halo del rango actual no toque el borde. */
const MARGEN = 14;
/** Aire entre el panel de tu rango y la parada que sigue. */
const AIRE_DEL_PANEL = 20;
/** Alto supuesto del panel hasta medirlo (evita que tape las filas de abajo en el primer pintado). */
const PANEL_SUPUESTO = 250;

type Geometria = { centro: number; onda: number; tamano: Record<EstadoDeRango, number> };

const GEOMETRIA: Record<"amplia" | "compacta", Geometria> = {
  amplia: { centro: 72, onda: 24, tamano: { actual: 88, siguiente: 58, avistado: 50, alcanzado: 46, oculto: 40 } },
  // Teléfono: el camino pegado a la izquierda.
  compacta: { centro: 38, onda: 8, tamano: { actual: 64, siguiente: 50, avistado: 44, alcanzado: 40, oculto: 36 } },
};

/** Donde empiezan los textos: a la derecha del círculo más grande en su punto más alejado. */
function columnaDeTexto(g: Geometria): number {
  return g.centro + g.onda + g.tamano.actual / 2 + 16;
}

/** Donde empieza el panel de tu rango: en escritorio con los textos; en teléfono justo a la derecha del camino. */
function columnaDelPanel(g: Geometria, compacta: boolean): number {
  return compacta ? g.centro + g.onda + 18 : columnaDeTexto(g);
}

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

/** El camino serpentea según el número del rango, así cada rango cae siempre en el mismo sitio. */
function xDe(numero: number, g: Geometria): number {
  return g.centro + Math.round(g.onda * Math.sin(numero * 0.9));
}

type Punto = { x: number; y: number };

/** Curva suave que une los puntos en orden, con tangentes verticales en cada uno. */
function curvaPor(puntos: Punto[]): string {
  if (puntos.length === 0) return "";
  let d = `M${puntos[0].x} ${puntos[0].y}`;
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1];
    const b = puntos[i];
    const medio = (a.y + b.y) / 2;
    d += ` C${a.x} ${medio} ${b.x} ${medio} ${b.x} ${b.y}`;
  }
  return d;
}

const CIRCULO: Record<EstadoDeRango, string> = {
  alcanzado: "bg-brand-600 text-white",
  // Tu rango lleva tu retrato llenando el círculo, con el borde de la marca (2026-12-03; antes, fondo marino con un recuadro).
  actual: "border-[3px] border-brand-600 bg-brand-100 ring-4 ring-white shadow-[0_10px_24px_rgba(1,23,69,.35)]",
  siguiente: "border-[3px] border-brand-600 bg-white text-brand-700 shadow-[0_6px_16px_rgba(46,90,172,.25)]",
  avistado: "border-2 border-dashed border-system-400 bg-white text-system-700",
  oculto: "border-2 border-system-300 bg-white text-system-500",
};

const ANTETITULO: Record<EstadoDeRango, string> = {
  alcanzado: "text-success-800",
  actual: "text-brand-950",
  siguiente: "text-brand-600",
  avistado: "text-system-600",
  oculto: "text-system-600",
};

/** `notaEnMovil`: la nota se ve también en teléfono (por defecto no cabe y se oculta). */
type Textos = { antes: string; titulo: string; nota: string | null; notaEnMovil?: boolean };

function fechaDe(hito: HitoDelRecorrido | undefined): string {
  if (!hito?.fecha) return "";
  return hito.fecha === "hoy" ? "hoy" : `el ${hito.fecha}`;
}

/** «Incluye nueva etapa del avatar y un objeto»: qué trae la ficha de ese rango en el avatar, o null si nada. */
function incluyeDe(numero: number, total: number): string | null {
  const partes = recompensasDelAvatar(numero, total, false).map((r) => (r.clave === "etapa" ? TEXTOS.camino.incluyeEtapa : TEXTOS.camino.incluyeObjeto));
  return partes.length > 0 ? TEXTOS.camino.incluye(partes) : null;
}

function textosDe(e: EslabonDeLaTrayectoria, hito: HitoDelRecorrido | undefined, pista: string | null, total: number): Textos {
  const nombre = e.nombre ?? "Nombre por descubrir";
  switch (e.estado) {
    case "alcanzado":
      return { antes: `Rango ${e.numero}${hito?.fecha ? ` · ${hito.fecha}` : ""}`, titulo: nombre, nota: null };
    case "actual":
      // 2026-12-17: sin la tarjeta «Tu rango», el nombre de tu rango vuelve al sendero. Lo que pide completarlo va en el
      // panel de debajo; aquí solo el aviso del último rango.
      return {
        antes: TEXTOS.camino.estasAqui(e.numero),
        titulo: nombre,
        nota: e.expQuePide === null ? TEXTOS.camino.notaUltimo : fechaDe(hito) ? `Desde ${fechaDe(hito)}` : null,
      };
    case "siguiente":
      // Qué trae su ficha en el avatar. Sin «Tu siguiente parada» (2026-12-17): el panel de arriba es de tu rango.
      return { antes: `Rango ${e.numero}`, titulo: nombre, nota: incluyeDe(e.numero, total), notaEnMovil: true };
    case "avistado":
      return {
        antes: `Rango ${e.numero} · a la vista`,
        titulo: pista ?? "Nombre por descubrir",
        nota: TEXTOS.camino.notaAvistado(e.numero - 1),
      };
    case "oculto":
      return { antes: `Rango ${e.numero}`, titulo: "Por descubrir", nota: null };
  }
}

function etiquetaDe(e: EslabonDeLaTrayectoria, textos: Textos): string {
  const estado = {
    alcanzado: "alcanzado",
    actual: e.expQuePide === null ? "tu rango actual, el último" : "tu rango actual",
    siguiente: "tu siguiente rango, llegas cuando completes el tuyo",
    avistado: "a la vista, con pista",
    oculto: "por descubrir",
  }[e.estado];
  const nombre = e.nombre ?? "nombre por descubrir";
  return `Rango ${e.numero}, ${nombre}, ${estado}${e.estado === "avistado" ? `: ${textos.titulo}` : ""}. ${e.expQuePide === null ? "Es el último rango" : `Completarlo pide ${nf.format(e.expQuePide)} EXP`}. Abre su ficha.`;
}

export default function SenderoDeRangos({
  actual,
  total,
  eslabones,
  recorrido,
  pista,
  onAbrir,
  avatar = null,
  panel = null,
  className = "",
}: {
  /** Lo que pide completar tu rango; va bajo tu avatar (RequisitosDeTuRango). */
  panel?: ReactNode;
  /** Avatar del rango actual (retrato); sin él, el marcador de siempre. */
  avatar?: AvatarDeProgreso | null;
  className?: string;
  actual: number;
  total: number;
  eslabones: EslabonDeLaTrayectoria[];
  recorrido: HitoDelRecorrido[];
  /** Pista del rango avistado, si hay (RF-GAM-79). */
  pista: string | null;
  onAbrir: (numero: number) => void;
}) {
  // De arriba abajo: del rango 1 al último, como un camino que se recorre hacia adelante.
  const filas = [...eslabones].sort((a, b) => a.numero - b.numero);
  const hitoDe = (numero: number) => recorrido.find((h) => h.numero === numero);

  const compacta = !useEsEscritorio();
  const g = GEOMETRIA[compacta ? "compacta" : "amplia"];

  // La fila de tu rango crece con el panel: se mide y se recalculan las posiciones de las de abajo.
  const cajaDelPanel = useRef<HTMLDivElement>(null);
  const [altoDelPanel, setAltoDelPanel] = useState(panel ? PANEL_SUPUESTO : 0);
  useLayoutEffect(() => {
    const caja = cajaDelPanel.current;
    if (!caja) return;
    const medir = () => setAltoDelPanel(caja.offsetHeight);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(caja);
    return () => observador.disconnect();
  }, [panel]);
  const extraDe = (numero: number) => (panel && numero === actual ? altoDelPanel + AIRE_DEL_PANEL : 0);

  const arribas = new Map<number, number>();
  let y = MARGEN;
  for (const e of filas) {
    arribas.set(e.numero, y);
    y += ALTO_DE_FILA + extraDe(e.numero);
  }
  const alto = y + MARGEN;
  const puntos = new Map(filas.map((e) => [e.numero, { x: xDe(e.numero, g), y: (arribas.get(e.numero) ?? 0) + ALTO_DE_FILA / 2 }]));
  const punto = (n: number): Punto => puntos.get(n) ?? { x: g.centro, y: 0 };
  const anchoDelTrazo = g.centro * 2 + g.onda;
  // Recorrido: del rango 1 al actual, en ese orden para que se dibuje bajando. Lo que falta, punteado.
  const hecho = curvaPor(filas.filter((e) => e.numero <= actual).map((e) => punto(e.numero)));
  const porVenir = curvaPor(filas.filter((e) => e.numero >= actual).map((e) => punto(e.numero)));

  const area = useRef<HTMLDivElement>(null);
  const irATuRango = useCallback(
    (suave: boolean) => {
      const caja = area.current;
      if (!caja) return;
      // Tu rango cerca de arriba: así se ve con su panel debajo.
      const top = Math.max(0, punto(actual).y - ALTO_DE_FILA * 1.4);
      const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      caja.scrollTo({ top, behavior: suave && !reducido ? "smooth" : "auto" });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- punto() depende de los eslabones, del actual y del tamaño de pantalla
    [actual, eslabones, compacta],
  );
  // Abre centrado en el rango actual.
  useEffect(() => irATuRango(false), [irATuRango]);

  return (
    <section aria-labelledby="sendero-titulo" className={`flex min-w-0 flex-col gap-3 rounded-lg border border-system-200 bg-white p-6 shadow-sm max-md:p-4 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="sendero-titulo" className="text-20 font-extrabold text-system-900 max-md:text-16">
          Tu sendero <span className="text-14 font-semibold text-system-600 max-md:text-12">· rangos 1 a {total}</span>
        </h2>
        <button
          type="button"
          onClick={() => irATuRango(true)}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-brand-200 bg-brand-50 px-3 text-13 font-bold text-brand-800 transition-colors duration-150 hover:bg-brand-100 ${FOCO}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
          </svg>
          Ir a tu rango
        </button>
      </div>

      {/* El área se desplaza con la rueda, el dedo o el teclado (tabIndex: se puede enfocar y mover con las flechas). */}
      <div
        ref={area}
        tabIndex={0}
        role="region"
        aria-label={`Sendero de los ${total} rangos, del 1 arriba al ${total} abajo. Desplázate para recorrerlo.`}
        className={`relative overflow-y-auto overscroll-contain rounded-lg [mask-image:linear-gradient(to_bottom,transparent,black_20px,black_calc(100%-20px),transparent)] ${FOCO}`}
        style={{ maxHeight: `min(${ALTO_VISIBLE}px, ${compacta ? 85 : 75}vh)` }}
      >
        <ol aria-label={`Rangos 1 a ${total}`} className="relative" style={{ height: alto }}>
          <svg
            aria-hidden="true"
            width={anchoDelTrazo}
            height={alto}
            viewBox={`0 0 ${anchoDelTrazo} ${alto}`}
            className="sendero-entra pointer-events-none absolute top-0 left-0 overflow-visible"
          >
            {/* Franja clara de todo el camino, debajo del punteado y del tramo recorrido (lienzo del 2026-12-17). */}
            <path d={curvaPor(filas.map((e) => punto(e.numero)))} fill="none" className="stroke-brand-50" strokeWidth={compacta ? 18 : 24} strokeLinecap="round" />
            <path d={porVenir} fill="none" className="stroke-system-300" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 11" />
            {hecho && <path className="sendero-trazo stroke-brand-600" pathLength={1} d={hecho} fill="none" strokeWidth="8" strokeLinecap="round" />}
          </svg>

          {filas.map((e) => {
            const { x } = punto(e.numero);
            const tamano = g.tamano[e.estado];
            const textos = textosDe(e, hitoDe(e.numero), e.estado === "avistado" ? pista : null, total);
            const esActual = e.estado === "actual";
            return (
              <li key={e.numero} className="absolute inset-x-0" style={{ top: arribas.get(e.numero), height: ALTO_DE_FILA + extraDe(e.numero) }}>
                <button
                  type="button"
                  onClick={() => onAbrir(e.numero)}
                  aria-haspopup="dialog"
                  aria-current={esActual ? "step" : undefined}
                  aria-label={etiquetaDe(e, textos)}
                  className={`sendero-entra group relative block w-full rounded-lg text-left ${FOCO} ${e.estado === "oculto" ? "opacity-70" : ""}`}
                  style={{ height: ALTO_DE_FILA, "--i": Math.min(RETRASO_MAXIMO, Math.abs(e.numero - actual)) } as CSSProperties}
                >
                  <span
                    aria-hidden="true"
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: x, top: ALTO_DE_FILA / 2, width: tamano, height: tamano }}
                  >
                    {esActual && <span className="sendero-halo absolute -inset-3 rounded-pill bg-brand-200 opacity-35" />}
                    <span
                      className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-pill text-16 font-extrabold transition-transform duration-150 ease-salida group-hover:scale-[1.06] group-active:scale-[0.97] motion-reduce:transition-none ${CIRCULO[e.estado]}`}
                    >
                      {esActual ? (
                        <AvatarDeGamificacion etapa={avatar?.etapa ?? actual} retrato={avatar?.retrato} tamano="llenar" forma="circulo" />
                      ) : e.estado === "alcanzado" ? (
                        // El número sigue a la derecha («Rango 3 · 21 oct») y en el nombre accesible del botón.
                        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                          <path d="m5 12.5 4.5 4.5L19 7.5" />
                        </svg>
                      ) : e.estado === "avistado" ? (
                        "?"
                      ) : (
                        e.numero
                      )}
                    </span>
                  </span>
                  <span className="absolute top-1/2 right-2 -translate-y-1/2" style={{ left: columnaDeTexto(g) }}>
                    <span className={`block text-12 font-bold ${ANTETITULO[e.estado]}`}>{textos.antes}</span>
                    <span
                      className={`block font-extrabold leading-snug [overflow-wrap:anywhere] ${
                        esActual ? "text-24 leading-tight text-brand-700 max-md:text-20" : e.estado === "siguiente" ? "text-16 text-system-900 max-sm:text-14" : "text-14 text-system-900"
                      }`}
                    >
                      {textos.titulo}
                    </span>
                    {/* En teléfono la nota no cabe y se oculta (la tarjeta de tu rango y la ficha ya la dicen), salvo la de «Incluye». */}
                    {textos.nota && <span className={`block text-12 text-system-600 ${textos.notaEnMovil ? "" : "max-sm:hidden"}`}>{textos.nota}</span>}
                  </span>
                </button>
                {esActual && panel && (
                  <div ref={cajaDelPanel} className="sendero-entra absolute right-0" style={{ top: ALTO_DE_FILA, left: columnaDelPanel(g, compacta) }}>
                    {panel}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <p className="flex items-center gap-1 text-12 text-system-600">
        {TEXTOS.camino.guia}
        <Ayuda concepto="nombreOculto" />
      </p>
    </section>
  );
}

/** Banda superior de la Trayectoria: el rango actual, una frase de dónde estás y la barra de los 20 rangos. */
