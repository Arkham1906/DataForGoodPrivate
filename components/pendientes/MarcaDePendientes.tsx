// Los puntos rojos conservan la exclamación únicamente en los menús laterales.
export default function MarcaDePendientes({ cantidad = 0, texto, enEsquina = false, enMenuLateral = false, className = "" }: {
  cantidad?: number;
  texto?: string;
  enEsquina?: boolean;
  enMenuLateral?: boolean;
  className?: string;
}) {
  if (cantidad <= 0) return null;

  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-pill bg-error-700 ${enMenuLateral ? "min-w-5 px-1.5 py-0.5 font-mono text-11 font-bold leading-4 text-white" : "h-2.5 w-2.5"} ${enEsquina ? "aviso-pendiente pointer-events-none absolute top-2 right-2 z-20 ring-2 ring-white" : ""} ${className}`}>
      {enMenuLateral && <span aria-hidden="true">!</span>}
      <span className="sr-only">{cantidad} {texto ?? (cantidad === 1 ? "pendiente" : "pendientes")}</span>
    </span>
  );
}
