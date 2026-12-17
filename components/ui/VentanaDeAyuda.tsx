"use client";

// Botón de información que abre una ventana (2026-12-09, pedido del responsable): sustituye a la burbuja del ⓘ y al
// cuadro que se desplegaba bajo la franja cuando la explicación necesita espacio (secciones, tablas y ejemplos; las
// partes están en ./partes-de-ayuda.tsx). El botón es el de «Cómo se calcula» de Historial de EXP; la ventana es la de
// toda la app (ui/VentanaDeConfirmacion), con un solo botón. Desde el 2026-12-10 es la única ayuda: reemplaza también la
// burbuja de los ⓘ junto a un título o un dato (`soloIcono`).

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import type { TamanoDeVentana } from "@/components/ui/ventana-emergente";

export default function VentanaDeAyuda({
  texto,
  titulo,
  cerrar = "Entendido",
  soloIconoEnMovil = false,
  soloIcono = false,
  tono = "normal",
  tamano = "normal",
  className = "",
  children,
}: {
  /** Lo que dice el botón: «Cómo funciona», «Cómo se calcula»… No hace falta con `soloIcono`. */
  texto?: string;
  /** Título de la ventana; también es lo que lee el lector de pantalla en el botón. */
  titulo: string;
  cerrar?: string;
  /** Donde no cabe el texto en pantallas chicas queda solo el ícono. */
  soloIconoEnMovil?: boolean;
  /** Solo el ⓘ, del tamaño del texto que acompaña. */
  soloIcono?: boolean;
  /** "claro" es para fondos oscuros (los encabezados índigo). */
  tono?: "normal" | "claro";
  /** Ancho de la ventana: "amplia" para tablas. */
  tamano?: TamanoDeVentana;
  className?: string;
  children: ReactNode;
}) {
  const [abierta, setAbierta] = useState(false);
  // La ventana se crea al abrirla por primera vez y va al final del documento: el botón puede estar donde sea.
  const [creada, setCreada] = useState(false);
  const color =
    tono === "claro"
      ? "text-brand-200 hover:bg-brand-800 hover:text-white focus-visible:outline-white"
      : soloIcono
        ? "text-system-600 hover:bg-system-100 hover:text-system-900 focus-visible:outline-brand-600"
        : "text-brand-700 hover:bg-brand-50 focus-visible:outline-brand-600";
  const forma = soloIcono ? "-my-1.5 h-7 w-7" : "-my-2 min-h-11 min-w-11 gap-1.5 px-2 text-13 font-bold";
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={titulo}
        onClick={() => {
          setCreada(true);
          setAbierta(true);
        }}
        className={`inline-flex shrink-0 items-center justify-center rounded-pill transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${forma} ${color} ${className}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" />
        </svg>
        {!soloIcono && <span className={soloIconoEnMovil ? "max-sm:hidden" : undefined}>{texto}</span>}
      </button>
      {creada &&
        createPortal(
          // Esc cierra solo esta ventana: que no llegue a lo que esté abierto detrás (la tarjeta del potenciador).
          <div onKeyDown={(e) => e.key === "Escape" && e.stopPropagation()}>
            <VentanaDeConfirmacion
              abierto={abierta}
              titulo={titulo}
              textoConfirmar={cerrar}
              textoOcupado={cerrar}
              ocultarCancelar
              tamano={tamano}
              onCancelar={() => setAbierta(false)}
              onConfirmar={() => setAbierta(false)}
            >
              {children}
            </VentanaDeConfirmacion>
          </div>,
          document.body,
        )}
    </>
  );
}
