"use client";

// Chip «🎉 N celebraciones» de la barra superior (2026-12-06; lienzo «11. Celebraciones en espera», aprobado). Sale
// solo cuando hay celebraciones guardadas porque la persona está en una pantalla de concentración (aportar, crear
// campaña, revisar un aporte). Al pulsarlo, la cola se muestra ahí mismo («Paso 1 de N»); al terminar, el chip se va.
// Sin animación. En el teléfono queda solo 🎉 con el contador; la etiqueta al pasar el cursor la pone
// ui/EtiquetasEmergentes con el aria-label, como en los demás controles de la barra.

import { useSyncExternalStore } from "react";
import {
  leerEspera,
  leerEsperaEnServidor,
  liberarCelebraciones,
  suscribirEspera,
} from "@/lib/gamificacion/celebraciones-en-espera";
import { TEXTOS } from "@/lib/gamificacion/textos";

const T = TEXTOS.celebracionesEnEspera;

export default function ChipDeCelebraciones() {
  const { cantidad, nombres } = useSyncExternalStore(suscribirEspera, leerEspera, leerEsperaEnServidor);
  if (cantidad === 0) return null;

  return (
    <button
      type="button"
      onClick={liberarCelebraciones}
      aria-label={T.etiqueta(nombres)}
      className="relative flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-warning-300 bg-warning-50 px-3 text-[13px] font-extrabold text-warning-900 transition-colors hover:bg-warning-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 max-md:w-9 max-md:justify-center max-md:px-0"
    >
      <span aria-hidden="true" className="text-[15px] leading-none">🎉</span>
      <span aria-hidden="true" className="max-md:hidden">{T.texto(cantidad)}</span>
      <span
        aria-hidden="true"
        className="absolute -right-0.5 -top-0.5 hidden h-4 min-w-4 items-center justify-center rounded-full bg-warning-700 px-1 text-[10px] font-bold text-white max-md:flex"
      >
        {cantidad > 99 ? "99+" : cantidad}
      </span>
    </button>
  );
}
