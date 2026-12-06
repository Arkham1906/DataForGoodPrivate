"use client";

// Las misiones del Reto del día v2 (2026-12-06; lienzo «14. Reto del día v2»): la de ahora (resaltada, con «Cambiar» y el
// enlace para aportar) y la siguiente (en gris). Lo usan la tarjeta de Inicio y el chip del reto. Sin temática ni notas:
// el lienzo pidió poco texto.

import { useState } from "react";
import Link from "next/link";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { PasoDelReto } from "@/lib/gamificacion/reto-tipos";
import { RUTA_DEL_RETO, avisarCambioDelReto } from "./useReto";

const T = TEXTOS.reto;

function Diana({ activa }: { activa: boolean }) {
  return (
    <span aria-hidden="true" className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] bg-white">
      <svg viewBox="0 0 24 24" className={`h-4 w-4 ${activa ? "text-success-700" : "text-system-400"}`} fill="none" stroke="currentColor" strokeWidth={2}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" />
      </svg>
    </span>
  );
}

export default function MisionesDelReto({ pasos, alCambiar }: { pasos: PasoDelReto[]; alCambiar?: () => void }) {
  const [cambiando, setCambiando] = useState(false);
  const porHacer = pasos.filter((p) => !p.cumplidoEn);
  const [ahora, despues] = porHacer;
  if (!ahora) return null;

  const cambiar = async () => {
    setCambiando(true);
    try {
      await fetch(RUTA_DEL_RETO, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "cambiar" }),
      });
      avisarCambioDelReto();
      alCambiar?.();
    } finally {
      setCambiando(false);
    }
  };

  return (
    <ol className="flex flex-col gap-2">
      <li className="flex items-center gap-2.5 rounded-xl border-2 border-success-700 bg-success-50 px-3 py-2.5">
        <Diana activa />
        <Link href={`/campanas/${ahora.campanaId}/aportar`} className="min-w-0 flex-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
          <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.05em] text-system-600">{T.ahora}</span>
          <span className="block text-[14px] font-bold text-system-900 hover:underline">{T.mision(ahora.tipo, ahora.campana)}</span>
        </Link>
        <button
          type="button"
          onClick={() => void (cambiando || cambiar())}
          disabled={cambiando}
          aria-label={T.cambiarAria}
          className="shrink-0 rounded-pill px-2 py-1 text-[12px] font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          {T.cambiar}
        </button>
      </li>
      {despues && (
        <li className="flex items-center gap-2.5 rounded-xl border border-dashed border-system-300 bg-system-50 px-3 py-2.5">
          <Diana activa={false} />
          <span className="min-w-0 flex-1">
            <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.05em] text-system-500">{T.despues}</span>
            <span className="block text-[14px] font-bold text-system-500">{T.mision(despues.tipo, despues.campana)}</span>
          </span>
        </li>
      )}
    </ol>
  );
}
