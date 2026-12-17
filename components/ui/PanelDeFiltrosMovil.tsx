"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import Button from "./Button";
import BotonDeIcono from "./BotonDeIcono";

export default function PanelDeFiltrosMovil({ titulo, abierto, alternar, aplicar, children }: {
  titulo: string;
  abierto: boolean;
  alternar: () => void;
  aplicar: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const contenedor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    function cerrarAlSalir(evento: PointerEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) alternar();
    }
    document.addEventListener("pointerdown", cerrarAlSalir);
    return () => document.removeEventListener("pointerdown", cerrarAlSalir);
  }, [abierto, alternar]);
  return (
    <div ref={contenedor} className="shrink-0 md:hidden" onKeyDown={(evento) => {
      if (evento.key === "Escape" && abierto) {
        evento.stopPropagation();
        alternar();
        contenedor.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    }}>
      <BotonDeIcono
        etiqueta={abierto ? "Cerrar filtros" : "Abrir filtros"}
        aria-expanded={abierto}
        aria-controls={id}
        onClick={alternar}
        className={abierto ? "!border-brand-600 !bg-brand-50 !text-brand-600" : ""}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
          <path d="M4 7h9m4 0h3M4 17h3m4 0h9M13 5v4M7 15v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </BotonDeIcono>
      <section id={id} aria-label={titulo} hidden={!abierto} className="absolute inset-x-0 top-full z-30 mt-2 max-h-[70dvh] overflow-y-auto rounded-lg border border-system-200 bg-white p-4 shadow-lg">
        <h2 className="mb-3 text-sm font-bold text-system-900">{titulo}</h2>
        <div className="flex flex-col gap-2.5">{children}</div>
        <Button type="button" variant="primary" onClick={aplicar} className="mt-4 w-full">
          Filtrar
        </Button>
      </section>
    </div>
  );
}
