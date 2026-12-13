"use client";

// Dona accesible para las distribuciones del tablero del revisor. Cada segmento conserva su valor,
// porcentaje y tooltip; el centro muestra el total.

import { useState } from "react";

export type SegmentoCircular = {
  etiqueta: string;
  valor: number;
  color: "brand" | "brand-light" | "error" | "warning" | "system" | "system-light";
};

const COLOR: Record<SegmentoCircular["color"], string> = {
  brand: "var(--color-brand-600)",
  "brand-light": "var(--color-brand-300)",
  error: "var(--color-error-500)",
  warning: "var(--color-warning-400)",
  system: "var(--color-system-500)",
  // Gris claro para "Otros estados" en el inicio del SuperUsuario (2026-12-13).
  "system-light": "var(--color-system-300)",
};

const nf = new Intl.NumberFormat("es-MX");
const porcentaje = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

export default function GraficaCircular({
  datos,
  vacio,
  descripcion,
}: {
  datos: SegmentoCircular[];
  vacio: string;
  descripcion: string;
}) {
  const [activo, setActivo] = useState<number | null>(null);
  const total = datos.reduce((suma, dato) => suma + dato.valor, 0);
  const segmentos = datos.map((dato, i) => {
    const inicio = datos.slice(0, i).reduce((suma, anterior) => suma + (total === 0 ? 0 : (anterior.valor / total) * 100), 0);
    const fin = inicio + (total === 0 ? 0 : (dato.valor / total) * 100);
    return { ...dato, inicio, fin };
  });
  const elegido = activo === null ? null : segmentos[activo];

  if (total === 0) {
    return <p className="rounded-lg bg-system-100 p-4 text-center text-13 text-system-600">{vacio}</p>;
  }

  return (
    <div className="grid min-w-0 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <figure className="relative mx-auto h-44 w-44 max-w-full" aria-label={descripcion}>
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90 overflow-visible" role="img" aria-label={descripcion}>
          <circle cx="60" cy="60" r="46" fill="none" stroke="var(--color-system-100)" strokeWidth="17" />
          {segmentos.map((dato, i) =>
            dato.valor > 0 ? (
              <circle
                key={dato.etiqueta}
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke={COLOR[dato.color]}
                strokeWidth={activo === i ? 20 : 17}
                strokeDasharray={`${dato.fin - dato.inicio} ${100 - (dato.fin - dato.inicio)}`}
                strokeDashoffset={-dato.inicio}
                pathLength="100"
                className="cursor-default transition-[stroke-width] duration-150"
                onMouseEnter={() => setActivo(i)}
                onMouseLeave={() => setActivo(null)}
                onFocus={() => setActivo(i)}
                onBlur={() => setActivo(null)}
                tabIndex={0}
                aria-label={`${dato.etiqueta}: ${nf.format(dato.valor)}, ${porcentaje.format((dato.valor / total) * 100)} por ciento`}
              />
            ) : null,
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-xl font-bold tabular-nums text-system-900">{nf.format(total)}</span>
          <span className="text-11 text-system-500">total</span>
        </div>
        {elegido && (
          <div
            role="tooltip"
            className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-2 rounded-lg border border-system-200 bg-white px-3 py-2 text-12 shadow-md"
          >
            <p className="font-semibold text-system-900">{elegido.etiqueta}</p>
            <p className="whitespace-nowrap font-mono text-system-600">
              {nf.format(elegido.valor)} · {porcentaje.format((elegido.valor / total) * 100)}%
            </p>
          </div>
        )}
      </figure>

      <ul className="min-w-0 space-y-2 text-12" aria-label="Leyenda">
        {segmentos.map((dato, i) => (
          <li
            key={dato.etiqueta}
            className={`flex items-start justify-between gap-3 rounded-md px-2 py-1.5 ${activo === i ? "bg-system-100" : ""}`}
            onMouseEnter={() => setActivo(i)}
            onMouseLeave={() => setActivo(null)}
          >
            <span className="inline-flex min-w-0 items-center gap-2 text-system-700">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: COLOR[dato.color] }} />
              <span className="break-words">{dato.etiqueta}</span>
            </span>
            <span className="shrink-0 text-right font-mono text-system-900">
              {nf.format(dato.valor)} <span className="text-system-500">({porcentaje.format((dato.valor / total) * 100)}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
