"use client";
import { useState } from "react";
import type { DatosDeTrayectoria } from "@/lib/gamificacion/mi-progreso-tipos";
import type { AvatarDeProgreso } from "@/lib/gamificacion/progreso-tipos";
import type { FichaDeRangoActual, FichaDeRangoAvistado, FichaDeRangoSiguiente } from "@/lib/gamificacion/rangos";
import FichaDeRango from "./FichaDeRango";
import SenderoDeRangos from "./SenderoDeRangos";
import { RequisitosDeTuRango, TrayectoriaCompleta } from "./TarjetasDeLaTrayectoria";

export default function TrayectoriaDeRangos({
  actual,
  total,
  datos,
  avatar,
}: {
  avatar?: AvatarDeProgreso | null;
  actual: number;
  total: number;
  datos: DatosDeTrayectoria;
}) {
  const [abierta, setAbierta] = useState<number | null>(null);
  const fichaActual = datos.fichas.find((f): f is FichaDeRangoActual => f.estado === "actual");
  const siguiente = datos.fichas.find((f): f is FichaDeRangoSiguiente => f.estado === "siguiente");
  const avistado = datos.fichas.find((f): f is FichaDeRangoAvistado => f.estado === "avistado");

  return (
    <div className="space-y-5">
      {/* 2026-12-17 (pedido del Dr.): sin la tarjeta «Tu rango» a un lado; lo que pide completar tu rango va dentro del
          sendero, bajo tu avatar. La tabla de requisitos pasó a la ventana de «Cómo se sube» (página). En el último
          rango no hay nada que completar: arriba va el aviso de camino completo. */}
      {!(fichaActual && siguiente) && <TrayectoriaCompleta total={total} />}
      {/* key: tras un ascenso (router.refresh) el sendero se vuelve a montar y su trazo se dibuja de nuevo. */}
      <SenderoDeRangos
        key={actual}
        actual={actual}
        total={total}
        eslabones={datos.eslabones}
        recorrido={datos.recorrido}
        pista={avistado?.pista ?? null}
        avatar={avatar}
        onAbrir={setAbierta}
        panel={fichaActual && siguiente ? <RequisitosDeTuRango ficha={fichaActual} siguiente={siguiente} onAbrir={setAbierta} /> : null}
      />

      <FichaDeRango fichas={datos.fichas} abierta={abierta} total={total} onIr={setAbierta} onCerrar={() => setAbierta(null)} />
    </div>
  );
}
