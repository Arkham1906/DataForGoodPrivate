"use client";

// Tarjeta del Reto del día en Inicio. v2 (2026-12-06; lienzo «14. Reto del día v2», con poco texto a pedido del
// responsable):
//   disponible: «¿Cuántas misiones logras en 6 horas?», «Hoy, hasta las 22:15.», los 3 puntos y «Empezar».
//   en curso: «Quedan 3 h 42 min», cuántas lleva, los 3 puntos y la misión de ahora y la siguiente.
//   terminado: «Completaste 6 misiones» y cuándo sale el podio. vencido: «Se acabó tu tiempo».
// Abajo, la línea del podio (en revisión, lugar, etc.). Sin reto para la persona, no se pinta.

import { useState } from "react";
import Link from "next/link";
import { TEXTOS } from "@/lib/gamificacion/textos";
import MisionesDelReto from "./MisionesDelReto";
import PuntosDeRecompensa from "./PuntosDeRecompensa";
import { RUTA_DEL_RETO, avisarCambioDelReto, useReto } from "./useReto";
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
    <section aria-label={T.nombre} className="flex flex-col gap-3 rounded-lg border border-system-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.06em] text-success-800">{T.nombre}</p>
        {reto.estado === "en_curso" && segundos !== null && (
          <span className="font-mono text-[13px] font-extrabold tabular-nums text-warning-800">{T.quedan(segundos)}</span>
        )}
      </div>

      <p className="text-[13px] text-system-700">{T.campanasSegunTusTematicas}</p>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800">
        <span>Retos confirmados hoy: {reto.confirmadas ?? 0}</span>
        <Link href="/progreso/leaderboard?categoria=reto" className="underline">Ver podio</Link>
      </div>
      {!!reto.pendientes && <p className="text-xs text-system-600">En revisión: {reto.pendientes}. Cada misión confirmada suma un reto al podio.</p>}
      {reto.estado === "disponible" && (
        <>
          <div>
            <h2 className="text-[19px] font-extrabold leading-tight text-system-900">{T.ayuda(HORAS_DEL_RETO)}</h2>
            {reto.hasta && <p className="mt-1 text-[13.5px] text-system-600">{T.hasta(reto.hasta)}</p>}
          </div>
          <PuntosDeRecompensa cumplidos={0} />
          <button
            type="button"
            onClick={() => void (enviando || empezar())}
            disabled={enviando}
            className="self-end rounded-pill bg-brand-700 px-5 py-2.5 text-[14px] font-bold text-white hover:bg-brand-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            {T.tarjeta.empezar}
          </button>
        </>
      )}

      {reto.estado === "en_curso" && (
        <>
          <p className="text-[30px] font-extrabold leading-none text-system-900">
            {reto.cumplidos} <span className="text-[14px] font-semibold text-system-600">{T.misiones(reto.cumplidos)}</span>
          </p>
          <PuntosDeRecompensa cumplidos={reto.cumplidos} />
          {reto.pasos.every((p) => p.cumplidoEn) && <p className="text-sm text-system-600">Por ahora no hay más misiones disponibles.</p>}
          <MisionesDelReto pasos={reto.pasos} alCambiar={() => void recargar()} />
        </>
      )}

      {reto.estado === "terminado" && (
        <div>
          <h2 className="text-[19px] font-extrabold text-system-900">{T.terminado.titulo(reto.cumplidos)}</h2>
          <p className="mt-1 text-[13.5px] text-system-600">{T.terminado.texto(T.podio.hora)}</p>
        </div>
      )}

      {reto.estado === "vencido" && <p className="text-[13.5px] text-system-700">{T.tarjeta.vencido}</p>}

      {podio && (
        <p className="text-[13px] text-system-700">
          {textoDeLaLinea(podio)}
          {podio.caso === "en_podio" && (
            <>
              {" "}
              <Link href="/progreso/leaderboard?categoria=reto" className="font-semibold text-brand-700 underline">
                {T.podio.linea.ver}
              </Link>
            </>
          )}
        </p>
      )}
    </section>
  );
}
