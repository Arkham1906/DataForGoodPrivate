"use client";

import type { ReactNode } from "react";
import PanelDeFiltrosMovil from "./PanelDeFiltrosMovil";

export const CLASE_CONTROL_DE_FILTRO = "min-h-[38px] w-full rounded border border-system-300 bg-white px-3.5 text-sm text-system-900 outline-none transition-colors focus:border-brand-600 max-md:min-h-11";

/** Estructura compartida por los listados del usuario y del SuperUsuario. */
export default function BarraDeFiltrosDeLista({
  titulo, busqueda, controles, controlesMoviles, abierto, alternar, aplicar,
  acciones, limpiar, resumen, pendiente, colapsableEnMovil = true, className = "mb-5",
}: {
  titulo: string;
  busqueda?: ReactNode;
  controles?: ReactNode;
  controlesMoviles?: ReactNode;
  abierto: boolean;
  alternar: () => void;
  aplicar: () => void;
  acciones?: ReactNode;
  limpiar?: () => void;
  resumen?: ReactNode;
  pendiente?: boolean;
  colapsableEnMovil?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      {acciones && <div className="mb-2 flex flex-wrap items-center justify-end gap-2">{acciones}</div>}
      <div role="search" aria-label={titulo} aria-busy={pendiente} className="relative flex min-w-0 flex-wrap items-center gap-2.5">
        {busqueda && <div className="min-w-0 flex-1 md:min-w-[220px]">{busqueda}</div>}
        {controles && <>
          <div className={`${colapsableEnMovil ? "hidden md:contents" : "contents"} [&>*]:min-w-0 [&>*]:flex-1 md:[&>*]:basis-[132px]`}>
            {controles}
          </div>
          {colapsableEnMovil && <PanelDeFiltrosMovil titulo={titulo} abierto={abierto} alternar={alternar} aplicar={aplicar}>
            {controlesMoviles}
          </PanelDeFiltrosMovil>}
        </>}
      </div>
      {(limpiar || resumen) && <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {resumen && <p role="status" className="text-12 text-system-500">{resumen}</p>}
        {limpiar && <button type="button" onClick={limpiar} className="ml-auto min-h-9 text-13 font-semibold text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 max-md:min-h-11">Limpiar filtros</button>}
      </div>}
    </div>
  );
}
