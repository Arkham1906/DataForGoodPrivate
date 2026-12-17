"use client";

import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { CANTIDADES_DE_APORTES } from "@/lib/campanas/paginacion";

export default function SelectorDeCantidadDeAportes({ cantidad, onCambiar, nombre = "Aportes", presentacion = "normal" }: {
  cantidad: number;
  onCambiar: (cantidad: string) => void;
  nombre?: string;
  presentacion?: "normal" | "barra";
}) {
  const enBarra = presentacion === "barra";
  return (
    <label className={`${enBarra ? "flex h-[38px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-system-300 bg-white px-3 max-md:h-11" : "flex shrink-0 items-center gap-2"} text-12 text-system-600`}>
      {nombre} por página
      <SelectDeFiltro value={cantidad} onChange={(evento) => onCambiar(evento.target.value)} claseContenedor="w-20" className={`${enBarra ? "h-8 rounded-md py-1 text-13 max-md:h-9" : "min-h-11 rounded py-2 text-sm"} border border-system-300 bg-white text-system-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}>
        {CANTIDADES_DE_APORTES.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
      </SelectDeFiltro>
    </label>
  );
}
