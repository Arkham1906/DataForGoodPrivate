"use client";

import CantidadPorPagina, { useCantidadPorPagina } from "@/components/ui/CantidadPorPagina";


// «Tu mapa de aportes» de /mis-aportes (2026-11-13; SRS v1.3: RF-GAM-15, 87, 88; diseño V10 y acercamiento por temática
// aprobado el 2026-11-13, lienzo «Mapa de aportes: acercamiento por temática»).
// - Vista general: «Tú» al centro, tus temáticas, tus campañas y un punto por aporte.
// - Acercamiento: al elegir una temática (o una campaña desde la vista general) la temática viaja al centro, sus
//   subtemáticas salen de ella y cada campaña viaja a su subtemática principal. Migas «Todas las temáticas › …» y
//   los nodos padre o Escape regresan un nivel a la vez (aporte → campaña → subtemática → temática → general).
// - Visor compacto con arrastre y zoom, sin panel lateral; los nodos padre permiten regresar.
// - Listado inferior siempre visible: búsqueda, selección, estado y estrellas exactas; incluye rechazados.
// - Teléfono (< md): selectores de temática, subtemática y campaña; el mismo listado inferior de aportes.
// Movimiento (coreografía del lienzo): todo es transform y opacity con TRANSICIONES (no keyframes) para que un clic a
// media animación retome desde donde va. Lo que sale se va primero y rápido; la temática viaja en 440 ms; las campañas
// en 560 ms escalonadas 30 ms; las subtemáticas brotan del centro escalonadas 45 ms; las líneas se trazan al final
// (nunca se estiran tras un nodo). Con movimiento reducido (globals.css) solo hay fundidos de 160 ms.
// Etiquetas sin líneas encima (2026-11-13): la geometría elige el lado y la distancia de cada etiqueta contra todas las
// líneas de la vista; además cada etiqueta lleva fondo opaco y va sobre las líneas, así que ninguna puede verse encima
// de un texto. Atenuar no vuelve translúcida la etiqueta (dejaría ver la línea de atrás): baja el nodo y aclara el
// texto. Cuando las etiquetas cambian de lado (al acercarse, al regresar o al cambiar los datos), se ocultan mientras
// los nodos viajan y reaparecen en su lado nuevo, sin saltos.
// En vivo: cuando cambian aportes o campañas (lib/en-vivo-postgres.ts), la página se vuelve a pedir al servidor como
// mucho una vez cada RECARGA_MINIMA_MS; los nodos viajan con sus transiciones a la nueva disposición y la selección se
// conserva. Lo probó scripts/estres-mapa-de-aportes.mjs.
// Geometría: lib/gamificacion/mapa-de-aportes-geometria.ts. Textos: lib/gamificacion/textos.ts.

