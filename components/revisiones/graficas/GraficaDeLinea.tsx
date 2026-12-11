"use client";

// Evolución de una mediana temporal. Los periodos sin decisiones quedan como huecos, no como cero.

import { useState } from "react";
import { duracion } from "@/lib/duracion";
import type { PuntoDeMediana } from "@/lib/series-de-tiempo";

const nf = new Intl.NumberFormat("es-MX");

function etiquetaDelTiempo(segundos: number): string {
  if (segundos < 60) return `${nf.format(Math.round(segundos))} s`;
  if (segundos < 3600) return `${nf.format(Math.round(segundos / 60))} min`;
  return duracion(segundos);
}

function puntosVisibles(total: number, maximo: number): boolean[] {
  const paso = Math.max(1, Math.ceil(total / maximo));
  return Array.from({ length: total }, (_, i) => (total - 1 - i) % paso === 0);
}

export default function GraficaDeLinea({
  datos,
  vacio,
  descripcion,
}: {
  datos: PuntoDeMediana[];
  vacio: string;
  descripcion: string;
}) {
  const [activo, setActivo] = useState<number | null>(null);
  const observados = datos.filter((dato) => dato.mediana !== null);
  const maximo = Math.max(0, ...observados.map((dato) => dato.mediana ?? 0));
  const tope = maximo <= 0 ? 1 : Math.ceil(maximo / 60) * 60;
  const ancho = 640;
  const alto = 220;
  const margen = { izquierda: 58, derecha: 12, arriba: 14, abajo: 40 };
  const internoAncho = ancho - margen.izquierda - margen.derecha;
  const internoAlto = alto - margen.arriba - margen.abajo;
  const x = (i: number) => margen.izquierda + (datos.length <= 1 ? internoAncho / 2 : (i / (datos.length - 1)) * internoAncho);
  const y = (valor: number) => margen.arriba + internoAlto - (valor / tope) * internoAlto;
  const visibles = puntosVisibles(datos.length, 7);
  const segmentos: { puntos: [number, number][]; inicio: number }[] = [];
  let actual: { puntos: [number, number][]; inicio: number } | null = null;

  datos.forEach((dato, i) => {
    if (dato.mediana === null) {
      if (actual) segmentos.push(actual);
      actual = null;
      return;
    }
    const punto: [number, number] = [x(i), y(dato.mediana)];
    if (actual) actual.puntos.push(punto);
    else actual = { puntos: [punto], inicio: i };
  });
  if (actual) segmentos.push(actual);

  if (observados.length === 0) {
    return <p className="rounded-lg bg-system-100 p-4 text-center text-[13px] text-system-600">{vacio}</p>;
  }

  const elegido = activo === null ? null : datos[activo];

  return (
    <figure className="relative min-w-0" aria-label={descripcion}>
      <svg
        viewBox={`0 0 ${ancho} ${alto}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label={descripcion}
        onMouseLeave={() => setActivo(null)}
      >
        {[0, 0.5, 1].map((fraccion) => {
          const yy = margen.arriba + internoAlto * (1 - fraccion);
          return (
            <g key={fraccion}>
              <line
                x1={margen.izquierda}
                x2={ancho - margen.derecha}
                y1={yy}
                y2={yy}
                stroke="var(--color-system-200)"
                strokeDasharray="3 4"
              />
              <text x={margen.izquierda - 8} y={yy + 4} textAnchor="end" fontSize="11" fill="var(--color-system-500)">
                {etiquetaDelTiempo(tope * fraccion)}
              </text>
            </g>
          );
        })}

        {segmentos.map((segmento) => {
          const linea = segmento.puntos.map(([xx, yy], i) => `${i === 0 ? "M" : "L"}${xx},${yy}`).join(" ");
          const area = `${linea} L${segmento.puntos.at(-1)?.[0]},${margen.arriba + internoAlto} L${segmento.puntos[0][0]},${margen.arriba + internoAlto} Z`;
          return (
            <g key={segmento.inicio}>
              <path d={area} fill="url(#linea-de-revision)" opacity="0.28" />
              <path d={linea} fill="none" stroke="var(--color-brand-600)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })}

        <defs>
          <linearGradient id="linea-de-revision" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand-300)" stopOpacity="0.75" />
            <stop offset="100%" stopColor="var(--color-brand-50)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {datos.map((dato, i) =>
          dato.mediana === null ? null : (
            <g key={dato.inicio}>
              <circle
                cx={x(i)}
                cy={y(dato.mediana)}
                r={activo === i ? 6 : 4}
                fill="var(--color-brand-600)"
                stroke="white"
                strokeWidth="2"
                className="cursor-default"
                onMouseEnter={() => setActivo(i)}
                onFocus={() => setActivo(i)}
                tabIndex={0}
                aria-label={`${dato.detalle}: ${etiquetaDelTiempo(dato.mediana)}, ${nf.format(dato.cantidad)} decisiones`}
              />
              {visibles[i] && (
                <text
                  x={x(i)}
                  y={alto - 12}
                  textAnchor={i === 0 ? "start" : i === datos.length - 1 ? "end" : "middle"}
                  fontSize="10"
                  fill="var(--color-system-500)"
                >
                  {dato.eje}
                </text>
              )}
            </g>
          ),
        )}
      </svg>

      {elegido?.mediana !== null && elegido && (
        <div
          role="tooltip"
          className="pointer-events-none absolute right-2 top-2 rounded-lg border border-system-200 bg-white px-3 py-2 text-[12px] shadow-md"
        >
          <p className="font-semibold text-system-900">{elegido.detalle}</p>
          <p className="mt-1 font-mono text-system-700">
            Mediana: <span className="font-semibold text-system-900">{etiquetaDelTiempo(elegido.mediana)}</span>
          </p>
          <p className="text-system-500">{nf.format(elegido.cantidad)} decisiones</p>
        </div>
      )}

      <table className="sr-only">
        <caption>{descripcion}</caption>
        <thead>
          <tr>
            <th scope="col">Periodo</th>
            <th scope="col">Mediana</th>
            <th scope="col">Decisiones</th>
          </tr>
        </thead>
        <tbody>
          {datos.map((dato) => (
            <tr key={dato.inicio}>
              <th scope="row">{dato.detalle}</th>
              <td>{dato.mediana === null ? "Sin decisiones" : etiquetaDelTiempo(dato.mediana)}</td>
              <td>{nf.format(dato.cantidad)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
