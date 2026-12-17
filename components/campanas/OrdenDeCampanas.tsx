"use client";

import SelectorDeOrden from "@/components/ui/SelectorDeOrden";
import { ORDENES_DE_CAMPANA } from "@/lib/campanas/sistema-opciones";

const OPCIONES = [
  { value: "", label: "Más recientes" },
  ...ORDENES_DE_CAMPANA.map((orden) => ({ value: orden.valor, label: orden.etiqueta })),
];

export default function OrdenDeCampanas({ valor, onCambiar, compacto = false }: { valor: string; onCambiar: (valor: string) => void; compacto?: boolean }) {
  return <div className={`flex min-w-0 ${compacto ? "w-40 sm:w-44" : "w-36 sm:w-40"}`}><SelectorDeOrden valor={valor} onCambiar={onCambiar} opciones={OPCIONES} compacto={compacto} /></div>;
}
