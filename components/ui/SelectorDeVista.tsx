"use client";

export default function SelectorDeVista({
  cuadricula,
  onCambiar,
  etiqueta = "Cambiar vista",
  className = "",
  enBarra = false,
}: {
  cuadricula: boolean;
  onCambiar: (cuadricula: boolean) => void;
  etiqueta?: string;
  className?: string;
  enBarra?: boolean;
}) {
  return (
    <div role="group" aria-label={etiqueta} className={`flex shrink-0 items-center ${enBarra ? "h-[38px] gap-0.5 p-0.5 max-md:h-11" : "gap-1 p-1"} rounded-lg border border-system-300 bg-system-100 ${className}`}>
      {[false, true].map((vista) => {
        const activo = cuadricula === vista;
        const titulo = vista ? "Vista cuadriculada" : "Vista de lista";
        return (
          <button
            key={String(vista)}
            type="button"
            aria-label={titulo}
            aria-pressed={activo}
            title={titulo}
            onClick={() => onCambiar(vista)}
            className={`inline-flex ${enBarra ? "size-8 max-md:size-9" : "size-9 max-md:size-11"} shrink-0 items-center justify-center rounded-md border border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${activo ? "bg-brand-600 text-white" : "bg-transparent text-system-600 hover:bg-white hover:text-system-900"}`}
          >
            {vista ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
                <rect x="4" y="4" width="6" height="6" rx="1" />
                <rect x="14" y="4" width="6" height="6" rx="1" />
                <rect x="4" y="14" width="6" height="6" rx="1" />
                <rect x="14" y="14" width="6" height="6" rx="1" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" strokeLinecap="round" />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
