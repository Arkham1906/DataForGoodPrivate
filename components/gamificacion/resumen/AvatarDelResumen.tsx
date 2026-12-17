"use client";

// Tarjeta del avatar en el Resumen (2026-12-17; lienzo «Resumen: Mi progreso de un vistazo», opción «B simplificada»):
// el centro de la pantalla, para que la persona quiera explorar Mi progreso. «Rango N de M», el nombre del rango, la
// figura de cuerpo entero (FiguraDelAvatar, de frente y sin giro) dentro de un anillo con el avance al siguiente rango
// (sin números a la vista; el lector de pantalla los lee), cuántos objetos tiene, cuándo llega su próxima etapa y dos
// enlaces: Avatar y Rangos. Los datos llegan del servidor (la misma lectura que la pantalla Avatar).

import Link from "next/link";
import type { Apariencia, CapasDelManifiesto } from "@/lib/gamificacion/avatar-figura";
import { TEXTOS } from "@/lib/gamificacion/textos";
import Ayuda from "../Ayuda";
import FiguraDelAvatar from "../FiguraDelAvatar";

const T = TEXTOS.resumen;
const M = TEXTOS.resumen.mosaico;
const RADIO = 46;
const VUELTA = 2 * Math.PI * RADIO;

export type DatosDelAvatarDelResumen = {
  apariencia: Apariencia;
  etapa: number;
  capas: CapasDelManifiesto;
  huella: string;
  rango: { numero: number; total: number; nombre: string };
  /** Requisitos del siguiente rango; null en el último. */
  siguiente: { cumplidos: number; activos: number } | null;
  objetos: { tiene: number; total: number };
  /** Rango en que cambia la etapa; null si ya no cambia. */
  proximaEtapa: number | null;
  rutas: { avatar: string | null; rangos: string | null };
};

export default function AvatarDelResumen({ datos, className = "" }: { datos: DatosDelAvatarDelResumen; className?: string }) {
  const { siguiente } = datos;
  const avance = siguiente ? siguiente.cumplidos / Math.max(1, siguiente.activos) : 1;
  const etiquetaDelAnillo = siguiente ? M.anillo(siguiente.cumplidos, siguiente.activos) : M.anilloCompleto;

  return (
    <section
      aria-labelledby="resumen-avatar"
      className={`flex min-w-0 flex-col overflow-hidden rounded-lg border border-system-200 bg-white shadow-sm ${className}`}
    >
      <div className="flex flex-1 flex-col items-center bg-[radial-gradient(circle_at_50%_72%,var(--color-brand-100),var(--color-brand-50)_55%,white)] px-5 pt-5">
        <p className="flex items-center gap-1 text-12 font-bold text-brand-800">
          {T.rango(datos.rango.numero, datos.rango.total)}
          <Ayuda concepto="rango" />
        </p>
        <h2 id="resumen-avatar" className="mt-1 text-center text-28 font-extrabold leading-[1.1] text-brand-700 max-md:text-20">
          {datos.rango.nombre}
        </h2>
        <div role="img" aria-label={etiquetaDelAnillo} className="relative mt-3 aspect-[17/18] w-full max-w-[280px]">
          <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-x-0 top-[6%] mx-auto w-[92%] -rotate-90">
            <circle cx="50" cy="50" r={RADIO} fill="none" strokeWidth="2.5" className="stroke-white" />
            <circle
              cx="50"
              cy="50"
              r={RADIO}
              fill="none"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={`${VUELTA * avance} ${VUELTA}`}
              className="stroke-brand-600"
            />
          </svg>
          <FiguraDelAvatar
            apariencia={datos.apariencia}
            etapa={datos.etapa}
            capas={datos.capas}
            huella={datos.huella}
            className="relative h-full w-full"
          />
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-system-200 px-5 py-4">
        <p className="text-12 text-system-600">
          {M.objetos(datos.objetos.tiene, datos.objetos.total)} ·{" "}
          {datos.proximaEtapa ? M.proximaEtapa(datos.proximaEtapa) : M.todasLasEtapas}
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {datos.rutas.avatar && (
            <Link href={datos.rutas.avatar} className="rounded text-12 font-semibold text-brand-600 hover:text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              {M.personaliza} <span aria-hidden="true">›</span>
            </Link>
          )}
          {datos.rutas.rangos && (
            <Link href={datos.rutas.rangos} className="rounded text-12 font-semibold text-brand-600 hover:text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              {M.verCamino} <span aria-hidden="true">›</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
