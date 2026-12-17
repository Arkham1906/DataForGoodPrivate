"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import SelectorDeCantidadDeAportes from "@/components/aportes/SelectorDeCantidadDeAportes";
import { cantidadDeAportes } from "@/lib/campanas/paginacion";

export function useCantidadPorPagina() {
  return cantidadDeAportes(useSearchParams().get("cantidad"));
}

export default function CantidadPorPagina({ nombre = "Aportes", servidor = false, onCambiar, presentacion = "normal" }: {
  nombre?: string; servidor?: boolean; onCambiar?: () => void; presentacion?: "normal" | "barra";
}) {
  const parametros = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();
  return <SelectorDeCantidadDeAportes nombre={nombre} cantidad={cantidadDeAportes(parametros.get("cantidad"))} presentacion={presentacion} onCambiar={(cantidad) => {
    const consulta = new URLSearchParams(parametros.toString());
    consulta.set("cantidad", cantidad);
    consulta.delete("pagina");
    if (servidor) router.push(`${ruta}?${consulta}`);
    else window.history.replaceState(null, "", `${ruta}?${consulta}`);
    onCambiar?.();
  }} />;
}
