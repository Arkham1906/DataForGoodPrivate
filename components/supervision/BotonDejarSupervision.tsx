"use client";

import { useId, useRef } from "react";
import { useConfirmacion } from "@/components/sistema/useConfirmacion";
import Button from "@/components/ui/Button";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";
import { dejarDeSerSupervisor, dejarDeSupervisarCampana } from "@/lib/supervision/acciones-salida";

type Campana = { id: string; nombre: string; enRevision: boolean };

export default function BotonDejarSupervision({ campana, disabled }: { campana?: Campana; disabled?: boolean }) {
  const { pedirConfirmacion, ventana, ocupado } = useConfirmacion();
  const motivo = useRef<HTMLTextAreaElement>(null);
  const idMotivo = useId();

  function confirmarSalida() {
    pedirConfirmacion({
      pregunta: campana ? `¿Dejar de supervisar «${campana.nombre}»?` : "¿Dejar de ser supervisor?",
      detalle: campana ? (
        <>
          <p>{campana.enRevision
            ? "La campaña volverá a Por supervisar para que otro supervisor pueda tomarla."
            : "El SuperUsuario quedará a cargo de la campaña mientras la reasigna. Se conservarán su estado, sus aportes y sus dictámenes."}</p>
          <p>Conservarás el rol de supervisor y tus otras campañas.</p>
          <div>
            <label htmlFor={idMotivo} className="mb-1 block font-semibold text-system-900">Motivo de la salida</label>
            <textarea id={idMotivo} ref={motivo} required maxLength={MAXIMO_MOTIVO_DE_SUPERVISION} rows={3} className="w-full rounded-md border border-system-300 bg-white p-2.5 text-system-900" />
          </div>
        </>
      ) : (
        <>
          <p>Las campañas que esperan tu dictamen volverán a Por supervisar. El SuperUsuario quedará a cargo de las demás hasta reasignarlas.</p>
          <p>Conservarás tu cuenta y tus otros roles. Tu historial de supervisión seguirá en «Supervisión», en el menú.</p>
        </>
      ),
      textoConfirmar: campana ? "Dejar esta campaña" : "Dejar de ser supervisor",
      peligro: true,
      accion: () => campana
        ? dejarDeSupervisarCampana(campana.id, motivo.current?.value ?? "", campana.enRevision)
        : dejarDeSerSupervisor(),
    });
  }

  return (
    <>
      <Button type="button" size="sm" variant="secondary" disabled={disabled || ocupado} onClick={confirmarSalida}>
        {campana ? "Dejar de supervisar esta campaña" : "Dejar de ser supervisor"}
      </Button>
      {ventana}
    </>
  );
}
