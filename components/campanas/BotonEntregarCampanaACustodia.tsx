"use client";

// Botón de entrega voluntaria de una campaña a la custodia del SuperUsuario.

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { BASE_PATH } from "@/lib/base-path";
import { MAXIMO_MOTIVO_DE_CUSTODIA } from "@/lib/campanas/custodia-reglas";

export default function BotonEntregarCampanaACustodia({ campanaId, nombre }: { campanaId: string; nombre: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function confirmar() {
    if (!motivo.trim() || ocupado) return;
    setOcupado(true);
    setError("");
    try {
      const response = await fetch(`${BASE_PATH}/api/campanas/${encodeURIComponent(campanaId)}/custodia`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivo }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "No se pudo abandonar la campaña.");
      setAbierto(false);
      setMotivo("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo abandonar la campaña.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <Button type="button" variant="danger" onClick={() => setAbierto(true)}>
        Abandonar campaña
      </Button>
      <VentanaDeConfirmacion
        abierto={abierto}
        titulo="¿Abandonar esta campaña?"
        textoConfirmar="Abandonar campaña"
        textoOcupado="Abandonando…"
        ocupado={ocupado}
        peligro
        confirmarDeshabilitado={!motivo.trim()}
        onCancelar={() => setAbierto(false)}
        onConfirmar={() => void confirmar()}
      >
        <p className="font-semibold text-system-900">{nombre}</p>
        <p className="mt-2 text-system-700">
          La campaña quedará pausada y pasará a custodia del SuperUsuario, quien gestionará la campaña y sus aportes. Ya no podrás administrarla desde Mis campañas.
        </p>
        <label htmlFor={`motivo-custodia-${campanaId}`} className="mt-4 block text-13 font-semibold text-system-900">
          Motivo del abandono <span className="text-error-700">(obligatorio)</span>
        </label>
        <textarea
          id={`motivo-custodia-${campanaId}`}
          value={motivo}
          onChange={(event) => setMotivo(event.target.value)}
          maxLength={MAXIMO_MOTIVO_DE_CUSTODIA}
          rows={4}
          className="mt-1.5 w-full rounded-md border border-system-300 bg-white p-3 text-13 text-system-900 focus-visible:outline-2 focus-visible:outline-brand-600"
        />
        <p className="mt-1 text-right text-11 text-system-500">{motivo.length}/{MAXIMO_MOTIVO_DE_CUSTODIA}</p>
        {error && <p role="alert" className="mt-3 text-13 text-error-700">{error}</p>}
      </VentanaDeConfirmacion>
    </>
  );
}
