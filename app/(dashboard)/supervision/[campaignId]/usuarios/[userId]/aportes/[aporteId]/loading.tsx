// Esqueleto mientras el servidor arma la página (Next lo muestra solo; ver ui/Esqueletos).
// Un aporte de una campaña que supervisas.

import PantallaEsqueleto from "@/components/ui/Esqueletos";

export default function Loading() {
  return <PantallaEsqueleto tipo="detalle" etiqueta="Cargando aporte…" className="mx-auto w-full max-w-5xl" />;
}
