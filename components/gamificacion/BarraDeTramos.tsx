"use client";

// Barra de tramos de la tarjeta de rango de Inicio (components/gamificacion/RangoCompacto.tsx). Un tramo por
// requisito del rango siguiente, con los colores de las barras del Resumen (BarraConRayado): cumplidos con el color de
// avance y los que faltan rayados con el color al que llegaría la barra. Sin naranja: en el módulo es de la racha.
//
// Movimiento (2026-12-03, opción B aprobada por el responsable): los cumplidos se llenan al cargar (clase
// `tramo-llena`, globals.css) y las rayas del tramo siguiente avanzan lento (unos 3.4 px/s) durante 5 s y se detienen.
// Vuelven a moverse cuando el puntero pasa por la tarjeta, cuando recibe el foco y cada vez que entra en pantalla.
// Así invita a llenarla sin moverse siempre (WCAG 2.2.2: nada se mueve solo más de 5 s). Con movimiento reducido,
// nada se mueve.

import { useEffect, useRef } from "react";
import { colorDeAvance } from "@/lib/gamificacion/color-de-avance";

/** Distancia horizontal en que se repite el rayado de 135° con periodo de 6 px (6 / cos 45°): el ciclo no salta. */
const PERIODO_DEL_RAYADO = 6 / Math.SQRT1_2;
const DURACION_DEL_CICLO = 2500;
const CICLOS = 2;
const LLENADO_MS = 400;
const ESCALON_MS = 60;

export default function BarraDeTramos({ pasos, etiqueta }: { pasos: boolean[]; etiqueta: string }) {
  const siguienteRef = useRef<HTMLSpanElement>(null);
  const cumplidos = pasos.filter(Boolean).length;
  const indiceDelSiguiente = pasos.findIndex((p) => !p);
  const color = colorDeAvance(cumplidos / Math.max(1, pasos.length));
  const colorDelRayado = colorDeAvance((cumplidos + 1) / Math.max(1, pasos.length));

  useEffect(() => {
    const tramo = siguienteRef.current;
    if (!tramo || typeof tramo.animate !== "function") return;
    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animacion: Animation | null = null;
    let primera = true;

    const mover = () => {
      if (sinMovimiento.matches || animacion?.playState === "running") return;
      animacion = tramo.animate([{ backgroundPosition: "0 0" }, { backgroundPosition: `${PERIODO_DEL_RAYADO}px 0` }], {
        duration: DURACION_DEL_CICLO,
        iterations: CICLOS,
        easing: "linear",
        // La primera vez espera a que se llenen los tramos cumplidos.
        delay: primera ? LLENADO_MS + cumplidos * ESCALON_MS : 0,
      });
      primera = false;
    };

    const tarjeta = tramo.closest("section") ?? tramo;
    const observador = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) mover();
    });
    observador.observe(tramo);
    tarjeta.addEventListener("pointerenter", mover);
    tarjeta.addEventListener("focusin", mover);
    return () => {
      observador.disconnect();
      tarjeta.removeEventListener("pointerenter", mover);
      tarjeta.removeEventListener("focusin", mover);
      animacion?.cancel();
    };
  }, [cumplidos]);

  return (
    <div role="img" aria-label={etiqueta} className="flex max-w-[540px] gap-1">
      {pasos.map((cumplido, i) =>
        cumplido ? (
          <span
            key={i}
            className="tramo-llena h-3 flex-1 rounded-sm"
            style={{ background: color, ["--i" as string]: i }}
          />
        ) : (
          <span
            key={i}
            ref={i === indiceDelSiguiente ? siguienteRef : undefined}
            className="h-3 flex-1 rounded-sm"
            style={{
              backgroundImage: `repeating-linear-gradient(135deg, ${colorDelRayado} 0 3px, color-mix(in srgb, ${colorDelRayado} 30%, transparent) 3px 6px)`,
            }}
          />
        ),
      )}
    </div>
  );
}
