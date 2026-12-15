"use client";

import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { CANTIDADES_DE_APORTES } from "@/lib/campanas/paginacion";

export default function SelectorDeCantidadDeAportes({ cantidad, onCambiar, nombre = "Aportes" }: {
  cantidad: number;
  onCambiar: (cantidad: string) => void;
  nombre?: string;
}) {
  return (
    <label className="flex shrink-0 items-center gap-2 text-12 text-system-600">
      {nombre} por página
      <SelectDeFiltro value={cantidad} onChange={(evento) => onCambiar(evento.target.value)} claseContenedor="w-20" className="min-h-11 rounded border border-system-300 bg-white py-2 text-sm text-system-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
        {CANTIDADES_DE_APORTES.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
      </SelectDeFiltro>
    </label>
  );
}
