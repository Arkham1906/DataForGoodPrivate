"use client";

// Franja con la que abre cada pestaña de «Mi progreso» menos Resumen (2026-12-03; lienzo «5. Criterio común»). Misma
// forma en todas: cifra grande, lo que cuenta, una línea de contexto y «cómo funciona» con su ⓘ. Cambia solo el contenido.
// La explicación (`ayuda`, corta, o `detalle`, con secciones y ejemplos) se abre en una ventana (2026-12-09; antes una
// burbuja o un cuadro bajo la franja).

import type { ReactNode } from "react";
import VentanaDeAyuda from "@/components/ui/VentanaDeAyuda";
import type { TamanoDeVentana } from "@/components/ui/ventana-emergente";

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
  tamanoDeLaAyuda,
}: {
  /** Identifica la franja para el lector de pantalla. */
  id: string;
  cifra: number;
  etiqueta: string;
  contexto?: string;
  /** Texto del botón: «Cómo cuentan», «Cómo se calcula»… */
  comoFunciona: string;
  /** Título de la ventana y nombre del botón para el lector de pantalla: «Cómo cuentan las misiones». */
  etiquetaDeLaAyuda: string;
  ayuda?: ReactNode;
  detalle?: ReactNode;
  /** Ancho de la ventana de ayuda; "amplia" cuando lleva una tabla (Rangos). */
  tamanoDeLaAyuda?: TamanoDeVentana;
}) {
  const contenido = detalle ?? ayuda;
  return (
    <section
      aria-labelledby={id}
      className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-system-200 bg-white px-5 py-3.5 shadow-sm max-md:px-4"
    >
      <h2 id={id} className="flex items-baseline gap-2">
        <span className="font-mono text-28 font-extrabold leading-none text-brand-950">{NUMEROS.format(cifra)}</span>
        <span className="text-sm font-bold text-system-900">{etiqueta}</span>
      </h2>
      {contexto && <p className="min-w-[220px] flex-1 text-13 text-system-700">{contexto}</p>}
      {contenido && (
        <VentanaDeAyuda texto={comoFunciona} titulo={etiquetaDeLaAyuda} tamano={tamanoDeLaAyuda} className="ml-auto">
          {contenido}
        </VentanaDeAyuda>
      )}
    </section>
  );
}
