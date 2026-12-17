"use client";

import { Children, isValidElement, useState, type ReactNode } from "react";
import CantidadPorPagina, { useCantidadPorPagina } from "./CantidadPorPagina";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";

/** Para listados completos que reciben sus tarjetas desde el servidor o desde un filtro local. */
export default function ListaPaginada({ children, className, nombre = "Aportes", como = "div" }: {
  children: ReactNode; className?: string; nombre?: string; como?: "div" | "ul";
}) {
  const Contenedor = como;
  const filas = Children.toArray(children);
  const firma = filas.map((fila, i) => isValidElement(fila) ? fila.key ?? i : i).join("|");
  const [seleccion, setSeleccion] = useState({ firma, pagina: 1 });
  const porPagina = useCantidadPorPagina();
  const pagina = Math.min(seleccion.firma === firma ? seleccion.pagina : 1, Math.max(1, Math.ceil(filas.length / porPagina)));
  return <>
    {filas.length > 0 && <div className="mb-3 flex justify-end"><CantidadPorPagina nombre={nombre} presentacion="barra" onCambiar={() => setSeleccion({ firma, pagina: 1 })} /></div>}
    <Contenedor className={className}>{filas.slice((pagina - 1) * porPagina, pagina * porPagina)}</Contenedor>
    <PaginacionDeCampanas pagina={pagina} total={filas.length} porPagina={porPagina} nombre={nombre.toLowerCase()} alCambiar={(pagina) => setSeleccion({ firma, pagina })} />
  </>;
}
