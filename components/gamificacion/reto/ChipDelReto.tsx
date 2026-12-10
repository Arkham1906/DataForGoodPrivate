"use client";

// Chip del Reto del día (2026-12-04; lienzo «6. Reto del día»): mientras el reloj corre, una pastilla fija abajo al centro
// con el reloj y cuántas misiones lleva («Reto del día 3:42:10 · 4 misiones», v2 del 2026-12-06). Al tocarla abre la misión
// de ahora y la siguiente, con el enlace a aportar. Va una sola vez en ShellDeUsuario. Fuera de un reto en curso no pinta nada.

import { useEffect, useRef, useState } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import MisionesDelReto from "./MisionesDelReto";
import { EVENTO_TARJETA_VISIBLE, useReto } from "./useReto";

const T = TEXTOS.reto;

export default function ChipDelReto() {
  const { reto, segundos } = useReto();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const [conTarjeta, setConTarjeta] = useState(false);

  useEffect(() => {
    const cambiar = (e: Event) => setConTarjeta((e as CustomEvent<boolean>).detail);
    window.addEventListener(EVENTO_TARJETA_VISIBLE, cambiar);
    return () => window.removeEventListener(EVENTO_TARJETA_VISIBLE, cambiar);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node))
        setAbierto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [abierto]);

  if (!reto || reto.estado !== "en_curso" || segundos === null || conTarjeta) return null;
  const reloj = T.reloj(segundos);
  const apurado = segundos <= 5 * 60;

  return (
    <div
      ref={caja}
      className="fixed bottom-4 left-1/2 z-[55] flex w-[calc(100vw-2rem)] max-w-[420px] -translate-x-1/2 flex-col items-center gap-2"
      data-reto-chip
    >
      {abierto && (
        <section
          aria-label={T.chip.panelTitulo}
          className="max-h-[min(70vh,32rem)] w-full overflow-y-auto rounded-2xl border border-system-200 bg-white p-4 shadow-xl"
        >
          <p className="mb-3 text-[14px] font-extrabold text-system-900">
            {T.chip.panelTitulo}
          </p>
          <MisionesDelReto pasos={reto.pasos} />
        </section>
      )}
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-label={`${T.chip.abrir}. ${T.chip.restante(reloj)}`}
        className="flex max-w-full items-center gap-2.5 rounded-pill bg-brand-950 px-4 py-2.5 text-white shadow-lg transition-transform duration-150 ease-salida active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 motion-reduce:transition-none"
      >
        <span className="text-[13px] font-bold">{T.chip.etiqueta}</span>
        <span
          className={`font-mono text-[15px] font-extrabold tabular-nums ${apurado ? "text-warning-300" : "text-white"}`}
          aria-hidden="true"
        >
          {reloj}
        </span>
        <span className="text-[12.5px] text-brand-200">
          {T.chip.paso(reto.cumplidos)}
        </span>
      </button>
    </div>
  );
}
