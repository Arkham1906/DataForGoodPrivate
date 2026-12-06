"use client";

import { useRouter } from "next/navigation";
import { ETIQUETA_DE_FILTRO } from "@/components/landing/estilos";

export default function FiltroDeEstado({ estado, opciones }: {
  estado: string;
  opciones: { valor: string; href: string }[];
}) {
  const router = useRouter();
  return (
    <label className="mb-6 block w-full max-w-xs">
      <span className={`${ETIQUETA_DE_FILTRO} block`}>Estado</span>
      <select
        className="w-full rounded-lg border border-system-300 bg-white px-3 py-2 text-sm text-system-900 outline-none focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-brand-100"
        value={estado}
        onChange={(evento) => {
          const opcion = opciones.find(({ valor }) => valor === evento.target.value);
          if (opcion) router.push(opcion.href, { scroll: false });
        }}
      >
        {opciones.map(({ valor }) => <option key={valor} value={valor}>{valor || "Todos los estados"}</option>)}
      </select>
    </label>
  );
}
