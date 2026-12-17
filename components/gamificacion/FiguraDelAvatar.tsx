"use client";

// Figura del avatar de gamificación (2026-11-29): apila las capas de la figura (cuerpo, piel, rostro, peinado y lo que
// lleva puesto) a un ángulo dado. Cada hoja de frente trae los 7 ángulos en fila (-90 a 90°, 600x800 cada uno) y se
// recorta con background-position; la vista de espalda es una sola imagen a 180°. La compañía va aparte, de frente y sin
// girar. Las imágenes salen de /api/avatar/capas/ (solo las que la persona ya puede ver). Hasta que llegan todas las
// capas no se pinta nada (sin figuras a medias); al cambiar la apariencia se ve la
// figura anterior, entera, hasta que la nueva está completa. Texto en TEXTOS.avatar.
// Sirve para la pantalla de Avatar (con giro) y para la celebración de evolución (figuras fijas).

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { CORRIMIENTO_DE_LA_VISTA_AMPLIA, ESCALA_DE_LA_VISTA_AMPLIA, lugarDeLaCompania, lugarEnLaVistaAmplia } from "@/lib/gamificacion/avatar-compania";
import {
  ANGULOS,
  COLOR_DE_PELO_POR_DEFECTO,
  TIPOS_DE_CAPA_CON_PELO,
  capasDeLaFigura,
  companiaEnElHombro,
  type Apariencia,
  type CapasDelManifiesto,
} from "@/lib/gamificacion/avatar-figura";

export type VistaDeLaFigura = "frente" | "espalda";

const urlDeCapa = (relativa: string, huella: string, color?: string, tunica?: string, capa?: string) =>
  `${BASE_PATH}/api/avatar/capas/${relativa}?v=${encodeURIComponent(huella)}${color ? `&c=${encodeURIComponent(color)}` : ""}${tunica ? `&t=${encodeURIComponent(tunica)}` : ""}${capa ? `&k=${encodeURIComponent(capa)}` : ""}`;

/** Tamaño y lugar de la compañía (tabla compartida con la figura que arma el servidor para el perfil de otra persona). */
function estiloDeLaCompania(clave: string | null | undefined, amplia = false) {
  const { ancho, izquierda, abajo } = amplia ? lugarEnLaVistaAmplia(clave) : lugarDeLaCompania(clave);
  return { width: `${ancho}%`, left: `${izquierda}%`, bottom: `${abajo}%` };
}

type Capa = { clave: string; url: string };

/** Lo que hay que pintar para una apariencia: las capas de la figura y la imagen de la compañía. */
function capasDe(apariencia: Apariencia, etapa: number, vista: VistaDeLaFigura, capas: CapasDelManifiesto, huella: string, contenta = false) {
  const figura: Capa[] = [];
  for (const clave of capasDeLaFigura(apariencia, etapa, vista)) {
    const relativa = capas[clave]?.[vista];
    // Pelo y vello (peinado, pelobajo, bigote, barba) vienen en gris y el servidor los tiñe con este color.
    const color = TIPOS_DE_CAPA_CON_PELO.has(clave.split("/")[0]) ? (apariencia.colorPelo ?? COLOR_DE_PELO_POR_DEFECTO) : undefined;
    // La capa de etapa lleva los colores de túnica y de capa (los tiñe el servidor con sus máscaras).
    const deEtapa = clave.startsWith("etapa/");
    const tunica = deEtapa ? (apariencia.colorTunica ?? undefined) : undefined;
    const capaDeColor = deEtapa ? (apariencia.colorCapa ?? undefined) : undefined;
    if (relativa) figura.push({ clave, url: urlDeCapa(relativa, huella, color, tunica, capaDeColor) });
  }
  // El ave en el hombro ya va en la figura: no se dibuja también al lado.
  const deLaMascota = apariencia.compania && !companiaEnElHombro(apariencia) ? capas[`mascota/${apariencia.compania}`] : undefined;
  const mascota = (contenta && deLaMascota?.contenta) || deLaMascota?.reposo;
  return { figura, compania: mascota ? urlDeCapa(mascota, huella) : null };
}