import Ayuda from "./Ayuda";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ListadoDeAportes } from "@/components/aportes/ListadoDeAportes";
import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { seleccionarCampana, seleccionAnterior, SELECCION_VACIA, type SeleccionDelMapa } from "@/lib/gamificacion/mapa-de-aportes-navegacion";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";
import ExpDelAporte from "@/components/gamificacion/ExpDelAporte";
import ButtonLink from "@/components/ui/ButtonLink";
import CalificacionConNombre from "./CalificacionConNombre";
import LienzoDelMapa from "./LienzoDelMapa";
import { esTipo, NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import {
  ALTO_DEL_MAPA,
  ANCHO_DEL_MAPA,
  DIAGONAL,
  ESCALA_ACERCADA,
  ESCALA_DEL_CENTRO,
  RADIO_DE_SUBTEMATICA,
  RADIO_DE_TEMATICA,
  SEPARACION_DE_ETIQUETA,
  CLAVE_OTRAS,
  CLAVE_SIN_SUBTEMATICA,
  alejada,
  armarGeometria,
  geometriaDeIntereses,
  segmento,
  type GeometriaDelMapa,
  type GrupoDePunto,
  type LadoDeEtiqueta,
  type NodoDeSubtematica,
  type Posicion,
  type Segmento,
} from "@/lib/gamificacion/mapa-de-aportes-geometria";
import type { AporteEnElMapa, CampanaEnElMapa, DatosDelMapaDeAportes } from "@/lib/gamificacion/mapa-de-aportes-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";

const T = TEXTOS.mapaDeAportes;
const ESCALA_BASE_DEL_MAPA = 1.2;
const ANCHO_VISIBLE_DEL_MAPA = ANCHO_DEL_MAPA * ESCALA_BASE_DEL_MAPA;

type Seleccion = SeleccionDelMapa;
const NADA = SELECCION_VACIA;

const CENTRO: Posicion = { x: ANCHO_DEL_MAPA / 2, y: ALTO_DEL_MAPA / 2 };
/** Entre dos recargas en vivo del mapa: con muchos avisos seguidos, una sola recarga al final de cada ventana. */
const RECARGA_MINIMA_MS = 2000;

/** Vuelve a pedir la página al servidor cuando llega un aviso en vivo, como mucho una vez cada RECARGA_MINIMA_MS. */
function useMapaEnVivo() {
  const router = useRouter();
  const vuelta = useRecargaEnVivo();
  const ultima = useRef(0);
  const programada = useRef<number | null>(null);
  useEffect(() => {
    if (vuelta === 0 || programada.current !== null) return;
    const espera = Math.max(0, ultima.current + RECARGA_MINIMA_MS - Date.now());
    programada.current = window.setTimeout(() => {
      programada.current = null;
      ultima.current = Date.now();
      router.refresh();
    }, espera);
  }, [vuelta, router]);
  useEffect(
    () => () => {
      if (programada.current !== null) window.clearTimeout(programada.current);
    },
    [],
  );
}

function aportesDeLasCampanas(campanas: readonly CampanaEnElMapa[]) {
  return campanas.flatMap((campana) => campana.aportes
    .map((aporte) => ({ aporte, campana })))
    .sort((a, b) => b.aporte.enviadoEn.localeCompare(a.aporte.enviadoEn) || b.aporte.id - a.aporte.id);
}

function nombreDeSub(nodo: Pick<NodoDeSubtematica, "nombre">): string {
  if (nodo.nombre === CLAVE_OTRAS) return T.subtematicaOtras;
  if (nodo.nombre === CLAVE_SIN_SUBTEMATICA) return T.subtematicaSin;
  return nodo.nombre;
}

// Fecha corta en hora de Tepic, armada a mano para que servidor y navegador escriban lo mismo (hidratación).
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const PARTES = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_DE_CAMPANAS,
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
function fechaCorta(iso: string, conHora = false): string {
  const partes = Object.fromEntries(PARTES.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  const dia = `${Number(partes.day)} ${MESES[Number(partes.month) - 1]}`;
  return conHora ? `${dia}, ${partes.hour}:${partes.minute}` : dia;
}

const decimal = (v: number) => (Math.round(v * 100) / 100).toString().replace(".", ",");

// --- Movimiento ---------------------------------------------------------------------------------------------------

const IO = "cubic-bezier(0.77, 0, 0.175, 1)"; // movimiento en pantalla (--ease-movimiento)
const OUT = "cubic-bezier(0.23, 1, 0.32, 1)"; // entradas y salidas (--ease-salida)

/** [propiedad, duración, curva, retraso] → valor de `transition`. */
function tr(...partes: [string, number, string, number][]): string {
  return partes.map(([p, d, c, r]) => `${p} ${d}ms ${c} ${r}ms`).join(", ");
}

function mover(p: Posicion, escala = 1): string {
  return `translate(${p.x}px, ${p.y}px) scale(${escala})`;
}

/** Estilo de un nodo que se mueve; `mapa-mov` lo reduce a fundidos con movimiento reducido (globals.css). */
function estiloDeNodo(transform: string, opacity: number, transition: string, visible: boolean, z = 1): CSSProperties {
  return { transform, opacity, transition, pointerEvents: visible ? "auto" : "none", zIndex: z };
}

// --- Etiquetas ----------------------------------------------------------------------------------------------------

/**
 * Coloca una etiqueta del lado elegido por la geometría (cajaDeEtiqueta usa las mismas cuentas): a `separacion` px del
 * centro del nodo, más `dx` en horizontal para no salirse del lienzo.
 */
function posicionDeEtiqueta(lado: LadoDeEtiqueta, separacion: number, dx = 0): CSSProperties {
  const d = separacion * DIAGONAL;
  switch (lado) {
    case "abajo":
      return { left: 0, top: separacion, transform: `translate(calc(-50% + ${dx}px), 0)` };
    case "arriba":
      return { left: 0, top: -separacion, transform: `translate(calc(-50% + ${dx}px), -100%)` };
    case "derecha":
      return { left: separacion, top: 0, transform: "translate(0, -50%)" };
    case "izquierda":
      return { left: -separacion, top: 0, transform: "translate(-100%, -50%)" };
    case "abajo-derecha":
      return { left: d, top: d, transform: "none" };
    case "abajo-izquierda":
      return { left: -d, top: d, transform: "translate(-100%, 0)" };
    case "arriba-derecha":
      return { left: d, top: -d, transform: "translate(0, -100%)" };
    case "arriba-izquierda":
      return { left: -d, top: -d, transform: "translate(-100%, -100%)" };
  }
}

/** Fondo opaco de toda etiqueta: tapa cualquier línea que pase por detrás (red de seguridad de la geometría). */
const FONDO_DE_ETIQUETA = "pointer-events-none absolute rounded-[5px] bg-white px-1 py-px whitespace-nowrap";

// La etiqueta del padre también se puede pulsar; el nodo conserva el foco de teclado.
function EtiquetaDelNodo({ children, estilo, className = "", volver, etiqueta }: {
  children: ReactNode; estilo: CSSProperties; className?: string; volver?: () => void; etiqueta?: string;
}) {
  const clase = `mapa-etiqueta ${FONDO_DE_ETIQUETA} ${className}`;
  return volver ? <button type="button" tabIndex={-1} aria-label={etiqueta} title={etiqueta} onClick={volver}
    className={`${clase} !pointer-events-auto cursor-pointer hover:underline`} style={estilo}>{children}</button>
    : <span className={clase} style={estilo}>{children}</span>;
}

/** Se ocultan mientras viajan los nodos si cambian de lado; reaparecen al llegar. */
function visibilidadDeEtiqueta(enViaje: boolean): CSSProperties {
  return { opacity: enViaje ? 0 : 1, transition: enViaje ? "opacity 90ms ease-out" : `opacity 200ms ${OUT}` };
}

// --- Piezas pequeñas ----------------------------------------------------------------------------------------------

function EstadoDelAporte({ aporte }: { aporte: AporteEnElMapa }) {
  const clase =
    aporte.estado === "pendiente"
      ? "border border-dashed border-warning-600 bg-warning-50 text-warning-800"
      : aporte.estado === "rechazado"
        ? "bg-error-50 text-error-700"
        : "bg-success-50 text-success-800";
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-11 font-bold whitespace-nowrap ${clase}`}>{T.estados[aporte.estado]}</span>;
}

/** Rombo para los 5★, círculo para lo demás (V10). Medidas en px del lienzo. */
const FORMA_DEL_PUNTO: Record<GrupoDePunto, string> = {
  excepcional: "size-2.5 rotate-45 rounded-[2px] border-[1.2px] border-warning-900 bg-warning-500 shadow-[0_0_0_3px_rgb(234_179_8/0.25)]",
  alto: "size-2.5 rounded-full border-[1.4px] border-success-800 bg-success-300",
  aceptado: "size-[9px] rounded-full border-[1.4px] border-success-600 bg-white",
  pendiente: "size-[9px] rounded-full border-[1.4px] border-dashed border-warning-700 bg-white",
  rechazado: "size-[9px] rounded-sm border border-error-700 bg-error-100",
};

function MuestraDelFiltro({ grupo }: { grupo: GrupoDePunto | null }) {
  return <span aria-hidden="true" className={`inline-block ${grupo ? FORMA_DEL_PUNTO[grupo].replace(/shadow-\S+/, "") : "size-2.5 rounded-full bg-brand-600"}`} />;
}

/** Línea: un div rotado; el hijo se traza con scaleX (solo transform). */
function Linea({ s, estilo, trazo, clase = "" }: { s: Segmento; estilo?: CSSProperties; trazo?: CSSProperties; clase?: string }) {
  return (
    <div
      aria-hidden="true"
      className="mapa-mov absolute top-0 left-0 h-0 origin-top-left"
      style={{ width: s.largo, transform: `translate(${s.x}px, ${s.y}px) rotate(${s.angulo}deg)`, ...estilo }}
    >
      <div className={`mapa-linea h-0 origin-left ${clase}`} style={trazo} />
    </div>
  );
}

// --- Lienzo escalado ----------------------------------------------------------------------------------------------

/** El dibujo se arma en px de ANCHO × ALTO y se escala al ancho disponible (todo dentro sigue siendo transform). */
function Lienzo({ children, alto = ALTO_DEL_MAPA, desdeY = 0 }: { children: ReactNode; alto?: number; desdeY?: number }) {
  const caja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setEscala(Math.min(1, el.clientWidth / ANCHO_VISIBLE_DEL_MAPA));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  return (
    <div ref={caja} className="relative mx-auto w-full overflow-hidden" style={{ maxWidth: ANCHO_VISIBLE_DEL_MAPA, height: escala ? alto * escala * ESCALA_BASE_DEL_MAPA : alto * 0.75 }}>
      <div
        className="absolute top-0 left-1/2 origin-top"
        style={{
          width: ANCHO_DEL_MAPA,
          height: alto,
          transform: `translateX(-50%) scale(${(escala || 1) * ESCALA_BASE_DEL_MAPA})`,
          visibility: escala ? "visible" : "hidden",
        }}
      >
        <div className="absolute inset-x-0" style={{ top: -desdeY, height: ALTO_DEL_MAPA }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// --- Grafo --------------------------------------------------------------------------------------------------------

function Grafo({
  datos,
  geo,
  sel,
  elegir,
}: {
  datos: DatosDelMapaDeAportes;
  geo: GeometriaDelMapa;
  sel: Seleccion;
  elegir: (s: Seleccion) => void;
}) {
  const zoom = sel.tematica !== null;
  const campanaDe = (id: number) => datos.campanas.find((c) => c.id === id) as CampanaEnElMapa;
  const campanaElegida = sel.campana != null ? geo.campanas.find((c) => c.id === sel.campana) : undefined;
  const posDeTematica = new Map(geo.tematicas.map((t) => [t.nombre, t.general]));

  // Firma de los lados de las etiquetas en la vista actual: si cambia, las etiquetas se ocultan durante el viaje.
  const firma = [
    sel.tematica ?? "",
    ...geo.tematicas.map((t) => t.ladoGeneral + t.extraGeneral),
    ...geo.subtematicas.map((s) => s.lado + s.extra),
    ...geo.campanas.map((c) => (sel.tematica === c.tematica ? c.ladoAcercado + c.extraAcercado : c.ladoGeneral + c.extraGeneral)),
  ].join("|");
  const [firmaAnterior, setFirmaAnterior] = useState(firma);
  const [enViaje, setEnViaje] = useState(false);
  if (firma !== firmaAnterior) {
    setFirmaAnterior(firma);
    setEnViaje(true);
  }
  useEffect(() => {
    if (!enViaje) return;
    const t = window.setTimeout(() => setEnViaje(false), 560);
    return () => window.clearTimeout(t);
  }, [enViaje, firma]);
  const etiqueta = visibilidadDeEtiqueta(enViaje);
  const subResaltada = sel.sub ?? campanaElegida?.subtematica ?? null;

  return (
    <LienzoDelMapa ancho={ANCHO_DEL_MAPA} alto={ALTO_DEL_MAPA}>
      {/* Líneas de la vista general: se ocultan antes de que algo se mueva y vuelven al final. */}
      <div
        className="mapa-mov absolute inset-0"
        style={{ opacity: zoom ? 0 : 1, transition: zoom ? tr(["opacity", 100, OUT, 0]) : tr(["opacity", 260, OUT, 380]) }}
      >
        {geo.lineasGenerales.map((s, i) => (
          <Linea key={i} s={s} clase="mapa-trazo border-t-[1.5px] border-system-300" trazo={{ "--i": i } as CSSProperties} />
        ))}
      </div>

      {/* Líneas de cada temática: se trazan de adentro hacia afuera cuando los nodos ya llegaron. */}
      {Object.entries(geo.lineasPorTematica).map(([tematica, lineas]) =>
        lineas.map((l, k) => {
          const activa = sel.tematica === tematica;
          const resaltada = activa && (subResaltada === l.subtematica && (l.campana === null || sel.campana == null || l.campana === sel.campana));
          const retraso = 380 + k * 25;
          return (
            <Linea
              key={`${tematica}-${k}`}
              s={l}
              estilo={{ opacity: activa ? 1 : 0, transition: activa ? tr(["opacity", 60, "linear", retraso]) : tr(["opacity", 100, OUT, 0]) }}
              clase={`mapa-mov transition-[border-color] duration-200 ${resaltada ? "border-t-2 border-brand-500" : "border-t-[1.5px] border-system-300"}`}
              trazo={{
                transform: `scaleX(${activa ? 1 : 0})`,
                transition: activa ? tr(["transform", 300, OUT, retraso], ["border-color", 200, "ease", 0]) : tr(["transform", 0, "linear", 120]),
              }}
            />
          );
        }),
      )}

      {/* Otras subtemáticas de la campaña elegida, en punteado. */}
      {geo.secundarias.map((l) => {
        const visible = sel.campana === l.campana && sel.tematica !== null;
        return (
          <Linea
            key={`${l.campana}-${l.subtematica}`}
            s={l}
            estilo={{ opacity: visible ? 1 : 0, transition: tr(["opacity", visible ? 240 : 100, OUT, visible ? 80 : 0]) }}
            clase="mapa-mov border-t-[1.5px] border-dashed border-brand-600"
          />
        );
      })}

      {/* «Tú» */}
      <div
        aria-hidden="true"
        className="mapa-mov absolute top-0 left-0"
        style={estiloDeNodo(
          mover(CENTRO, zoom ? 0.85 : 1),
          zoom ? 0 : 1,
          zoom ? tr(["transform", 200, OUT, 0], ["opacity", 140, OUT, 0]) : tr(["transform", 300, OUT, 200], ["opacity", 240, OUT, 200]),
          false,
        )}
      >
        <div className="mapa-entra" style={{ "--i": 0 } as CSSProperties}>
          <span className="absolute top-0 left-0 flex size-[52px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-brand-600 bg-white text-14 font-extrabold text-system-900">
            {T.centro}
          </span>
        </div>
      </div>

      {/* Temáticas */}
      {geo.tematicas.map((t, i) => {
        const activa = sel.tematica === t.nombre;
        const visible = !zoom || activa;
        const volverAGeneral = activa && sel.sub === null && sel.campana === null && sel.aporte === null;
        const nombreDeRegreso = volverAGeneral ? T.migaVolver : t.nombre;
        const estilo = !zoom
          ? estiloDeNodo(mover(t.general), 1, tr(["transform", 380, IO, 0], ["opacity", 260, OUT, 140 + i * 30]), true)
          : activa
            ? estiloDeNodo(mover(CENTRO, ESCALA_DEL_CENTRO), 1, tr(["transform", 440, IO, 0], ["opacity", 120, OUT, 0]), true, 3)
            : estiloDeNodo(mover(alejada(t.general), 0.92), 0, tr(["transform", 200, OUT, 0], ["opacity", 160, OUT, 0]), false);
        return (
          <div key={t.nombre} className="mapa-mov absolute top-0 left-0" style={estilo} aria-hidden={!visible && !activa}>
            <div className="mapa-entra" style={{ "--i": i + 1 } as CSSProperties}>
              <button
                type="button"
                disabled={!visible}
                tabIndex={visible ? 0 : -1}
                aria-pressed={activa}
                aria-label={activa ? T.volverA(nombreDeRegreso) : T.acercarseA(t.nombre)}
                title={activa ? T.volverA(nombreDeRegreso) : T.acercarseA(t.nombre)}
                onClick={() => elegir(volverAGeneral ? NADA : { ...NADA, tematica: t.nombre })}
                className={`mapa-circulo size-[18px] border-2 ${activa ? "border-warning-800 bg-warning-500" : "border-warning-600 bg-warning-100"}`}
              />
              {/* La temática central permite regresar: al nivel de temática o, desde ahí, a la vista general. */}
              <EtiquetaDelNodo
                className="max-w-[170px] truncate text-12 font-bold leading-4 text-warning-800"
                volver={activa ? () => elegir(volverAGeneral ? NADA : { ...NADA, tematica: t.nombre }) : undefined}
                etiqueta={T.volverA(nombreDeRegreso)}
                estilo={{
                  ...posicionDeEtiqueta(activa ? "abajo" : t.ladoGeneral, RADIO_DE_TEMATICA + SEPARACION_DE_ETIQUETA + (activa ? 8 : t.extraGeneral)),
                  ...etiqueta,
                }}
              >
                {activa ? `← ${nombreDeRegreso}` : t.nombre}
              </EtiquetaDelNodo>
            </div>
          </div>
        );
      })}

      {/* Subtemáticas: brotan del centro al acercarse */}
      {geo.subtematicas.map((s) => {
        const activa = sel.tematica === s.tematica;
        const elegida = activa && sel.sub === s.clave;
        const esPadre = activa && subResaltada === s.clave && sel.campana !== null;
        const retraso = 220 + s.indice * 45;
        const estilo = activa
          ? estiloDeNodo(mover(s.posicion), 1, tr(["transform", 320, OUT, retraso], ["opacity", 200, OUT, retraso]), true, 4)
          : estiloDeNodo(mover(CENTRO, 0.9), 0, tr(["transform", 180, OUT, 0], ["opacity", 120, OUT, 0]), false);
        return (
          <div key={s.clave} className="mapa-mov absolute top-0 left-0" style={estilo} aria-hidden={!activa}>
            <button
              type="button"
              disabled={!activa}
              tabIndex={activa ? 0 : -1}
              aria-pressed={elegida}
              aria-label={esPadre ? T.volverA(nombreDeSub(s)) : T.subtematicaAria(nombreDeSub(s))}
              title={esPadre ? T.volverA(nombreDeSub(s)) : nombreDeSub(s)}
              onClick={() => elegir({ ...NADA, tematica: s.tematica, sub: s.clave })}
              className={`mapa-circulo size-[15px] border-2 border-warning-600 ${elegida ? "bg-warning-500" : "bg-white"}`}
            />
            <EtiquetaDelNodo
              className="max-w-[150px] truncate text-12 font-bold text-warning-800"
              volver={esPadre ? () => elegir({ ...NADA, tematica: s.tematica, sub: s.clave }) : undefined}
              etiqueta={T.volverA(nombreDeSub(s))}
              estilo={{ ...posicionDeEtiqueta(s.lado, RADIO_DE_SUBTEMATICA + SEPARACION_DE_ETIQUETA + s.extra), ...etiqueta }}
            >
              {esPadre ? `← ${nombreDeSub(s)}` : nombreDeSub(s)}
            </EtiquetaDelNodo>
          </div>
        );
      })}

      {/* Campañas con sus puntos */}
      {geo.campanas.map((c) => {
        const datosC = campanaDe(c.id);
        const activa = sel.tematica === c.tematica;
        const elegida = activa && sel.campana === c.id && sel.aporte == null;
        const esPadre = sel.campana === c.id && sel.aporte !== null;
        const conCoincidencias = datosC.aportes.length > 0;
        const atenuada = activa && ((sel.sub !== null && c.subtematica !== sel.sub) || (sel.campana !== null && sel.campana !== c.id));
        // Las que no caben en la vista general esperan, ocultas, en su temática y salen de ella al acercarse.
        const desde = c.general ?? posDeTematica.get(c.tematica) ?? CENTRO;
        const visible = activa || (!zoom && c.general !== null);
        const estilo = !zoom
          ? c.general
            ? estiloDeNodo(mover(c.general), 1, tr(["transform", 380, IO, c.orden * 20], ["opacity", 260, OUT, 160 + c.indice * 25]), true)
            : estiloDeNodo(mover(desde, 0.9), 0, tr(["transform", 300, IO, 0], ["opacity", 160, OUT, 0]), false)
          : activa
            ? estiloDeNodo(
                mover(c.acercada, ESCALA_ACERCADA),
                1,
                tr(["transform", 440, IO, 40 + c.orden * 30], ["opacity", c.general ? 200 : 260, c.general ? "ease" : OUT, c.general ? 0 : 160 + c.orden * 30]),
                true,
                2,
              )
            : estiloDeNodo(mover(alejada(desde), 0.92), 0, tr(["transform", 200, OUT, 0], ["opacity", 160, OUT, 0]), false);
        const enRevision = datosC.aportes.filter((a) => a.estado === "pendiente").length;
        const dx = activa ? c.etiquetaAcercada : c.etiquetaGeneral;
        const lado = activa ? c.ladoAcercado : c.ladoGeneral;
        const extra = activa ? c.extraAcercado : c.extraGeneral;
        // Los puntos van del lado contrario a la etiqueta: arco arriba si la etiqueta va abajo, y al revés.
        const signo = lado === "arriba" ? -1 : 1;
        // Atenuar baja el nodo y sus puntos, no la etiqueta (su fondo dejaría de tapar las líneas).
        const tenue: CSSProperties = { opacity: atenuada ? 0.35 : 1, transition: "opacity 200ms ease" };
        return (
          <div key={c.id} className="mapa-mov absolute top-0 left-0" style={estilo} aria-hidden={!visible}>
            <div className="mapa-entra" style={{ "--i": geo.tematicas.length + 1 + c.indice } as CSSProperties}>
              {c.puntos.map((p) => (
                <button
                  key={p.aporte.id}
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  disabled={!visible}
                  onClick={() => elegir({ ...seleccionarCampana(datosC, geo), aporte: p.aporte.id })}
                  className="absolute top-0 left-0 flex size-4 cursor-pointer items-center justify-center rounded-full"
                  style={{
                    transform: `translate(calc(-50% + ${p.x}px), calc(-50% + ${signo * p.y}px))`,
                    opacity: atenuada ? 0.35 : 1,
                    transition: tr(["transform", 440, IO, 0], ["opacity", 200, "ease", 0]),
                  }}
                >
                  <span className={`${FORMA_DEL_PUNTO[p.grupo]} ${sel.aporte === p.aporte.id ? "ring-2 ring-brand-600 ring-offset-2" : ""}`} />
                </button>
              ))}
              <button
                type="button"
                disabled={!visible}
                tabIndex={visible ? 0 : -1}
                aria-pressed={elegida}
                aria-label={esPadre ? T.volverA(c.nombre) : `${c.nombre}, ${datosC.aprobadosTuyos} ${datosC.aprobadosTuyos === 1 ? "aporte aceptado" : "aportes aceptados"}`}
                title={esPadre ? T.volverA(c.nombre) : c.nombre}
                onClick={() => elegir(seleccionarCampana(datosC, geo))}
                className={`mapa-circulo border-2 ${conCoincidencias ? "border-brand-600 bg-brand-100" : "border-system-300 bg-system-100"} ${
                  elegida ? "shadow-[0_0_0_4px_#fff,0_0_0_6px_var(--color-brand-600)]" : ""
                }`}
                style={{ width: c.radio * 2, height: c.radio * 2, ...tenue }}
              />
              <EtiquetaDelNodo
                className="text-center leading-tight"
                volver={esPadre ? () => elegir(seleccionarCampana(datosC, geo)) : undefined}
                etiqueta={T.volverA(c.nombre)}
                estilo={{ ...posicionDeEtiqueta(lado, c.radio + SEPARACION_DE_ETIQUETA + extra, dx), ...etiqueta }}
              >
                <span className={`block text-13 font-bold transition-colors duration-200 ${atenuada || !conCoincidencias ? "text-system-500" : "text-system-900"}`}>
                  {esPadre ? `← ${c.nombreCorto}` : c.nombreCorto}
                </span>
                <span className={`block text-11 transition-colors duration-200 ${atenuada ? "text-system-400" : "text-system-600"}`}>
                  {`${datosC.aprobadosTuyos} ${datosC.aprobadosTuyos === 1 ? "aceptado" : "aceptados"}`}
                  {enRevision > 0 ? `, ${enRevision} en revisión` : ""}
                </span>
              </EtiquetaDelNodo>
              {/* Los aportes que no caben como punto, al final del arco de puntos. */}
              {c.puntosOcultos > 0 && (
                <span
                  className="mapa-etiqueta pointer-events-none absolute left-0 rounded-pill bg-system-100 px-1.5 font-mono text-11 leading-4 font-bold whitespace-nowrap text-system-700"
                  style={{
                    top: signo > 0 ? -(c.radio + 36) : c.radio + 20,
                    transform: "translateX(-50%)",
                    ...etiqueta,
                  }}
                >
                  {T.recorteDePuntos(c.puntosOcultos)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </LienzoDelMapa>
  );
}

function GrafoDeIntereses({ intereses }: { intereses: string[] }) {
  const tematicas = geometriaDeIntereses(intereses);
  return (
    <Lienzo alto={310} desdeY={ALTO_DEL_MAPA / 2 - 150}>
      {tematicas.map((t, i) => (
        <Linea key={`l-${t.nombre}`} s={segmento(CENTRO, t)} clase="mapa-trazo border-t-[1.5px] border-dashed border-system-300" trazo={{ "--i": i } as CSSProperties} />
      ))}
      <div className="absolute top-0 left-0" style={{ transform: mover(CENTRO) }} aria-hidden="true">
        <div className="mapa-entra" style={{ "--i": 0 } as CSSProperties}>
          <span className="absolute top-0 left-0 flex size-[52px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-brand-600 bg-white text-14 font-extrabold">
            {T.centro}
          </span>
        </div>
      </div>
      {tematicas.map((t, i) => (
        <div key={t.nombre} className="absolute top-0 left-0" style={{ transform: mover(t) }} aria-hidden="true">
          <div className="mapa-entra" style={{ "--i": i + 1 } as CSSProperties}>
            <span className="absolute top-0 left-0 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-warning-600 bg-white" />
            <span className={`${FONDO_DE_ETIQUETA} left-0 -translate-x-1/2 text-13 font-semibold text-warning-800 ${t.etiquetaArriba ? "-top-9" : "top-4"}`}>
              {t.nombre}
            </span>
          </div>
        </div>
      ))}
    </Lienzo>
  );
}

// El detalle de un punto se muestra debajo del grafo, sin recuperar el panel lateral.
function DetalleDelPunto({ aporte: a, campana: c }: { aporte: AporteEnElMapa; campana: CampanaEnElMapa }) {
  const nombreTipo = NOMBRE_DE_TIPO[a.tipo as keyof typeof NOMBRE_DE_TIPO] ?? a.tipo;
  const d = a.desglose;
  const calculo = a.estado === "pendiente" ? T.calculoPendiente
    : d && a.exp != null && a.exp > 0
      ? T.calculo(d.base, decimal(d.multCalidad), d.factor !== 1 ? decimal(d.factor) : null, a.exp, T.motivoDelFactor(d.conPotenciador))
      : null;
  return <section aria-label={T.detalleDelPunto} aria-live="polite" className="grid gap-4 rounded-lg border border-system-200 bg-system-50 p-4 md:grid-cols-2">
    <div className="min-w-0">
      <p className="text-12 text-system-600">{T.aporteTipo(nombreTipo, c.nombre)}</p>
      <h3 className="mt-1 break-words text-14 font-bold text-system-900">{a.descripcion || T.aporteSinDescripcion}</h3>
    </div>
    <div className="flex min-w-0 flex-col gap-3">
      <>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-13">
          {a.estado === "aceptado" && (
            <>
              <dt className="flex items-center gap-0.5 text-system-600">
                {T.aporteCalificacion}
                <Ayuda concepto="estrellas" />
              </dt>
              <dd className="flex items-center justify-end gap-2 text-right font-semibold">
                {a.calificacion ? <CalificacionConNombre valor={a.calificacion} tamano={14} /> : null}
              </dd>
              <dt className="text-system-600">{T.aporteExp}</dt>
              <dd className="text-right">
                <ExpDelAporte estado={a.estado} expOtorgada={a.exp} />
              </dd>
            </>
          )}
          <dt className="text-system-600">{T.aporteEstado}</dt>
          <dd className="text-right">
            <EstadoDelAporte aporte={a} />
          </dd>
          <dt className="text-system-600">{T.aporteTipoDeDato}</dt>
          <dd className="text-right font-semibold">{nombreTipo}</dd>
          <dt className="text-system-600">{T.aporteEnviado}</dt>
          <dd className="text-right font-semibold">{fechaCorta(a.enviadoEn, true)}</dd>
          {calculo && (
            <>
              <dt className="text-system-600">{T.aporteCalculo}</dt>
              <dd className="text-right font-mono text-12 text-system-800">{calculo}</dd>
            </>
          )}
        </dl>
        {a.estado !== "aceptado" && (
          <p className="rounded-xl bg-system-50 px-3 py-2.5 text-12 text-system-700">
            {a.estado === "pendiente" ? T.notaPendiente : T.notaRechazado}
          </p>
        )}
        <ButtonLink href={`/mis-aportes/${a.campanaId}/${a.id}`} size="sm" className="self-start">
          {T.verDetalle}
        </ButtonLink>
      </>
    </div>
  </section>;
}

function ResultadosDelMapa({ campanas, nombre }: { campanas: readonly CampanaEnElMapa[]; nombre?: string }) {
  const [pagina, setPagina] = useState(1);
  const porPagina = useCantidadPorPagina();
  const etiqueta = nombre;
  const aportes = aportesDeLasCampanas(campanas);
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(aportes.length / porPagina)));
  const inicio = (paginaActual - 1) * porPagina;
  const items = aportes.slice(inicio, inicio + porPagina).map(({ aporte, campana }) => ({
    id: String(aporte.id),
    campaignId: String(campana.id),
    campaignName: campana.nombre,
    campaignTematica: campana.tematica,
    fileType: esTipo(aporte.tipo) ?? "documento",
    fileMimeType: aporte.mimeType,
    sinArchivo: aporte.sinArchivo,
    status: aporte.estado,
    calificacion: aporte.calificacion ?? undefined,
    expOtorgada: aporte.exp,
    submittedAt: aporte.enviadoEn,
  }));

  return (
    <section
      aria-labelledby="titulo-aportes-del-mapa"
      id="aportes-del-mapa"
      className="scroll-mt-24"
    >
      <h2 id="titulo-aportes-del-mapa" className="text-base font-extrabold text-system-900">{nombre ? T.resultadosTitulo : "Todos tus aportes"}</h2>
      <p className="mb-3 mt-0.5 text-13 text-system-600">{etiqueta && `${etiqueta} · `}{T.resultadosCuenta(aportes.length)}</p>
      {aportes.length > 0 ? (
        <>
          <div className="mb-3 flex justify-end"><CantidadPorPagina nombre="Aportes" presentacion="barra" onCambiar={() => setPagina(1)} /></div>
          <ListadoDeAportes items={items} formato="lista" />
          <PaginacionDeCampanas porPagina={porPagina} pagina={paginaActual} total={aportes.length} alCambiar={setPagina} nombre="aportes del mapa" mostrarPaginaUnica />
        </>
      ) : <p className="rounded-lg border border-dashed border-system-300 p-6 text-sm text-system-600">{T.filtroSinCoincidencias}</p>}
    </section>
  );
}

// --- Componente ---------------------------------------------------------------------------------------------------

function LeyendaDelMapa() {
  return <div aria-label="Leyenda del mapa" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-12 text-system-600">
    <span className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-full border-2 border-warning-600 bg-warning-100" />Temática / subtemática</span>
    <span className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-full border-2 border-brand-600 bg-brand-100" />Campaña</span>
    {([
      ["aceptado", "Aceptado"], ["pendiente", "En revisión"], ["rechazado", "Rechazado"], ["excepcional", "5 ★"], ["alto", "4 ★"],
    ] as [GrupoDePunto, string][]).map(([grupo, nombre]) => <span key={grupo} className="flex items-center gap-2"><MuestraDelFiltro grupo={grupo} />{nombre}</span>)}
  </div>;
}

// La ruta indica la selección; el regreso se realiza desde los nodos, no con un botón superior.
function RutaDelMapa({ geo, sel, datos }: { geo: GeometriaDelMapa; sel: Seleccion; datos: DatosDelMapaDeAportes }) {
  const sub = geo.subtematicas.find((s) => s.clave === sel.sub);
  const campana = datos.campanas.find((c) => c.id === sel.campana);
  const partes = [T.migaGeneral, sel.tematica, sub && nombreDeSub(sub), campana?.nombre].filter(Boolean) as string[];
  return <nav aria-label={T.migasEtiqueta} aria-live="polite" className="mb-2 flex min-h-10 flex-wrap items-center gap-2 text-12 text-system-600">
    {partes.map((parte, i) => <span key={i} className="flex min-w-0 items-center gap-2">
      {i > 0 && <span aria-hidden="true">›</span>}
      <span title={parte} aria-current={i === partes.length - 1 ? "location" : undefined} className={`max-w-60 truncate ${i === partes.length - 1 ? "font-bold text-system-900" : ""}`}>{parte}</span>
    </span>)}
  </nav>;
}

// En teléfono, los selectores conservan la jerarquía sin repetir listas de campañas junto al grafo.
function NavegacionMovil({ datos, geo, sel, elegir }: {
  datos: DatosDelMapaDeAportes; geo: GeometriaDelMapa; sel: Seleccion; elegir: (sel: Seleccion) => void;
}) {
  const subs = geo.subtematicas.filter((s) => s.tematica === sel.tematica);
  const sub = subs.find((s) => s.clave === sel.sub);
  const campanas = datos.campanas.filter((c) => c.tematica === sel.tematica && (!sub || sub.campanas.includes(c.id)));
  const clase = "min-h-[38px] w-full rounded border border-system-300 bg-white py-2 text-14 text-system-900 outline-none focus:border-brand-600";
  return <div className="grid gap-3 md:hidden">
    <label className="min-w-0">
      <span className="mb-1 block text-12 font-semibold text-system-600">{T.tematicaTipo}</span>
      <SelectDeFiltro value={sel.tematica ?? ""} onChange={(e) => elegir({ ...NADA, tematica: e.target.value || null })} className={clase}>
        <option value="">{T.migaVolver}</option>
        {datos.tematicas.map((t) => <option key={t} value={t}>{t}</option>)}
      </SelectDeFiltro>
    </label>
    {sel.tematica && <>
      {subs.length > 0 && <label className="min-w-0">
        <span className="mb-1 block text-12 font-semibold text-system-600">{T.subtematicasTitulo}</span>
        <SelectDeFiltro value={sel.sub ?? ""} onChange={(e) => elegir({ ...NADA, tematica: sel.tematica, sub: e.target.value || null })} className={clase}>
          <option value="">{T.todasLasSubtematicas}</option>
          {subs.map((s) => <option key={s.clave} value={s.clave}>{nombreDeSub(s)}</option>)}
        </SelectDeFiltro>
      </label>}
      <label className="min-w-0">
        <span className="mb-1 block text-12 font-semibold text-system-600">{T.telefonoCampanasTitulo}</span>
        <SelectDeFiltro value={sel.campana ?? ""} onChange={(e) => {
          const campana = campanas.find((c) => String(c.id) === e.target.value);
          elegir(campana ? seleccionarCampana(campana, geo) : { ...NADA, tematica: sel.tematica, sub: sel.sub });
        }} className={clase}>
          <option value="">{T.todasLasCampanas}</option>
          {campanas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </SelectDeFiltro>
      </label>
    </>}
  </div>;
}

export default function MapaDeAportes({ datos, tematicaInicial }: { datos: DatosDelMapaDeAportes; tematicaInicial?: string }) {
  const tituloDelMapa = useRef<HTMLHeadingElement>(null);
  const geo = useMemo(() => armarGeometria(datos), [datos]);
  // Con `tematicaInicial` (el enlace de «Tu impacto» en el Resumen) el mapa abre acercado a esa temática, pero solo si el
  // mapa la dibuja; si no, abre en la vista general. Salir del acercamiento vuelve a la vista general de siempre.
  const [seleccion, setSel] = useState<Seleccion>(() =>
    tematicaInicial && geo.tematicas.some((t) => t.nombre === tematicaInicial) ? { ...NADA, tematica: tematicaInicial } : NADA,
  );
  useMapaEnVivo();

  // Una recarga en vivo puede quitar el aporte o la campaña que estaba abierta.
  const campanaActual = datos.campanas.find((c) => c.id === seleccion.campana);
  const sel: Seleccion = {
    tematica: datos.tematicas.find((t) => t === seleccion.tematica) ?? null,
    sub: geo.subtematicas.find((s) => s.clave === seleccion.sub)?.clave ?? null,
    campana: campanaActual?.id ?? null,
    aporte: campanaActual?.aportes.find((a) => a.id === seleccion.aporte)?.id ?? null,
  };

  // Si un nodo deja de estar disponible al navegar, el foco regresa al título del mapa.
  const elegir = (s: Seleccion) => {
    setSel(s);
    requestAnimationFrame(() => {
      const activo = document.activeElement;
      if (!activo || activo === document.body || (activo as HTMLButtonElement).disabled) {
        tituloDelMapa.current?.focus();
      }
    });
  };

  // Escape regresa un nivel: aporte → campaña → subtemática → temática → vista general.
  const alPulsarTecla = (ev: KeyboardEvent<HTMLElement>) => {
    if (ev.key !== "Escape" || ev.defaultPrevented || (ev.target as HTMLElement).tagName === "SELECT") return;
    if (sel.aporte === null && sel.campana === null && sel.sub === null && sel.tematica === null) return;
    elegir(seleccionAnterior(sel, geo));
    ev.preventDefault();
  };

  const todos = datos.campanas.flatMap((c) => c.aportes);


  if (datos.campanas.length === 0) {
    return (
      <section aria-labelledby="mapa-de-aportes" className="flex flex-col gap-4 rounded-lg border border-system-200 bg-white p-5 shadow-sm">
        <div>
          <h2 id="mapa-de-aportes" className="text-base font-extrabold text-system-900">
            {T.vacioTitulo}
          </h2>
          <p className="mt-1 text-13 text-system-600">{T.vacioTexto}</p>
        </div>
        {datos.intereses.length > 0 && (
          <div className="max-md:hidden">
            <GrafoDeIntereses intereses={datos.intereses} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href="/explorar" variant="primary" size="sm">
            {T.vacioCta}
          </ButtonLink>
          <p className="text-12 text-system-600">{T.vacioPie}</p>
        </div>
      </section>
    );
  }

  const subActual = geo.subtematicas.find((sub) => sub.clave === sel.sub);
  const aporteActual = campanaActual?.aportes.find((aporte) => aporte.id === sel.aporte);
  const campanasDelListado = campanaActual ? [campanaActual] : subActual
    ? datos.campanas.filter((c) => subActual.campanas.includes(c.id)) : sel.tematica != null
      ? datos.campanas.filter((c) => c.tematica === sel.tematica)
      : datos.campanas;

  return (<>
    <section
      aria-labelledby="mapa-de-aportes"
      onKeyDown={alPulsarTecla}
      className="flex flex-col gap-4 rounded-lg border border-system-200 bg-white p-5 shadow-sm max-md:p-4"
    >
      <div>
        <h2 ref={tituloDelMapa} tabIndex={-1} id="mapa-de-aportes" className="text-base font-extrabold text-system-900 focus:outline-none">
          {T.titulo}
        </h2>
        <p className="mt-0.5 text-13 text-system-600">{todos.length} {todos.length === 1 ? "aporte" : "aportes"} en {datos.campanas.length} {datos.campanas.length === 1 ? "campaña" : "campañas"} · {datos.tematicas.length} {datos.tematicas.length === 1 ? "temática" : "temáticas"}</p>
      </div>

      <LeyendaDelMapa />

      {datos.campanas.length > 0 && <div className="min-w-0">
        <div className="relative min-w-0 max-md:hidden">
          <RutaDelMapa geo={geo} sel={sel} datos={datos} />
          <Grafo datos={datos} geo={geo} sel={sel} elegir={elegir} />
          <details className="mt-2 text-12 text-system-600">
            <summary className="cursor-pointer">Cómo navegar</summary>
            <p className="mt-1">Selecciona una temática o campaña para filtrar el listado. {T.regresoDesdeNodos}</p>
          </details>
          {(sel.tematica ? (geo.ocultasAlAcercarse[sel.tematica] ?? 0) > 0 : geo.campanasOcultas > 0) && <p className="mt-2 text-12 text-system-600">Algunos nodos no caben en el dibujo; todos los aportes coincidentes siguen disponibles en el listado.</p>}
        </div>
        <NavegacionMovil datos={datos} geo={geo} sel={sel} elegir={elegir} />
      </div>}
      {aporteActual && campanaActual && <DetalleDelPunto aporte={aporteActual} campana={campanaActual} />}
    </section>
    <ResultadosDelMapa
        key={JSON.stringify([sel.tematica, sel.sub, sel.campana])}
        campanas={campanasDelListado}
        nombre={[sel.tematica, subActual ? nombreDeSub(subActual) : null, campanaActual?.nombre].filter(Boolean).join(" › ") || undefined}
      />
  </>);
}
