"use client";

// Pestañas que separan una lista por estado (2026-11-28, a pedido del usuario: "como en Mi progreso"). Las usan
// /mis-aportes y /mis-campanas (un estado por pestaña). Mismo aspecto
// que gamificacion/PestanasDeProgreso, pero sin cambiar de ruta: la página guarda la elegida en ?estado= con
// guardarPestanaEnLaUrl() y muestra su lista en el panel (`idPanel`, con role="tabpanel"). Patrón de pestañas de ARIA:
// solo la elegida entra con Tab; flechas, Inicio y Fin mueven y eligen.

import Link from "next/link";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import MarcaDePendientes from "@/components/pendientes/MarcaDePendientes";
import estilos from "./PestanasDeCarpeta.module.css";
import { usePestanaVisible } from "./usePestanaVisible";

// La sombra interna subraya la fila sin provocar desplazamiento vertical.
const CLASE_DE_BARRA_DE_PESTANAS = "mb-4 flex gap-x-5 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-system-200)]";

function claseDePestana(activa: boolean) {
  return `inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-0.5 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
    activa ? "border-brand-600 text-system-900" : "border-transparent text-system-700 hover:text-system-900"
  }`;
}

export type PestanaDeEstado = {
  /** Valor de ?estado= en la URL; también arma el id de la pestaña (`pestana-<clave>`). */
  clave: string;
  titulo: string;
  cantidad?: number;
  avisoPendiente?: boolean;
  aviso?: ReactNode;
  /** Punto opcional para las pantallas que distinguen estados con color. */
  punto?: string;
};

/** El id que lleva cada pestaña: el panel lo usa en aria-labelledby. */
export function idDePestana(clave: string): string {
  return `pestana-${clave}`;
}

/** Escribe la pestaña elegida en la URL sin volver a pedir la página. */
export function guardarPestanaEnLaUrl(clave: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set("estado", clave);
  window.history.replaceState(window.history.state, "", url);
}

export default function PestanasDeEstado({
  pestanas,
  elegida,
  onElegir,
  idPanel,
  etiqueta,
  enlaceFinal,
  apariencia,
}: {
  pestanas: PestanaDeEstado[];
  elegida: string;
  onElegir: (clave: string) => void;
  idPanel: string;
  /** Nombre del grupo para el lector de pantalla. */
  etiqueta: string;
  enlaceFinal?: { href: string; titulo: string };
  apariencia?: "carpeta";
}) {
  const botones = useRef<Record<string, HTMLButtonElement | null>>({});
  const comoCarpetas = apariencia === "carpeta";
  const barra = usePestanaVisible<HTMLDivElement>(comoCarpetas ? elegida : null);
  const claseDeBarra = comoCarpetas
    ? `mb-5 ${estilos.barra}`
    : CLASE_DE_BARRA_DE_PESTANAS;

  function alTeclear(event: KeyboardEvent<HTMLDivElement>) {
    const indice = pestanas.findIndex((p) => p.clave === elegida);
    const ultimo = pestanas.length - 1;
    const destino =
      event.key === "ArrowRight" ? (indice >= ultimo ? 0 : indice + 1)
      : event.key === "ArrowLeft" ? (indice <= 0 ? ultimo : indice - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? ultimo
      : null;
    if (destino === null || pestanas.length === 0) return;
    event.preventDefault();
    const clave = pestanas[destino].clave;
    onElegir(clave);
    botones.current[clave]?.focus();
  }

  const contenido = (
    <>
      <div
        role="tablist"
        aria-label={etiqueta}
        onKeyDown={alTeclear}
        className={comoCarpetas ? estilos.grupo : "flex shrink-0 gap-x-5"}
      >
        {pestanas.map((p) => {
          const activa = p.clave === elegida;
          return (
            <button
              key={p.clave}
              ref={(boton) => {
                botones.current[p.clave] = boton;
              }}
              type="button"
              role="tab"
              id={idDePestana(p.clave)}
              aria-selected={activa}
              aria-controls={idPanel}
              tabIndex={activa ? 0 : -1}
              onClick={() => onElegir(p.clave)}
              data-sin-respuesta
              className={comoCarpetas ? estilos.pestana : claseDePestana(activa)}
            >
              {p.punto && <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${p.punto}`} />}
              <span className={comoCarpetas ? estilos.etiqueta : undefined}>{p.titulo}</span>
              {p.avisoPendiente
                ? <MarcaDePendientes cantidad={p.cantidad} />
                : p.cantidad !== undefined && (
                  <span className={comoCarpetas ? estilos.cantidad : "font-mono text-[12px] text-system-500"}>({p.cantidad})</span>
                )}
              {p.aviso}
            </button>
          );
        })}
      </div>
      {enlaceFinal && (
        <Link href={enlaceFinal.href} className={comoCarpetas ? estilos.pestana : claseDePestana(false)}>
          <span className={comoCarpetas ? estilos.etiqueta : undefined}>{enlaceFinal.titulo}</span>
        </Link>
      )}
    </>
  );

  return (
    <div ref={comoCarpetas ? barra : undefined} className={claseDeBarra}>
      {comoCarpetas ? <div className={estilos.lista}>{contenido}</div> : contenido}
    </div>
  );
}
