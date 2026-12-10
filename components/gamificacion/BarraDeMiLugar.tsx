"use client";

// Tu lugar en la clasificación (2026-12-10, pedido del responsable; RF-GAM-93): dice en qué lugar estás y «Ir a tu
// posición» te lleva a tu renglón, con la misma forma que «Ir a tu rango». Al abrir la tabla centrada baja sola hasta él
// si no se ve. No dice cuánto falta para subir (RF-GAM-93).

import Link from "next/link";
import { useCallback, useEffect } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { ID_DE_MI_LUGAR } from "./mi-lugar";

const T = TEXTOS.lideres;
const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";
const BOTON = `inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-brand-200 bg-brand-50 px-3 text-[13px] font-bold text-brand-800 transition-colors duration-150 hover:bg-brand-100 ${FOCO}`;

function Mira() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </svg>
  );
}

export default function BarraDeMiLugar({
  texto,
  aLaVista,
  alAbrir,
  rutaCentrada,
  rutaDesdeElPrimero,
}: {
  /** En qué lugar estás; null si no apareces en esta tabla. */
  texto: string | null;
  /** Tu renglón está en esta página; si no, el botón lleva a la vista centrada en ti. */
  aLaVista: boolean;
  /** La tabla se abrió sin pedir una página: hay que bajar hasta tu renglón. */
  alAbrir: boolean;
  rutaCentrada: string;
  /** Solo en la vista centrada de quien está muy abajo. */
  rutaDesdeElPrimero: string | null;
}) {
  const ir = useCallback((enfocar: boolean) => {
    const fila = document.getElementById(ID_DE_MI_LUGAR);
    if (!fila) return;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fila.scrollIntoView({ block: "center", behavior: reducido ? "auto" : "smooth" });
    if (enfocar) fila.querySelector("a")?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!alAbrir || !aLaVista) return;
    // Un momento después: Next deja la página arriba al cambiar de categoría.
    const espera = window.setTimeout(() => {
      const caja = document.getElementById(ID_DE_MI_LUGAR)?.getBoundingClientRect();
      if (caja && (caja.top < 0 || caja.bottom > window.innerHeight)) ir(false);
    }, 150);
    return () => window.clearTimeout(espera);
  }, [alAbrir, aLaVista, ir]);

  if (texto === null) return <p className="text-center text-[13px] text-system-700">{T.sinLugar}</p>;

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className="text-[14px] font-bold text-system-900">{texto}</p>
      <div className="flex flex-wrap items-center gap-2">
        {rutaDesdeElPrimero && (
          <Link href={rutaDesdeElPrimero} className={`inline-flex min-h-9 items-center rounded-pill px-3 text-[13px] font-bold text-brand-700 hover:bg-white ${FOCO}`}>
            {T.verDesdeElPrimero}
          </Link>
        )}
        {aLaVista ? (
          <button type="button" onClick={() => ir(true)} className={BOTON}>
            <Mira />
            {T.irATuPosicion}
          </button>
        ) : (
          <Link href={rutaCentrada} className={BOTON}>
            <Mira />
            {T.irATuPosicion}
          </Link>
        )}
      </div>
    </div>
  );
}
