"use client";

// Tarjeta del Reto del día en Inicio. v2 (2026-12-06; lienzo «14. Reto del día v2», con poco texto a pedido del
// responsable):
//   disponible: «¿Cuántas misiones logras en 6 horas?», «Hoy, hasta las 22:15.», los 3 puntos y «Empezar».
//   en curso: «Quedan 3 h 42 min», cuántas lleva, los 3 puntos y la misión de ahora y la siguiente.
//   terminado: «Completaste 6 misiones» y cuándo sale el podio. vencido: «Se acabó tu tiempo».
// Abajo, la línea del podio (en revisión, lugar, etc.). Sin reto para la persona, no se pinta.

import { useEffect, useState } from "react";
import Link from "next/link";
import { TEXTOS } from "@/lib/gamificacion/textos";
import Ayuda from "../Ayuda";
import MisionesDelReto from "./MisionesDelReto";
import PuntosDeRecompensa from "./PuntosDeRecompensa";
import { EVENTO_TARJETA_VISIBLE, RUTA_DEL_RETO, avisarCambioDelReto, useReto } from "./useReto";
import { HORAS_DEL_RETO, type LineaDelPodio, type RetoDeHoy } from "@/lib/gamificacion/reto-tipos";

const T = TEXTOS.reto;

/** La línea sobre el podio (patch 14): revisión, cierre o lugar. Sin cuánto falta (RF-GAM-93). */
function textoDeLaLinea(linea: LineaDelPodio): string {
  const L = T.podio.linea;
  const hora = T.podio.hora;
  switch (linea.caso) {
    case "en_revision":
      return L.en_revision(linea.cierraHoy, hora);
    case "espera_cierre":
      return L.espera_cierre(linea.cierraHoy, hora);
    case "en_podio":
      return (linea.lugar ?? 99) <= 3 ? L.con_corona(linea.lugar ?? 0, hora) : L.en_podio(linea.lugar ?? 0);
    default:
      return L[linea.caso];
  }
}

export default function TarjetaDelReto({ inicial, podio = null }: { inicial: RetoDeHoy; podio?: LineaDelPodio | null }) {
  const { reto, segundos, recargar } = useReto(inicial);
  const [enviando, setEnviando] = useState(false);
  const [nodo, setNodo] = useState<HTMLElement | null>(null);
  // Con la tarjeta a la vista, el chip flotante sobra y taparía sus botones: se le avisa.
  useEffect(() => {
    if (!nodo) return;
    const avisar = (visible: boolean) => window.dispatchEvent(new CustomEvent(EVENTO_TARJETA_VISIBLE, { detail: visible }));
    const observador = new IntersectionObserver(([entrada]) => avisar(entrada.isIntersecting));
    observador.observe(nodo);
    return () => {
      observador.disconnect();
      avisar(false);
    };
  }, [nodo]);
  if (!reto || (reto.estado === "sin_reto" && !podio)) return null;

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

  return (
    <section ref={setNodo} aria-label={T.nombre} className="flex flex-col gap-4 rounded-lg border border-system-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-1.5">
          <h2 className="text-xl font-extrabold text-system-900">{T.nombre}</h2>
          <Ayuda concepto="retoDelDia" />
        </div>
        {reto.estado === "en_curso" && segundos !== null && (
          <span className="rounded-pill border border-warning-300 bg-warning-50 px-3 py-1 text-[12.5px] font-bold tabular-nums text-warning-900">
            {T.quedan(segundos)}
          </span>
        )}
      </div>

      {reto.estado === "disponible" && (
        <>
          <div>
            <h3 className="text-[19px] font-extrabold leading-tight text-system-900">{T.ayuda(HORAS_DEL_RETO)}</h3>
            {reto.hasta && <p className="mt-1 text-[13.5px] text-system-600">{T.hasta(reto.hasta)}</p>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PuntosDeRecompensa cumplidos={0} />
            <button
              type="button"
              onClick={() => void (enviando || empezar())}
              disabled={enviando}
              className="ml-auto rounded-pill bg-brand-700 px-5 py-2.5 text-[14px] font-bold text-white hover:bg-brand-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              {T.tarjeta.empezar}
            </button>
          </div>
        </>
      )}

      {reto.estado === "en_curso" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-system-50 px-3 py-2.5">
            <PuntosDeRecompensa cumplidos={reto.cumplidos} />
            <p className="text-[12.5px] text-system-700">
              <strong className="text-base text-system-900">{reto.cumplidos}</strong> {T.completadas(reto.cumplidos)}
            </p>
          </div>
          {reto.pasos.every((p) => p.cumplidoEn) && <p className="text-sm text-system-600">{T.sinMas}</p>}
          <MisionesDelReto pasos={reto.pasos} alCambiar={() => void recargar()} />
        </>
      )}

      {reto.estado === "terminado" && (
        <div>
          <h3 className="text-[19px] font-extrabold text-system-900">{T.terminado.titulo(reto.cumplidos)}</h3>
          <p className="mt-1 text-[13.5px] text-system-600">{T.terminado.texto(T.podio.hora)}</p>
        </div>
      )}

      {reto.estado === "vencido" && <p className="text-[13.5px] text-system-700">{T.tarjeta.vencido}</p>}

      {podio && <p className="text-[13px] text-system-700">{textoDeLaLinea(podio)}</p>}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-system-100 pt-3 text-[12.5px] text-system-600">
        <span>{[reto.confirmadas ? T.confirmadas(reto.confirmadas) : null, reto.pendientes ? T.enRevision(reto.pendientes) : null].filter(Boolean).join(" · ")}</span>
        <Link
          href="/progreso/leaderboard?categoria=reto"
          className="ml-auto rounded font-bold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          {T.verPodio}
        </Link>
      </div>
    </section>
  );
}
