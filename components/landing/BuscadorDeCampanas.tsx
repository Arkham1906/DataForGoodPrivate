"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import TarjetaDeCampanaPublica from "@/components/campanas/TarjetaDeCampanaPublica";
import FranjaDeBusqueda from "@/components/landing/FranjaDeBusqueda";
import { Input } from "@/components/ui/Input";
import { BASE_PATH } from "@/lib/base-path";
import type { CampanaPublica } from "@/lib/campanas/publicas";
import { busquedaDeLaUrl } from "@/lib/filtros-en-la-url";

type Respuesta = { consulta: string; campanas: CampanaPublica[] | null; hayEnOtraTematica?: boolean };

export default function BuscadorDeCampanas({ children, tematica, sinFranja = false }: {
  children?: ReactNode;
  tematica?: string;
  /** La barra va sola, sin la franja ilustrada detrás (landing, 2026-12-11: la franja lleva las cifras). */
  sinFranja?: boolean;
}) {
  const idResultados = useId();
  const [texto, setTexto] = useState("");
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null);
  const consulta = busquedaDeLaUrl(texto);
  const parametros = new URLSearchParams({ q: consulta });
  if (tematica) parametros.set("tematica", tematica);
  const query = parametros.toString();
  const resultado = respuesta?.consulta === query ? respuesta : null;

  useEffect(() => {
    if (!consulta) return;
    const controlador = new AbortController();
    const espera = window.setTimeout(async () => {
      try {
        const url = `${BASE_PATH}/api/explorar/campanas?${query}`;
        const respuesta = await fetch(url, { signal: controlador.signal });
        if (!respuesta.ok) throw new Error("No se pudo buscar.");
        const { data, hayEnOtraTematica }: { data: CampanaPublica[]; hayEnOtraTematica?: boolean } = await respuesta.json();
        if (!controlador.signal.aborted) setRespuesta({ consulta: query, campanas: data, hayEnOtraTematica });
      } catch {
        if (!controlador.signal.aborted) setRespuesta({ consulta: query, campanas: null });
      }
    }, 250);

    return () => {
      window.clearTimeout(espera);
      controlador.abort();
    };
  }, [consulta, query]);

  function cambiarBusqueda(valor: string) {
    if (busquedaDeLaUrl(valor) !== consulta) setRespuesta(null);
    setTexto(valor);
  }

  const campanas = resultado?.campanas;
  let mensaje = "";
  if (consulta) {
    if (!resultado) mensaje = "Buscando campañas…";
    else if (campanas === null) mensaje = "No se pudo completar la búsqueda.";
    else if (!campanas?.length) mensaje = tematica && resultado.hayEnOtraTematica
      ? "Esa campaña no es de esta temática."
      : "No encontramos campañas que coincidan con tu búsqueda.";
    else mensaje = campanas.length === 1 ? "1 campaña encontrada" : `${campanas.length} campañas encontradas`;
  }

  const barra = (
    <div role="search" className="text-left">
      <Input
        type="search"
        aria-label="Buscar por campaña, creador, estado o municipio"
        aria-controls={idResultados}
        placeholder="Campaña, creador, estado o municipio"
        maxLength={100}
        value={texto}
        onChange={(evento) => cambiarBusqueda(evento.target.value)}
      />
    </div>
  );

  return (
    <>
      {sinFranja ? (
        <div className="mx-auto mt-8 max-w-[680px] px-6">
          <div className="rounded-[18px] border border-system-200 bg-white p-2 shadow-sm">{barra}</div>
        </div>
      ) : (
        <FranjaDeBusqueda>{barra}</FranjaDeBusqueda>
      )}

      <div id={idResultados} className={consulta ? "mx-auto mt-8 max-w-[1180px] px-6 pb-24 text-left" : undefined}>
        <p role="status" className={consulta ? "mb-4 text-sm text-system-600" : "sr-only"}>{mensaje}</p>
        {!consulta ? children : campanas && campanas.length > 0 && (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {campanas.map((campana) => (
              <li key={campana.id} className="min-w-0">
                <TarjetaDeCampanaPublica campana={campana} compacta mostrarCreadorYUbicacion />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
