"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClasses } from "./Button";
import IndicadorDeCarga from "./IndicadorDeCarga";

export default function DescargarReporte({ onDescargar, className = "" }: {
  onDescargar: (formato: "pdf" | "excel") => Promise<void>;
  className?: string;
}) {
  const selector = useRef<HTMLDetailsElement>(null);
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    function cerrarAlSalir(evento: PointerEvent) {
      const detalle = selector.current;
      if (detalle?.open && evento.target instanceof Node && !detalle.contains(evento.target)) {
        detalle.removeAttribute("open");
      }
    }

    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape" && selector.current?.open) {
        selector.current.removeAttribute("open");
      }
    }

    document.addEventListener("pointerdown", cerrarAlSalir);
    document.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.removeEventListener("pointerdown", cerrarAlSalir);
      document.removeEventListener("keydown", cerrarConEscape);
    };
  }, []);

  async function descargar(formato: "pdf" | "excel") {
    if (descargando) return;
    selector.current?.removeAttribute("open");
    setDescargando(true);
    setError(false);
    try {
      await onDescargar(formato);
    } catch {
      setError(true);
    } finally {
      setDescargando(false);
    }
  }

  return (
    <div className={`shrink-0 text-right ${className}`}>
      <details ref={selector} className="relative">
        <summary
          onClick={(evento) => { if (descargando) evento.preventDefault(); }}
          aria-disabled={descargando}
          aria-busy={descargando || undefined}
          className={buttonClasses("secondary", "sm", "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}
        >
          {descargando ? <IndicadorDeCarga /> : <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4" />
          </svg>}
          <span aria-live="polite">{descargando ? "Preparando descarga…" : "Descargar reporte"}</span>
        </summary>
        <div className="absolute right-0 z-30 mt-2 w-64 max-w-[85vw] rounded-lg border border-system-200 bg-white p-2 text-left shadow-lg">
          <p className="px-3 py-2 text-12 text-system-600">Elige el formato del reporte</p>
          <button type="button" disabled={descargando} onClick={() => void descargar("pdf")} className="block w-full rounded-md px-3 py-2 text-left text-13 text-system-900 hover:bg-system-100 focus-visible:outline-2 focus-visible:outline-brand-600">
            <strong className="block">PDF</strong>Métricas y gráficas del tablero
          </button>
          <button type="button" disabled={descargando} onClick={() => void descargar("excel")} className="block w-full rounded-md px-3 py-2 text-left text-13 text-system-900 hover:bg-system-100 focus-visible:outline-2 focus-visible:outline-brand-600">
            <strong className="block">Excel</strong>Datos en hojas de cálculo
          </button>
        </div>
      </details>
      {error && <p role="alert" className="mt-1 max-w-64 text-12 text-error-700">No se pudo descargar el reporte. Intenta de nuevo.</p>}
    </div>
  );
}
