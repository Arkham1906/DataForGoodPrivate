import { EsqueletoDeFilas, EsqueletoDeFiltros } from "@/components/ui/Esqueletos";

export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Cargando aportes…</span>
      <div aria-hidden="true">
        <EsqueletoDeFiltros />
        <EsqueletoDeFilas />
      </div>
    </div>
  );
}
