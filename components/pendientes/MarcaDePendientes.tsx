export default function MarcaDePendientes({ cantidad = 0, texto, enEsquina = false, className = "" }: {
  cantidad?: number;
  texto?: string;
  enEsquina?: boolean;
  className?: string;
}) {
  if (cantidad <= 0) return null;

  return (
    <span className={`inline-flex min-w-5 shrink-0 items-center justify-center rounded-pill bg-error-700 px-1.5 py-0.5 font-mono text-[10.5px] font-bold leading-4 text-white ${enEsquina ? "aviso-pendiente pointer-events-none absolute top-2 right-2 z-20 ring-2 ring-white" : ""} ${className}`}>
      <span aria-hidden="true">!</span>
      <span className="sr-only">{cantidad} {texto ?? (cantidad === 1 ? "pendiente" : "pendientes")}</span>
    </span>
  );
}