/** Cuántas capas hay que tener para dibujar todos los ángulos de una apariencia (para precargar): las de frente y de espalda. */
export function urlsDeLaFigura(apariencia: Apariencia, etapa: number, capas: CapasDelManifiesto, huella: string): string[] {
  const urls: string[] = [];
  for (const vista of ["frente", "espalda"] as const) {
    const { figura, compania } = capasDe(apariencia, etapa, vista, capas, huella);
    urls.push(...figura.map((c) => c.url));
    if (compania && !urls.includes(compania)) urls.push(compania);
  }
  return urls;
}

type Estado = { listas: ReadonlySet<string>; completa: boolean };
type Accion = { tipo: "lista"; url: string } | { tipo: "completa" };

function reducir(estado: Estado, accion: Accion): Estado {
  if (accion.tipo === "completa") return estado.completa ? estado : { ...estado, completa: true };
  if (estado.listas.has(accion.url)) return estado;
  return { ...estado, listas: new Set(estado.listas).add(accion.url) };
}

export default function FiguraDelAvatar({
  apariencia,
  etapa,
  capas,
  huella,
  angulo = 0,
  vista = "frente",
  conCompania = true,
  companiaContenta = false,
  etiqueta,
  alListaLaFigura,
  textoAlRedibujar,
  amplia = false,
  className = "",
}: {
  apariencia: Apariencia;
  etapa: number;
  capas: CapasDelManifiesto;
  huella: string;
  /** Uno de ANGULOS (-90 a 90). Solo cuenta de frente. */
  angulo?: number;
  vista?: VistaDeLaFigura;
  conCompania?: boolean;
  /** La compañía en su estado «contenta» (al guardar, 2026-12-03); si no tiene esa imagen, la de reposo. */
  companiaContenta?: boolean;
  /** Texto para lectores de pantalla. Sin él, la figura es decorativa. */
  etiqueta?: string;
  /** Avisa una vez, cuando ya llegaron todas las capas de la figura (para activar el giro). */
  alListaLaFigura?: () => void;
  /**
   * Con él, mientras llegan las capas de una figura nueva (otro color de pelo, otra túnica, otro objeto), la anterior se
   * atenúa y aparece este texto con un indicador. Sin él (miniaturas, celebraciones) solo se ve la figura anterior.
   */
  textoAlRedibujar?: string;
  /** Vista amplia (pantalla «Avatar»): la figura se aleja y se corre a la derecha y la compañía va en el hueco de la izquierda. */
  amplia?: boolean;
  className?: string;
}) {
  const [estado, despachar] = useReducer(reducir, { listas: new Set<string>(), completa: false });
  const { figura, compania } = useMemo(
    () => capasDe(apariencia, etapa, vista, capas, huella, companiaContenta),
    [apariencia, etapa, vista, capas, huella, companiaContenta],
  );
  const faltan = figura.filter((c) => !estado.listas.has(c.url));
  const pedidas = useRef(new Set<string>());

  // Cada imagen se pide una vez; una que falla cuenta como lista para no dejar la figura esperando para siempre.
  useEffect(() => {
    const pendientes = [...figura.map((c) => c.url), ...(compania && conCompania ? [compania] : [])].filter((u) => !pedidas.current.has(u));
    for (const url of pendientes) {
      pedidas.current.add(url);
      const imagen = new Image();
      const listo = () => despachar({ tipo: "lista", url });
      imagen.onload = listo;
      imagen.onerror = listo;
      imagen.src = url;
    }
  }, [figura, compania, conCompania]);

  const terminada = faltan.length === 0 && figura.length > 0;
  // Última figura completa: mientras llegan las capas de una nueva (otro cuerpo, otra piel, otro objeto) se sigue viendo
  // esta, entera, en vez de quitar capas y dejar una figura a medias (2026-12-03). Se ajusta durante el render, como
  // recomienda React para estado que se deriva de las props.
  //
  // Fundido (2026-12-03): cuando una figura completa reemplaza a otra distinta, la anterior queda encima y se desvanece
  // en 150 ms (`saliente`, clase avatar-fundido). Cambiar de ángulo no es otra figura: no hay fundido.
  const [mostrada, setMostrada] = useState<Capa[]>([]);
  const [saliente, setSaliente] = useState<{ capas: Capa[]; vez: number } | null>(null);
  if (terminada && mostrada !== figura) {
    const distinta = mostrada.length > 0 && mostrada.map((c) => c.url).join("|") !== figura.map((c) => c.url).join("|");
    if (distinta) setSaliente({ capas: mostrada, vez: (saliente?.vez ?? 0) + 1 });
    setMostrada(figura);
  }
  // La compañía tampoco desaparece mientras llega su otra imagen (reposo ↔ contenta): se ve la última que llegó.
  const [companiaVista, setCompaniaVista] = useState<string | null>(null);
  const companiaLista = compania && estado.listas.has(compania) ? compania : null;
  if (companiaLista && companiaVista !== companiaLista) setCompaniaVista(companiaLista);
  if (!compania && companiaVista) setCompaniaVista(null);
  const avisada = useRef(false);
  useEffect(() => {
    if (terminada && !estado.completa) despachar({ tipo: "completa" });
  }, [terminada, estado.completa]);
  useEffect(() => {
    if (estado.completa && !avisada.current) {
      avisada.current = true;
      alListaLaFigura?.();
    }
  }, [estado.completa, alListaLaFigura]);

  // Redibujando: ya hubo una figura completa y la nueva aún no llega. El aviso espera 200 ms para no parpadear cuando las
  // capas ya están en caché.
  const redibujando = !!textoAlRedibujar && !terminada && mostrada.length > 0;
  const [esperaCumplida, setEsperaCumplida] = useState(false);
  if (!redibujando && esperaCumplida) setEsperaCumplida(false);
  useEffect(() => {
    if (!redibujando) return;
    const espera = window.setTimeout(() => setEsperaCumplida(true), 200);
    return () => window.clearTimeout(espera);
  }, [redibujando]);
  const avisoVisible = redibujando && esperaCumplida;

  const indice = Math.max(0, ANGULOS.findIndex((a) => a === angulo));
  const accesibilidad = etiqueta ? { role: "img" as const, "aria-label": etiqueta } : { "aria-hidden": true as const };
  // Antes de la primera figura completa no se dibuja nada; después, siempre una figura completa (la nueva o la anterior).
  const visibles = terminada ? figura : mostrada;

  const estilo = (c: Capa) => ({
    backgroundImage: `url(${c.url})`,
    backgroundSize: vista === "frente" ? `${ANGULOS.length * 100}% 100%` : "100% 100%",
    backgroundPosition: vista === "frente" ? `${(indice / (ANGULOS.length - 1)) * 100}% 0` : "0 0",
  });

  return (
    <span {...accesibilidad} data-listo={estado.completa ? "" : undefined} aria-busy={redibujando || undefined} className={`relative block ${className}`}>
      <span
        style={amplia ? { transform: `translateX(${CORRIMIENTO_DE_LA_VISTA_AMPLIA}%) scale(${ESCALA_DE_LA_VISTA_AMPLIA})`, transformOrigin: "50% 100%" } : undefined}
        className={`relative mx-auto block aspect-[3/4] h-full max-w-full transition-opacity duration-150 motion-reduce:transition-none ${avisoVisible ? "opacity-50" : "opacity-100"}`}
      >
        {visibles.map((c) => (
          <span key={c.clave} className="absolute inset-0 bg-no-repeat" style={estilo(c)} />
        ))}
        {saliente && terminada && (
          // La figura anterior, encima, desvaneciéndose. Con movimiento reducido no existe (cambio directo).
          <span key={saliente.vez} className="avatar-fundido absolute inset-0" onAnimationEnd={() => setSaliente(null)}>
            {saliente.capas.map((c) => (
              <span key={c.clave} className="absolute inset-0 bg-no-repeat" style={estilo(c)} />
            ))}
          </span>
        )}
      </span>
      {conCompania && companiaVista && estado.completa && (
        // eslint-disable-next-line @next/next/no-img-element -- imagen privada del servidor, ya optimizada (WebP 400x400)
        <img src={companiaVista} alt="" draggable={false} style={estiloDeLaCompania(apariencia.compania, amplia)} className="pointer-events-none absolute select-none" />
      )}
      {textoAlRedibujar && (
        // Siempre montado para que el lector de pantalla anuncie el cambio; solo se ve mientras se redibuja.
        <span role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {avisoVisible && (
            <span className="inline-flex items-center gap-2 rounded-pill bg-white/90 px-3 py-1.5 text-13 font-semibold text-system-700 shadow-sm">
              <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-system-300 border-t-brand-600 motion-reduce:animate-none" />
              {textoAlRedibujar}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
