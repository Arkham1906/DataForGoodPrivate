"use client";

// Reto del día en el menú lateral (2026-12-15, pedido del responsable): sustituye en escritorio al contador flotante
// (ChipDelReto, que queda solo en teléfono). Va con el potenciador y la semana de bienvenida, con su mismo patrón: lo
// que queda del reto y cuántas misiones lleva completadas. «Ver misiones» abre el panel de las misiones (MisionesDelReto) junto al
// menú, que se cierra con Esc, con «Cerrar» o al tocar fuera. Solo con un reto en curso.

import { useEffect, useRef, useState } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import MisionesDelReto from "./MisionesDelReto";
import { useEsEscritorio } from "./useEsEscritorio";
import { useReto } from "./useReto";

const T = TEXTOS.reto;
const MARGEN = 8;

export default function RetoDelMenu() {
  return useEsEscritorio() ? <TarjetaDelMenu /> : null;
}

function TarjetaDelMenu() {
  const { reto, segundos } = useReto();
  const [abierto, setAbierto] = useState(false);
  const [panel, setPanel] = useState<{ left: number; top: number; maxHeight: number } | null>(null);
  const caja = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const visible = reto?.estado === "en_curso" && segundos !== null;

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      const destino = e.target as Node;
      if (!caja.current?.contains(destino) && !document.querySelector("[data-reto-panel]")?.contains(destino)) setAbierto(false);
    };
    const cerrar = () => setAbierto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", esc);
    window.addEventListener("resize", cerrar);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("resize", cerrar);
    };
  }, [abierto]);

  if (!visible || !reto || segundos === null) return null;
  const reloj = T.reloj(segundos);
  const apurado = segundos <= 5 * 60;

  function alternar() {
    if (abierto) return setAbierto(false);
    const menu = caja.current?.closest("aside")?.getBoundingClientRect();
    const frente = boton.current?.getBoundingClientRect();
    if (!menu || !frente) return;
    const top = Math.max(MARGEN, Math.min(frente.top, window.innerHeight - 220));
    setPanel({ left: menu.right + MARGEN, top, maxHeight: Math.min(512, window.innerHeight - top - MARGEN) });
    setAbierto(true);
  }

  return (
    <section
      ref={caja}
      aria-labelledby="reto-del-menu"
      className="mt-4 rounded-lg border border-system-200 bg-brand-50 p-3 max-md:hidden"
    >
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-brand-700">
          <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="13" r="7.5" />
            <path d="M12 9.5V13l2.5 1.5M9.5 3h5" />
          </svg>
        </span>
        <div>
          <h2 id="reto-del-menu" className="text-12 font-bold text-brand-800">
            {T.menu.titulo}
          </h2>
          <p
            role="timer"
            aria-label={T.chip.restante(reloj)}
            className={`font-mono text-20 font-extrabold leading-tight ${apurado ? "text-error-700" : "text-system-900"}`}
          >
            {reloj}
          </p>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="text-12 font-semibold text-brand-800">{T.menu.completadas(reto.cumplidos)}</p>
        <button
          ref={boton}
          type="button"
          onClick={alternar}
          aria-expanded={abierto}
          aria-label={T.chip.abrir}
          className="min-h-9 rounded-pill px-3 text-12 font-bold text-brand-700 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          {abierto ? T.menu.ocultarMisiones : T.menu.verMisiones}
        </button>
      </div>
      {abierto && panel && (
        <div
          data-reto-panel
          role="region"
          aria-label={T.chip.panelTitulo}
          className="fixed z-[55] w-[min(420px,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-system-200 bg-white p-4 shadow-xl"
          style={panel}
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-14 font-extrabold text-system-900">{T.chip.panelTitulo}</p>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="min-h-9 rounded-pill px-3 text-12 font-bold text-system-700 hover:bg-system-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              {T.menu.cerrar}
            </button>
          </div>
          <MisionesDelReto pasos={reto.pasos} />
        </div>
      )}
    </section>
  );
}
