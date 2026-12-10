"use client";

// Las misiones del Reto del día v2 (2026-12-06; lienzo «14. Reto del día v2»): siempre 3 a la vista y cualquiera se puede
// completar; la que se completa se sustituye por otra (ajuste del responsable del mismo día). Cada una lleva a aportar y
// tiene «Cambiar». Lo usan la tarjeta de Inicio y el chip del reto. Poco texto, como pidió el lienzo.

import { useState } from "react";
import ButtonLink from "@/components/ui/ButtonLink";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { PasoDelReto } from "@/lib/gamificacion/reto-tipos";
import BarraDeAvance from "../BarraDeAvance";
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
    <ul className="flex flex-col">
      {porHacer.map((m, i) => {
        const avance = m.avance ?? 0;
        const objetivo = m.objetivo ?? 1;
        const cuenta = m.deRango ? T.cuentaParaElRango(m.exp ?? 0) : T.soloPodio;

        // Nombre y lo que da en una línea; debajo la barra de las semanales; al final la campaña y las acciones. Sin caja por misión: las separa una línea, como en las semanales.
        return (
          <li key={`${i}-${m.campanaId}-${m.tipo}`} className="border-t border-system-100 py-3 first:border-t-0 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 text-sm font-bold leading-snug text-system-900 [overflow-wrap:anywhere]">
                {m.titulo ?? T.mision(m.tipo, m.campana)}
              </p>
              {m.titulo && (
                <span
                  title={cuenta}
                  className={`shrink-0 whitespace-nowrap rounded-pill border px-2.5 py-0.5 text-[12px] font-bold ${m.deRango ? "border-brand-200 bg-brand-50 text-brand-800" : "border-system-200 bg-white text-system-600"}`}
                >
                  <span aria-hidden="true">{m.deRango ? T.chipExp(m.exp ?? 0) : T.chipPodio}</span>
                  <span className="sr-only">{cuenta}</span>
                </span>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <BarraDeAvance progreso={avance} objetivo={objetivo} completada={false} />
              <span className="whitespace-nowrap font-mono text-[12.5px] font-extrabold text-system-700">
                <span className="sr-only">{T.avance(avance, objetivo)}</span>
                <span aria-hidden="true">
                  {avance}/{objetivo}
                </span>
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              {m.titulo && (
                <p className="min-w-0 text-[12.5px] text-system-600 [overflow-wrap:anywhere]">
                  {m.campana} · {T.tipoCorto(m.tipo)}
                </p>
              )}
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void (cambiando === null && cambiar(i))}
                  disabled={cambiando !== null}
                  aria-label={T.cambiarAria}
                  className="min-h-9 rounded-pill px-3 text-[12.5px] font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  {T.cambiar}
                </button>
                <ButtonLink href={`/campanas/${m.campanaId}/aportar`} variant="primary" size="sm" aria-label={T.aportarEn(m.campana)}>
                  {T.botonAportar}
                </ButtonLink>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
