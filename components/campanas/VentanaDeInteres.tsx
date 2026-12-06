"use client";

import { useState } from "react";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { BASE_PATH } from "@/lib/base-path";

export default function VentanaDeInteres({ campanaId, tematica, onTerminar }: {
  campanaId: string;
  tematica: string;
  onTerminar: () => void;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function agregar() {
    setGuardando(true);
    setError(null);
    try {
      const respuesta = await fetch(`${BASE_PATH}/api/campanas/${encodeURIComponent(campanaId)}/inscripcion`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tematica }),
      });
      if (!respuesta.ok) {
        const datos = await respuesta.json().catch(() => null);
        throw new Error(datos?.error ?? "No se pudo agregar la temática a tus intereses.");
      }
      onTerminar();
    } catch (causa) {
      setError(causa instanceof Error ? causa.message : "No se pudo agregar la temática a tus intereses.");
      setGuardando(false);
    }
  }

  return (
    <VentanaDeConfirmacion
      abierto
      titulo="¿Agregar a tus intereses?"
      textoConfirmar="Agregar"
      textoOcupado="Agregando…"
      textoCancelar="Ahora no"
      ocupado={guardando}
      onCancelar={onTerminar}
      onConfirmar={() => void agregar()}
    >
      <p>Agrega <strong>{tematica}</strong> para encontrar más campañas de esta temática.</p>
      {error && <p className="mt-2 text-sm text-error-700" role="alert">{error}</p>}
    </VentanaDeConfirmacion>
  );
}
