"use client";

// Barras horizontales con desplazamiento interno para listas largas y tooltip uniforme.

import { useId, useState } from "react";

export type BarraHorizontal = {
  clave: string;
  etiqueta: string;
  valor: number;
  color?: "brand" | "brand-light" | "warning" | "orange" | "error";
};

const COLOR: Record<NonNullable<BarraHorizontal["color"]>, string> = {
  brand: "var(--color-brand-600)",
  "brand-light": "var(--color-brand-300)",
  warning: "var(--color-warning-400)",
  orange: "#f97316",
  error: "var(--color-error-500)",
};

const nf = new Intl.NumberFormat("es-MX");

export default function BarrasHorizontales({
  datos,
  vacio,
  descripcion,
  alturaMaxima = "max-h-72",
}: {
  datos: BarraHorizontal[];
  vacio: string;
  descripcion: string;
  alturaMaxima?: string;
}) {
  const [activo, setActivo] = useState<string | null>(null);
  const idDetalle = useId();
  const maximo = Math.max(1, ...datos.map((dato) => dato.valor));
  const total = datos.reduce((suma, dato) => suma + dato.valor, 0);
  const seleccionado = datos.find((dato) => dato.clave === activo);

  if (total === 0) {
    return <p className="rounded-lg bg-system-100 p-4 text-center text-[13px] text-system-600">{vacio}</p>;
  }

  return (
    <div className="relative min-w-0" aria-label={descripcion}>
      {/* Fuera del flujo y del contenedor de scroll: mostrar el detalle no
          desplaza las filas ni dispara entradas/salidas repetidas del cursor. */}
      {seleccionado && (
        <span
          id={idDetalle}
          role="tooltip"
          data-reporte-omitir=""
          className="pointer-events-none absolute right-2 top-1 z-20 block w-fit max-w-[min(18rem,calc(100%-1rem))] break-words rounded-lg border border-system-200 bg-white px-3 py-2 text-[12px] shadow-md"
        >
          <span className="block font-semibold text-system-900">{seleccionado.etiqueta}</span>
          <span className="font-mono text-system-600">
            {nf.format(seleccionado.valor)} {seleccionado.valor === 1 ? "aporte" : "aportes"}
          </span>
        </span>
      )}
      <div className={`min-w-0 overflow-y-auto pr-1 ${alturaMaxima}`}>
        <ul className="space-y-3">
          {datos.map((dato) => {
            return (
              <li
                key={dato.clave}
                tabIndex={0}
                aria-describedby={activo === dato.clave ? idDetalle : undefined}
                className="relative grid min-w-0 grid-cols-[minmax(0,8rem)_minmax(0,1fr)_2.25rem] items-center gap-2 rounded-md px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                onMouseEnter={() => setActivo(dato.clave)}
                onMouseLeave={() => setActivo(null)}
                onFocus={() => setActivo(dato.clave)}
                onBlur={() => setActivo(null)}
                onKeyDown={(evento) => { if (evento.key === "Escape") setActivo(null); }}
              >
                <span className="break-words text-[12px] leading-4 text-system-700">{dato.etiqueta}</span>
                <span className="h-3 overflow-hidden rounded-full bg-system-100" aria-hidden="true">
                  <span
                    className="block h-full rounded-full transition-[width] duration-300"
                    style={{
                      width: `${dato.valor === 0 ? 0 : Math.max(3, (dato.valor / maximo) * 100)}%`,
                      backgroundColor: COLOR[dato.color ?? "brand"],
                    }}
                  />
                </span>
                <span className="text-right font-mono text-[12px] font-semibold tabular-nums text-system-900">
                  {nf.format(dato.valor)}
                </span>
              </li>
            );
          })}
        </ul>
        <table className="sr-only">
          <caption>{descripcion}</caption>
          <thead>
            <tr>
              <th scope="col">Categoría</th>
              <th scope="col">Cantidad</th>
            </tr>
          </thead>
          <tbody>
            {datos.map((dato) => (
              <tr key={dato.clave}>
                <th scope="row">{dato.etiqueta}</th>
                <td>{nf.format(dato.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
