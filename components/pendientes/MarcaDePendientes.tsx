export default function MarcaDePendientes({ cantidad = 0, texto, className = "" }: {
  cantidad?: number;
  texto?: string;
  className?: string;
}) {
  if (cantidad <= 0) return null;

  return (
    <span className={`inline-flex min-w-5 shrink-0 items-center justify-center rounded-pill bg-error-700 px-1.5 py-0.5 font-mono text-[10.5px] font-bold leading-4 text-white ${className}`}>
      <span aria-hidden="true">{cantidad > 99 ? "99+" : cantidad}</span>
      <span className="sr-only">{cantidad} {texto ?? (cantidad === 1 ? "pendiente" : "pendientes")}</span>
    </span>
  );
}
