// Piezas de la semana de bienvenida (2026-12-05; lienzo «9. Semana de bienvenida»): el brote y los días de la semana.
// Las usan la celebración, la tarjeta del menú lateral y la franja de Inicio.

/** Brote: el símbolo de la semana de bienvenida. */
export function Brote({ className = "h-5 w-5", grosor = 2 }: { className?: string; grosor?: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className} fill="none" stroke="currentColor" strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21v-8 M12 13c0-4 3-7 8-7 0 4-3 7-8 7z M12 15c0-3-2.5-5.5-7-5.5 0 3 2.5 5.5 7 5.5z" />
    </svg>
  );
}

/**
 * Un círculo por día: los pasados en verde, el de hoy con borde, los que faltan en gris. `etiqueta` lo dice en texto
 * («Día 3 de 7 de tu semana de bienvenida»): el color no va solo.
 */
export function DiasDeLaSemana({ dia, dias, etiqueta, oscuro = false }: { dia: number; dias: number; etiqueta: string; oscuro?: boolean }) {
  return (
    <ol aria-label={etiqueta} className="flex gap-1.5">
      {Array.from({ length: dias }, (_, i) => {
        const n = i + 1;
        const clase =
          n < dia
            ? "bg-success-700 text-white"
            : n === dia
              ? oscuro
                ? "border-2 border-white bg-transparent text-white"
                : "border-2 border-brand-600 bg-white text-brand-800"
              : oscuro
                ? "bg-white/15 text-white/70"
                : "bg-system-100 text-system-500";
        return (
          <li key={n} aria-hidden="true" className={`grid h-5 w-5 place-items-center rounded-full font-mono text-[10px] font-extrabold ${clase}`}>
            {n}
          </li>
        );
      })}
    </ol>
  );
}
