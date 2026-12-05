"use client";

// Movimiento de las rayas de «lo que falta» en las barras de avance (2026-12-03, opción B aprobada por el
// responsable): avanzan lento (unos 3.4 px/s) durante unos 5 s y se detienen. Vuelven a moverse cuando el puntero pasa
// por el contenedor (`contenedor`, el más cercano que coincida), cuando recibe el foco y cada vez que la barra entra en
// pantalla. Así invitan a llenarla sin moverse siempre (WCAG 2.2.2: nada se mueve solo más de 5 s). Con movimiento
// reducido, nada se mueve. Lo usa BarraDeTramos (Inicio); la barra con rayado del Resumen se retiró el 2026-12-05 con sus secciones.

import { useEffect, type RefObject } from "react";

/** Distancia horizontal en que se repite el rayado de 135° con periodo de 6 px (6 / cos 45°): el ciclo no salta. */
const PERIODO_DEL_RAYADO = 6 / Math.SQRT1_2;
const DURACION_DEL_CICLO = 2500;
const CICLOS = 2;

export function useRayasQueRespiran(
  ref: RefObject<HTMLElement | null>,
  { contenedor, retrasoInicial }: { contenedor: string; retrasoInicial: number },
) {
  useEffect(() => {
    const rayas = ref.current;
    if (!rayas || typeof rayas.animate !== "function") return;
    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animacion: Animation | null = null;
    let primera = true;

    const mover = () => {
      if (sinMovimiento.matches || animacion?.playState === "running") return;
      animacion = rayas.animate([{ backgroundPosition: "0 0" }, { backgroundPosition: `${PERIODO_DEL_RAYADO}px 0` }], {
        duration: DURACION_DEL_CICLO,
        iterations: CICLOS,
        easing: "linear",
        // La primera vez espera a que se llene lo hecho.
        delay: primera ? retrasoInicial : 0,
      });
      primera = false;
    };

    const caja = rayas.closest(contenedor) ?? rayas;
    const observador = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) mover();
    });
    observador.observe(rayas);
    caja.addEventListener("pointerenter", mover);
    caja.addEventListener("focusin", mover);
    return () => {
      observador.disconnect();
      caja.removeEventListener("pointerenter", mover);
      caja.removeEventListener("focusin", mover);
      animacion?.cancel();
    };
  }, [ref, contenedor, retrasoInicial]);
}
