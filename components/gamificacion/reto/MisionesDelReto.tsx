"use client";

// Las misiones del Reto del día v2 (2026-12-06; lienzo «14. Reto del día v2»): siempre 3 a la vista y cualquiera se puede
// completar; la que se completa se sustituye por otra (ajuste del responsable del mismo día). Cada una lleva a aportar y
// tiene «Cambiar». Lo usan la tarjeta de la pestaña Retos, el chip del reto y el menú lateral. Poco texto, como pidió el lienzo.
// 2026-12-17 (pedido del Dr.): como en «Para hoy» de Inicio, primero la campaña (con su imagen a la izquierda, en el
// lugar del ícono de los retos semanales) y debajo el reto.

import { useState } from "react";
import ButtonLink from "@/components/ui/ButtonLink";
import { BASE_PATH } from "@/lib/base-path";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { PasoDelReto } from "@/lib/gamificacion/reto-tipos";
import BarraDeAvance from "../BarraDeAvance";
import ChipDeMision from "./ChipDeMision";
import { RUTA_DEL_RETO, avisarCambioDelReto } from "./useReto";

const T = TEXTOS.reto;

/** «Cambiar» una misión del reto (la lista y las tarjetas de «Para hoy» en Inicio). `cual`: su índice entre las por hacer. */
export function useCambiarMision(alCambiar?: () => void) {
  const [cambiando, setCambiando] = useState<number | null>(null);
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
  return { cambiando, cambiar };
}

export default function MisionesDelReto({ pasos, alCambiar }: { pasos: PasoDelReto[]; alCambiar?: () => void }) {
  const { cambiando, cambiar } = useCambiarMision(alCambiar);
  const porHacer = pasos.filter((p) => !p.cumplidoEn);
  if (porHacer.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2.5">
      {porHacer.map((m, i) => {
        const avance = m.avance ?? 0;
        const objetivo = m.objetivo ?? 1;

        // Cada reto en su propia tarjeta (2026-12-17, pedido del Dr.: separarlos más entre sí).
        // Imagen de la campaña a la izquierda; a la derecha el nombre de la campaña y lo que da, el reto, la barra y las acciones.
        return (
          <li
            key={`${i}-${m.campanaId}-${m.tipo}`}
            className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 rounded-lg border border-system-200 bg-white p-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- la misma imagen de campaña que usan las tarjetas de campaña */}
            <img
              src={`${BASE_PATH}/api/campanas/${m.campanaId}/banner`}
              alt=""
              loading="lazy"
              className="h-10 w-10 rounded-full border-2 border-white object-cover shadow-[0_0_0_1px_var(--color-system-200)]"
            />
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-sm font-extrabold leading-snug text-system-900 [overflow-wrap:anywhere]">{m.campana}</p>
                {m.titulo && <ChipDeMision deRango={Boolean(m.deRango)} exp={m.exp ?? 0} />}
              </div>
              <p className="mt-0.5 text-13 leading-snug text-system-700 [overflow-wrap:anywhere]">
                {m.titulo ?? T.mision(m.tipo, m.campana)} · {T.tipoCorto(m.tipo)}
              </p>
              <div className="mt-2 flex items-center gap-2.5">
                <BarraDeAvance progreso={avance} objetivo={objetivo} completada={false} />
                <span className="whitespace-nowrap font-mono text-12 font-extrabold text-system-700">
                  <span className="sr-only">{T.avance(avance, objetivo)}</span>
                  <span aria-hidden="true">
                    {avance}/{objetivo}
                  </span>
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => void (cambiando === null && cambiar(i))}
                  disabled={cambiando !== null}
                  aria-label={T.cambiarAria}
                  className="min-h-9 rounded-pill px-3 text-12 font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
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
