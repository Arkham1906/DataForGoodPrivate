"use client";

// Franja con la que abre cada pestaña de «Mi progreso» menos Resumen (2026-12-03; lienzo «5. Criterio común»). Misma
// forma en todas: cifra grande, lo que cuenta, una línea de contexto y «cómo funciona» con su ⓘ. Cambia solo el contenido.
// `ayuda` es una explicación corta (burbuja del ⓘ). Si la explicación es larga (una tabla, por ejemplo), va en
// `detalle`: el botón la abre debajo de la franja, a todo el ancho.

import { useId, useState, type ReactNode } from "react";
import AyudaEmergente from "@/components/ui/AyudaEmergente";

const NUMEROS = new Intl.NumberFormat("es-MX");

export default function FranjaDeLaPestana({
  id,
  cifra,
  etiqueta,
  contexto,
  comoFunciona,
  etiquetaDeLaAyuda,
  ayuda,
  detalle,
}: {
  /** Identifica la franja para el lector de pantalla. */
  id: string;
  cifra: number;
  etiqueta: string;
  contexto?: string;
  /** Texto del botón: «Cómo cuentan», «Cómo se calcula»… */
  comoFunciona: string;
  /** Lo que lee el lector de pantalla en el ⓘ: «Cómo cuentan las misiones». */
  etiquetaDeLaAyuda: string;
  ayuda?: ReactNode;
  detalle?: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const panel = useId();
  return (
    <div>
      <section
        aria-labelledby={id}
        className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-system-200 bg-white px-5 py-3.5 shadow-sm max-md:px-4"
      >
        <h2 id={id} className="flex items-baseline gap-2">
          <span className="font-mono text-[28px] font-extrabold leading-none text-brand-950">{NUMEROS.format(cifra)}</span>
          <span className="text-sm font-bold text-system-900">{etiqueta}</span>
        </h2>
        {contexto && <p className="min-w-[220px] flex-1 text-[13.5px] text-system-700">{contexto}</p>}
        {detalle ? (
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls={panel}
            onClick={() => setAbierto((a) => !a)}
            className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-pill px-2 text-[13px] font-bold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
            {comoFunciona}
          </button>
        ) : ayuda ? (
          <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-bold text-brand-700">
            {comoFunciona}
            <AyudaEmergente etiqueta={etiquetaDeLaAyuda}>{ayuda}</AyudaEmergente>
          </span>
        ) : null}
      </section>
      {detalle && (
        <div id={panel} hidden={!abierto} className="mt-3 rounded-lg border border-system-200 bg-white p-5 shadow-sm max-md:p-4">
          {detalle}
        </div>
      )}
    </div>
  );
}
