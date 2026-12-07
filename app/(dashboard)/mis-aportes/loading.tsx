// Esqueleto de la lista de Mis aportes.

import Skeleton from "@/components/ui/Skeleton";
import { EsqueletoDeEncabezado, EsqueletoDeFiltros, EsqueletoDeFilas } from "@/components/ui/Esqueletos";

export default function Loading() {
  return (
    // Sin texto, tampoco para el lector de pantalla (decisión del usuario, 2026-11-13): solo el esqueleto, decorativo.
    <div aria-hidden="true">
      <EsqueletoDeEncabezado />
      <Skeleton className="mb-4 mt-8 h-6 w-20 max-md:mt-6" />
      <Skeleton className="mb-4 ml-auto h-9 w-28 rounded-pill" />
      <EsqueletoDeFiltros cantidad={5} />
      <EsqueletoDeFilas cantidad={5} />
    </div>
  );
}
