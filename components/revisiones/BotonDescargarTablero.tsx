"use client";

// Descarga el tablero del revisor como un libro XLSX con una hoja por estadística.

import { useState } from "react";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import {
  crearLibroDelTableroDelRevisor,
  type DatosParaExportarTableroDelRevisor,
} from "@/lib/revisiones/exportar-tablero";

export default function BotonDescargarTablero(props: DatosParaExportarTableroDelRevisor) {
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState(false);

  async function descargar() {
    setDescargando(true);
    setError(false);
    try {
      const xlsx = await import("@e965/xlsx");
      const libro = crearLibroDelTableroDelRevisor(xlsx, props);
      xlsx.writeFileXLSX(libro, `tablero-revisor-${hoyEnTepic()}.xlsx`);
    } catch {
      setError(true);
    } finally {
      setDescargando(false);
    }
  }

  return (
    <div className="shrink-0 text-right">
      <button
        type="button"
        onClick={() => void descargar()}
        disabled={descargando}
        className="inline-flex min-h-10 items-center gap-2 rounded-pill border border-system-300 bg-white px-4 py-2 text-[13px] font-semibold text-brand-700 hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4" />
        </svg>
        {descargando ? "Preparando descarga…" : "Descargar tablero"}
      </button>
      {error && <p role="alert" className="mt-1 max-w-52 text-[12px] text-error-700">No se pudo descargar el tablero. Intenta de nuevo.</p>}
    </div>
  );
}
