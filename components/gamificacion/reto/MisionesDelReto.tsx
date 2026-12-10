"use client";

// Las misiones del Reto del día v2 (2026-12-06; lienzo «14. Reto del día v2»): siempre 3 a la vista y cualquiera se puede
// completar; la que se completa se sustituye por otra (ajuste del responsable del mismo día). Cada una lleva a aportar y
// tiene «Cambiar». Lo usan la tarjeta de Inicio y el chip del reto. Poco texto, como pidió el lienzo.

import { useState } from "react";
import ButtonLink from "@/components/ui/ButtonLink";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { PasoDelReto } from "@/lib/gamificacion/reto-tipos";
import BarraDeTramos from "../BarraDeTramos";
import { RUTA_DEL_RETO, avisarCambioDelReto } from "./useReto";

const T = TEXTOS.reto;

export default function MisionesDelReto({ pasos, alCambiar }: { pasos: PasoDelReto[]; alCambiar?: () => void }) {
  const [cambiando, setCambiando] = useState<number | null>(null);
  const porHacer = pasos.filter((p) => !p.cumplidoEn);
  if (porHacer.length === 0) return null;

  const cambiar = async (cual: number) => {
    setCambiando(cual);
    try {
      await fetch(RUTA_DEL_RETO, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "cambiar", cual }),
      });
      avisarCambioDelReto();
      alCambiar?.();
    } finally {
      setCambiando(null);
    }
  };

  return (
    <ul className="flex flex-col gap-2">
      {porHacer.map((m, i) => {
        const avance = m.avance ?? 0;
        const objetivo = m.objetivo ?? 1;

        return (
          <li key={`${i}-${m.campanaId}-${m.tipo}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-system-200 bg-white px-3 py-2">
            <div className="flex min-w-0 flex-[1_1_12rem] items-start gap-2">
              <span aria-hidden="true" className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] bg-white">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-success-700" fill="none" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="5" />
                  <circle cx="12" cy="12" r="1.5" />
                </svg>
              </span>
              <div className="min-w-0 flex-1 text-[14px] font-bold leading-snug [overflow-wrap:anywhere] text-system-900">
                {m.titulo ?? T.mision(m.tipo, m.campana)}
                {m.titulo && (
                  <>
                    <span className="block text-xs font-normal text-system-600">
                      {m.campana} · {m.tipo}{m.tematica && ` · ${m.tematica}`}
                    </span>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-system-700">
                      <div className="min-w-0 flex-1">
                        <BarraDeTramos
                          pasos={Array.from({ length: objetivo }, (_, indice) => indice < avance)}
                          etiqueta={`Avance de la misión: ${avance} de ${objetivo} aportes`}
                          contenedor="li"
                        />
                      </div>
                      <span aria-hidden="true" className="shrink-0 font-mono tabular-nums">{avance}/{objetivo}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
              <ButtonLink
                href={`/campanas/${m.campanaId}/aportar`}
                variant="primary"
                size="sm"
                aria-label={`Aportar en ${m.campana}`}
              >
                Aportar
              </ButtonLink>
              <button
                type="button"
                onClick={() => void (cambiando === null && cambiar(i))}
                disabled={cambiando !== null}
                aria-label={T.cambiarAria}
                className="shrink-0 rounded-pill px-2 py-1 text-[12px] font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                {T.cambiar}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
