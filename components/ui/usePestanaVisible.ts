"use client";

import { useEffect, useRef } from "react";

export function usePestanaVisible<Elemento extends HTMLElement>(seleccion: string | null) {
  const barra = useRef<Elemento>(null);

  useEffect(() => {
    const contenedor = barra.current;
    const pestana = contenedor?.querySelector('[aria-selected="true"], [aria-current="page"]');
    if (!contenedor || !pestana || contenedor.scrollWidth <= contenedor.clientWidth) return;

    const visible = contenedor.getBoundingClientRect();
    const seleccionada = pestana.getBoundingClientRect();
    if (seleccionada.left < visible.left) {
      contenedor.scrollLeft += seleccionada.left - visible.left;
    } else if (seleccionada.right > visible.right) {
      contenedor.scrollLeft += seleccionada.right - visible.right;
    }
  }, [seleccion]);

  return barra;
}
