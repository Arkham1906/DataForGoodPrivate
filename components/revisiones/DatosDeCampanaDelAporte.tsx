"use client";

import { useEffect, useState } from "react";
import type { Campaign } from "@/types";
import { BASE_PATH } from "@/lib/base-path";
import Button from "@/components/ui/Button";
import DetallesDeCampana from "./DetallesDeCampana";

export default function DatosDeCampanaDelAporte({ campaignId, compacto = false }: { campaignId: string; compacto?: boolean }) {
  const [resultado, setResultado] = useState<{ id: string; campana?: Campaign; error?: boolean } | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    async function cargar() {
      try {
        const respuesta = await fetch(`${BASE_PATH}/api/campanas/${campaignId}`, {
          cache: "no-store",
          signal: controlador.signal,
        });
        const cuerpo = await respuesta.json();
        if (!respuesta.ok || !cuerpo.data) throw new Error("No se pudo cargar la campaña.");
        if (!controlador.signal.aborted) setResultado({ id: campaignId, campana: cuerpo.data as Campaign });
      } catch {
        if (!controlador.signal.aborted) setResultado({ id: campaignId, error: true });
      }
    }
    void cargar();
    return () => controlador.abort();
  }, [campaignId, intento]);

  const actual = resultado?.id === campaignId ? resultado : null;
  if (actual?.campana) {
    return <DetallesDeCampana campana={actual.campana} titulo="Datos de la campaña" mostrarEtiquetaDeDescripcion compacto={compacto} />;
  }

  return (
    <section aria-label="Datos de la campaña" className="mb-5 rounded-lg border border-system-200 bg-white p-4 sm:p-5">
      <h2 className="text-14 font-bold text-system-900">Datos de la campaña</h2>
      <p role="status" className="mt-2 text-13 text-system-600">
        {actual?.error ? "No se pudieron cargar los datos de la campaña." : "Cargando datos de la campaña…"}
      </p>
      {actual?.error && (
        <Button type="button" size="sm" className="mt-3" onClick={() => { setResultado(null); setIntento((valor) => valor + 1); }}>
          Reintentar
        </Button>
      )}
    </section>
  );
}
