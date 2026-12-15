// Secciones de los tableros del panel ordenados de lo general a lo específico (2026-11-30, a pedido del usuario:
// /usuarios/dashboard y /sistema/campanas/dashboard). Cada sección dice de cuándo son sus datos ("hoy" o el periodo
// elegido) y lleva bloques con su subtítulo. Una sola columna, como el resto del panel.

import type { ReactNode } from "react";

import { TituloDeSeccion } from "@/components/sistema/ui";

/**
 * Una sección principal: su título dice si es del periodo o de hoy. Sin `cuando` (2026-12-14, tablero de organizaciones),
 * cuando sus bloques son de momentos distintos y cada uno lo dice en su título.
 */
export function Seccion({ titulo, cuando, children }: { titulo: string; cuando?: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <TituloDeSeccion>
        {titulo}
        {cuando ? <span className="font-normal text-system-500"> · {cuando}</span> : null}
      </TituloDeSeccion>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

/**
 * Un bloque dentro de una sección, en su propia tarjeta (2026-12-05, a pedido del usuario: "no se llega a notar bien qué
 * es cada cosa"). Todo lo que muestra un tablero va dentro de un Bloque; sin `titulo`, solo la tarjeta (p. ej. la
 * gráfica de una sección cuyo título ya la nombra).
 */
export function Bloque({ titulo, nota, children }: { titulo?: string; nota?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border border-system-200 bg-white p-4 shadow-sm md:p-5">
      {titulo ? (
        <h3 className="mb-3 border-b border-system-100 pb-2.5 text-13 font-semibold text-system-800">{titulo}</h3>
      ) : null}
      {children}
      {nota ? <p className="mt-3 text-12 text-system-500">{nota}</p> : null}
    </div>
  );
}

export function Vacio({ children }: { children: string }) {
  return <p className="text-12 text-system-600">{children}</p>;
}

/** Redondeado, pero sin decir 100% si falta alguno ni 0% si hay alguno. */
export function porcentaje(parte: number, total: number): number {
  if (total <= 0 || parte <= 0) return 0;
  return Math.min(parte < total ? 99 : 100, Math.max(1, Math.round((parte / total) * 100)));
}

export const CLASE_ENLACE = "font-semibold text-brand-600 hover:underline";
