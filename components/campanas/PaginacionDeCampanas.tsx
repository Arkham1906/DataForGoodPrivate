"use client";

import { ELEMENTOS_POR_PAGINA, paginasVisibles } from "@/lib/campanas/paginacion";
import Button from "@/components/ui/Button";
import BotonDeIcono from "@/components/ui/BotonDeIcono";
import SelectorDePagina from "@/components/ui/SelectorDePagina";

export { CAMPANAS_POR_PAGINA, ELEMENTOS_POR_PAGINA } from "@/lib/campanas/paginacion";

export default function PaginacionDeCampanas({
  pagina,
  total,
  alCambiar,
  nombre,
  porPagina = ELEMENTOS_POR_PAGINA,
  totalPaginas,
  mostrarPaginaUnica = false,
}: {
  pagina: number;
  total: number;
  alCambiar: (pagina: number) => void;
  nombre: string;
  porPagina?: number;
  totalPaginas?: number;
  mostrarPaginaUnica?: boolean;
}) {
  const paginas = totalPaginas ?? Math.ceil(total / porPagina);
  const visibles = paginas <= 1
    ? mostrarPaginaUnica && total > 0 ? [1] : []
    : paginasVisibles(pagina, paginas);
  const mostrarNavegacion = paginas > 1 || (mostrarPaginaUnica && total > 0);
  return (
    <div className="mt-5 min-h-20">
    {mostrarNavegacion && <nav aria-label={`Páginas de ${nombre}`} className="flex flex-wrap items-center justify-center gap-2">
      <Button type="button" size="sm" className="order-2 sm:order-1" disabled={pagina === 1} onClick={() => alCambiar(pagina - 1)}>Anterior</Button>
      <div className="order-1 max-w-full overflow-x-auto p-1 sm:order-2">
        <div className="flex w-max gap-2">
          {visibles.map((numero) => (
            <BotonDeIcono key={numero} etiqueta={`Página ${numero} de ${nombre}`} aria-current={numero === pagina ? "page" : undefined} onClick={() => alCambiar(numero)} className={`text-12 font-bold ${numero === pagina ? "!border-brand-600 !bg-brand-600 !text-white" : ""}`}>
              {numero}
            </BotonDeIcono>
          ))}
        </div>
      </div>
      <Button type="button" size="sm" className="order-3" disabled={pagina === paginas} onClick={() => alCambiar(pagina + 1)}>Siguiente</Button>
      <div className="order-4 flex w-full justify-center"><SelectorDePagina pagina={pagina} paginas={paginas} onCambiar={alCambiar} /></div>
    </nav>}
    </div>
  );
}
