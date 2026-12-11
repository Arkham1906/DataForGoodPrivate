"use client";

// Permite al revisor aceptar voluntariamente dejar una campaña desde su ficha.

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { BASE_PATH } from "@/lib/base-path";

export default function BotonRenunciarComoRevisor({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function renunciar() {
    setOcupado(true);
    setError("");
    try {
      const respuesta = await fetch(`${BASE_PATH}/api/campanas/${campaignId}/revisores`, {
        method: "DELETE",
        cache: "no-store",
      });
      const cuerpo = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(cuerpo.error ?? "No se pudo completar la salida.");
      setAbierto(false);
      router.push("/revisiones/campanas");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar la salida.");
      setOcupado(false);
    }
  }

  return (
    <div className="mt-8 border-t border-system-200 pt-5">
      <p className="mb-2 text-[12px] text-system-500">
        Tus decisiones anteriores se conservan. Ya no recibirás aportes nuevos de esta campaña.
      </p>
      <Button type="button" variant="danger" size="sm" onClick={() => setAbierto(true)}>
        Dejar de ser revisor de esta campaña
      </Button>
      <VentanaDeConfirmacion
        abierto={abierto}
        titulo="¿Dejar de ser revisor?"
        textoConfirmar="Sí, dejar la campaña"
        textoOcupado="Saliendo…"
        ocupado={ocupado}
        peligro
        onCancelar={() => {
          setAbierto(false);
          setError("");
        }}
        onConfirmar={() => void renunciar()}
      >
        <p className="text-[13px] leading-6 text-system-700">
          Ya no podrás revisar aportes pendientes de esta campaña. Los aportes que ya decidiste permanecerán registrados.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-[13px] text-error-700">
            {error}
          </p>
        )}
      </VentanaDeConfirmacion>
    </div>
  );
}
