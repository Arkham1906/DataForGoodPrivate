"use client";

import { useRouter } from "next/navigation";
import SelectorDeOrden from "@/components/ui/SelectorDeOrden";

type Opcion = { value: string; label: string; href: string };

export default function OrdenDeCampanasPorEnlace({ valor, opciones, compacto = false }: { valor: string; opciones: Opcion[]; compacto?: boolean }) {
  const router = useRouter();

  return (
    <div className="flex w-36 min-w-0 sm:w-40">
      <SelectorDeOrden
        valor={valor}
        opciones={opciones}
        compacto={compacto}
        onCambiar={(nuevoValor) => {
          const destino = opciones.find((opcion) => opcion.value === nuevoValor)?.href;
          if (destino) router.push(destino, { scroll: false });
        }}
      />
    </div>
  );
}
