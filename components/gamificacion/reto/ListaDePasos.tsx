// Los pasos del Reto del día (2026-12-04; lienzo «6. Reto del día»): cada uno con su campaña y su tipo de dato, y en el
// primero sin cumplir el enlace a aportar. Lo usan el chip, la ventana y la tarjeta de Inicio.

import Link from "next/link";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { PasoDelReto } from "@/lib/gamificacion/reto-tipos";
import { Icono, TRAZOS } from "@/components/gamificacion/celebraciones/piezas";

const T = TEXTOS.reto;

export default function ListaDePasos({
  pasos,
  conEnlace = false,
}: {
  pasos: PasoDelReto[];
  conEnlace?: boolean;
}) {
  const siguiente = pasos.findIndex((p) => !p.cumplidoEn);
  return (
    <ol className="flex flex-col gap-2">
      {pasos.map((paso, i) => {
        const hecho = Boolean(paso.cumplidoEn);
        return (
          <li
            key={`${paso.campanaId}-${paso.tipo}`}
            className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${hecho ? "border-success-200 bg-success-50" : "border-system-200 bg-white"}`}
          >
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold ${hecho ? "bg-success-700 text-white" : "bg-brand-100 text-brand-800"}`}
            >
              {hecho ? (
                <Icono
                  trazo={TRAZOS.palomita}
                  className="h-4 w-4"
                  grosor={2.6}
                />
              ) : (
                i + 1
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold text-system-900">
                {T.pasoCorto(paso.tipo)}
              </span>
              <span className="block truncate text-[12.5px] text-system-600">
                {paso.campana}
              </span>
            </span>
            {hecho ? (
              <span className="text-[12.5px] font-bold text-success-800">
                {T.pasoCumplido}
              </span>
            ) : conEnlace && i === siguiente ? (
              <Link
                href={`/campanas/${paso.campanaId}/aportar`}
                className="shrink-0 rounded-pill bg-success-700 px-3.5 py-1.5 text-[13px] font-bold text-white hover:bg-success-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                {T.aportar(paso.tipo)}
              </Link>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
