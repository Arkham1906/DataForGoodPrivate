"use client";

// Botón de información que abre una ventana (2026-12-09, pedido del responsable): sustituye a la burbuja del ⓘ y al
// cuadro que se desplegaba bajo la franja cuando la explicación necesita espacio (secciones, tablas y ejemplos; las
// partes están en ./partes-de-ayuda.tsx). El botón es el de «Cómo se calcula» de Historial de EXP; la ventana es la de
// toda la app (ui/VentanaDeConfirmacion), con un solo botón. Para una frase suelta sigue ui/AyudaEmergente.

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";

export default function VentanaDeAyuda({
  texto,
  titulo,
  cerrar = "Entendido",
  soloIconoEnMovil = false,
  className = "",
  children,
}: {
  /** Lo que dice el botón: «Cómo funciona», «Cómo se calcula»… */
  texto: string;
  /** Título de la ventana; también es lo que lee el lector de pantalla en el botón. */
  titulo: string;
  cerrar?: string;
  /** Donde no cabe el texto en pantallas chicas queda solo el ícono. */
  soloIconoEnMovil?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [abierta, setAbierta] = useState(false);
  // La ventana se crea al abrirla por primera vez y va al final del documento: el botón puede estar donde sea.
  const [creada, setCreada] = useState(false);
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
        className={`-my-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-pill px-2 text-[13px] font-bold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${className}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" />
        </svg>
        <span className={soloIconoEnMovil ? "max-sm:hidden" : undefined}>{texto}</span>
      </button>
      {creada &&
        createPortal(
          <VentanaDeConfirmacion
            abierto={abierta}
            titulo={titulo}
            textoConfirmar={cerrar}
            textoOcupado={cerrar}
            ocultarCancelar
            onCancelar={() => setAbierta(false)}
            onConfirmar={() => setAbierta(false)}
          >
            {children}
          </VentanaDeConfirmacion>,
          document.body,
        )}
    </>
  );
}
