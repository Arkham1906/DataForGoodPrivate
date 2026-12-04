"use client";

// Tarjeta del Reto del día en Inicio (2026-12-04; lienzo «6. Reto del día»): disponible (con «Empezar el reto»), en curso
// (reloj, pasos y «Seguir con el reto»), terminado y sin tiempo. Sin reto para la persona, no se pinta. La pide al
// servidor al abrir la página; el reloj corre solo (useReto).

import { useState } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import ListaDePasos from "./ListaDePasos";
import { RUTA_DEL_RETO, avisarCambioDelReto, useReto } from "./useReto";
import type { RetoDeHoy } from "@/lib/gamificacion/reto-tipos";

const T = TEXTOS.reto;

export default function TarjetaDelReto({ inicial }: { inicial: RetoDeHoy }) {
  const { reto, segundos, recargar } = useReto(inicial);
  const [enviando, setEnviando] = useState(false);
  if (!reto || reto.estado === "sin_reto") return null;

  const empezar = async () => {
    setEnviando(true);
    try {
      await fetch(RUTA_DEL_RETO, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "empezar" }),
      });
      await recargar();
      avisarCambioDelReto();
    } finally {
      setEnviando(false);
    }
  };

  const resumen =
    reto.estado === "disponible"
      ? T.tarjeta.disponible(reto.pasos.length, reto.minutos)
      : reto.estado === "en_curso"
        ? T.tarjeta.enCurso(reto.cumplidos, reto.pasos.length)
        : reto.estado === "terminado"
          ? T.tarjeta.terminado(T.tiempo(reto.segundosTotales ?? 0))
          : T.tarjeta.vencido;

  return (
    <section
      aria-label={T.nombre}
      className="flex flex-col gap-3 rounded-lg border border-system-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div>
          <h2 className="text-[16px] font-extrabold text-system-900">
            {T.nombre}
          </h2>
          <p className="text-[13.5px] text-system-700">{resumen}</p>
        </div>
        {reto.estado === "en_curso" && segundos !== null && (
          <span
            className="rounded-pill bg-brand-950 px-3 py-1 font-mono text-[15px] font-extrabold tabular-nums text-white"
            aria-label={T.chip.restante(T.reloj(segundos))}
          >
            {T.reloj(segundos)}
          </span>
        )}
      </div>
      {reto.estado === "disponible" && (
        <p className="text-[13px] text-system-600">
          {T.tarjeta.disponibleTexto}
        </p>
      )}
      <ListaDePasos pasos={reto.pasos} conEnlace={reto.estado === "en_curso"} />
      {reto.estado === "disponible" && (
        <button
          type="button"
          onClick={() => void (enviando || empezar())}
          disabled={enviando}
          className="self-start rounded-pill bg-success-700 px-5 py-2.5 text-[14px] font-bold text-white hover:bg-success-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          {T.tarjeta.empezar}
        </button>
      )}
    </section>
  );
}
