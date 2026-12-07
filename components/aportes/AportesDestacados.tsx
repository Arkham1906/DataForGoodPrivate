"use client";

// «Aportes destacados» al final de la ficha de la campaña (/campanas/[id]; RF-GAM-110 rehecho, lienzo «13. Aportes
// destacados», 2026-12-06). Los 3 aportes aceptados con la calificación más alta de la campaña (GET
// /api/campanas/[id]/destacados, lib/aportes/destacados.ts). Se ve con o sin sesión. Sin aportes que mostrar (o si la
// consulta falla) la sección no sale. Escritorio: tres en fila; teléfono: se deslizan de lado.

import { useEffect, useState } from "react";
import TarjetaDeAporteDestacado from "@/components/aportes/TarjetaDeAporteDestacado";
import { BASE_PATH } from "@/lib/base-path";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { AporteDestacado } from "@/lib/aportes/destacados";

const T = TEXTOS.destacados;

export default function AportesDestacados({ campanaId }: { campanaId: string | number }) {
  const [aportes, setAportes] = useState<AporteDestacado[]>([]);

  useEffect(() => {
    let vigente = true;
    fetch(`${BASE_PATH}/api/campanas/${campanaId}/destacados`)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((cuerpo: { data?: AporteDestacado[] }) => {
        if (vigente) setAportes(Array.isArray(cuerpo.data) ? cuerpo.data : []);
      })
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [campanaId]);

  if (aportes.length === 0) return null;

  return (
    <section aria-labelledby="aportes-destacados" className="rounded-lg border border-system-200 bg-white p-5 lg:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 id="aportes-destacados" className="text-[15px] font-bold text-system-900">
          {T.titulo}
        </h3>
        <p className="text-[12.5px] text-system-600">{T.subtitulo}</p>
      </div>
      <ul className="-mx-1 mt-3 flex snap-x gap-3 overflow-x-auto px-1 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0">
        {aportes.map((aporte) => (
          <TarjetaDeAporteDestacado key={aporte.id} aporte={aporte} className="w-[240px] shrink-0 snap-start md:w-auto" />
        ))}
      </ul>
    </section>
  );
}
