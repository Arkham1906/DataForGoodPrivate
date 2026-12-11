"use client";

// Calendario de actividad del revisor. Usa los mismos tonos azules y mantiene los días sin actividad en gris.

import { useMemo, useState } from "react";

export type DiaDeActividad = {
  dia: string;
  aceptados: number;
  rechazados: number;
};

const nf = new Intl.NumberFormat("es-MX");
const fechaLarga = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function fechaDe(dia: string): Date {
  const [anio, mes, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, d));
}

function siguiente(dia: string): string {
  const fecha = fechaDe(dia);
  fecha.setUTCDate(fecha.getUTCDate() + 1);
  return fecha.toISOString().slice(0, 10);
}

function textoFecha(dia: string): string {
  return fechaLarga.format(fechaDe(dia));
}

function intensidad(valor: number, maximo: number): number {
  if (valor <= 0 || maximo <= 0) return 0;
  if (valor / maximo >= 0.75) return 4;
  if (valor / maximo >= 0.5) return 3;
  if (valor / maximo >= 0.25) return 2;
  return 1;
}

const COLOR = [
  "var(--color-system-100)",
  "var(--color-brand-100)",
  "var(--color-brand-300)",
  "var(--color-brand-500)",
  "var(--color-brand-700)",
];

export default function MapaDeCalor({
  desde,
  hasta,
  dias,
  vacio,
  descripcion,
}: {
  desde: string;
  hasta: string;
  dias: DiaDeActividad[];
  vacio: string;
  descripcion: string;
}) {
  const [activo, setActivo] = useState<DiaDeActividad | null>(null);
  const { celdas, semanas, etiquetasMes } = useMemo(() => {
    if (!desde || !hasta || desde > hasta) return { celdas: [], semanas: 0, etiquetasMes: [] as { semana: number; texto: string }[] };
    const porDia = new Map(dias.map((dia) => [dia.dia, dia]));
    const inicio = fechaDe(desde);
    const desplazamiento = inicio.getUTCDay();
    const celdas: (DiaDeActividad & { semana: number; fila: number })[] = [];
    const etiquetasMes: { semana: number; texto: string }[] = [];
    let dia = desde;
    let ultimoMes = "";
    while (dia <= hasta) {
      const fecha = fechaDe(dia);
      const offset = Math.round((fecha.getTime() - inicio.getTime()) / 86_400_000);
      const semana = Math.floor((offset + desplazamiento) / 7);
      const mes = dia.slice(0, 7);
      if (mes !== ultimoMes) {
        etiquetasMes.push({
          semana,
          texto: new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" }).format(fecha).replace(/\./g, ""),
        });
        ultimoMes = mes;
      }
      const dato = porDia.get(dia) ?? { dia, aceptados: 0, rechazados: 0 };
      celdas.push({ ...dato, semana, fila: fecha.getUTCDay() });
      dia = siguiente(dia);
    }
    const ultimaSemana = celdas.length > 0 ? celdas[celdas.length - 1].semana : -1;
    return { celdas, semanas: ultimaSemana + 1, etiquetasMes };
  }, [desde, hasta, dias]);

  const maximo = Math.max(0, ...celdas.map((dia) => dia.aceptados + dia.rechazados));
  if (celdas.length === 0 || maximo === 0) {
    return <p className="rounded-lg bg-system-100 p-4 text-center text-[13px] text-system-600">{vacio}</p>;
  }

  return (
    <figure className="relative min-w-0" aria-label={descripcion}>
      <div className="overflow-x-auto pb-2">
        <div className="min-w-max">
          <div className="relative mb-1 h-4" style={{ width: `${semanas * 18}px` }} aria-hidden="true">
            {etiquetasMes.map((etiqueta, i) => (
              <span
                key={`${etiqueta.semana}-${i}`}
                className="absolute top-0 text-[10px] capitalize text-system-500"
                style={{ left: `${etiqueta.semana * 18}px` }}
              >
                {etiqueta.texto}
              </span>
            ))}
          </div>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${semanas}, 14px)`, gridTemplateRows: "repeat(7, 14px)", gap: "4px" }}>
            {celdas.map((dia) => {
              const total = dia.aceptados + dia.rechazados;
              return (
                <div
                  key={dia.dia}
                  tabIndex={0}
                  className="size-3.5 rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  style={{
                    backgroundColor: COLOR[intensidad(total, maximo)],
                    gridColumn: dia.semana + 1,
                    gridRow: dia.fila + 1,
                  }}
                  onMouseEnter={() => setActivo(dia)}
                  onMouseLeave={() => setActivo(null)}
                  onFocus={() => setActivo(dia)}
                  onBlur={() => setActivo(null)}
                  aria-label={`${textoFecha(dia.dia)}: ${nf.format(dia.aceptados)} aceptados, ${nf.format(dia.rechazados)} rechazados, ${nf.format(total)} revisiones`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-1 text-[10.5px] text-system-500" aria-label="Leyenda de menor a mayor actividad">
        <span>Menos</span>
        {COLOR.map((color, i) => (
          <span key={color} aria-hidden="true" className="size-3 rounded-[3px]" style={{ backgroundColor: color }} />
        ))}
        <span>Más</span>
      </div>

      {activo && (
        <div
          role="tooltip"
          className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 rounded-lg border border-system-200 bg-white px-3 py-2 text-[12px] shadow-md"
        >
          <p className="font-semibold capitalize text-system-900">{textoFecha(activo.dia)}</p>
          <p className="mt-1 text-system-700">Aceptados: <span className="font-mono font-semibold">{nf.format(activo.aceptados)}</span></p>
          <p className="text-system-700">Rechazados: <span className="font-mono font-semibold">{nf.format(activo.rechazados)}</span></p>
          <p className="text-system-700">Total: <span className="font-mono font-semibold">{nf.format(activo.aceptados + activo.rechazados)}</span></p>
        </div>
      )}

      <table className="sr-only">
        <caption>{descripcion}</caption>
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            <th scope="col">Aceptados</th>
            <th scope="col">Rechazados</th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {celdas.map((dia) => (
            <tr key={dia.dia}>
              <th scope="row">{textoFecha(dia.dia)}</th>
              <td>{nf.format(dia.aceptados)}</td>
              <td>{nf.format(dia.rechazados)}</td>
              <td>{nf.format(dia.aceptados + dia.rechazados)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
