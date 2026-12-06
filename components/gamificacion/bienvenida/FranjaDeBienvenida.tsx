// Franja de la semana de bienvenida en Inicio, solo en teléfono (2026-12-05; RF-GAM-106; lienzo «9. Semana de
// bienvenida», tablero B3): en escritorio la tarjeta va en el menú lateral (BienvenidaDelMenu). Lleva a las misiones de
// la primera semana. Server Component.

import Link from "next/link";
import type { SemanaDeBienvenida } from "@/lib/gamificacion/bienvenida-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { Brote } from "./piezas";

const T = TEXTOS.bienvenida;

export default function FranjaDeBienvenida({ semana }: { semana: SemanaDeBienvenida | null }) {
  if (!semana) return null;
  const quedan = semana.dias - semana.dia + 1;
  return (
    <Link
      href="/progreso/misiones#misiones-inicio"
      className="flex items-center gap-3 rounded-lg border border-warning-200 bg-warning-50 px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 md:hidden"
    >
      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-warning-100 text-warning-700">
        <Brote className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-extrabold text-system-900">{T.franja(semana.bonificacion)}</span>
        <span className="block text-[12.5px] text-warning-800">{T.franjaDetalle(quedan, semana.completadas, semana.totalMisiones)}</span>
      </span>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-brand-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </Link>
  );
}
