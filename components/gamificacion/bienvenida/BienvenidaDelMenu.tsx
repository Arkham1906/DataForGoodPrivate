"use client";

// Semana de bienvenida en el menú lateral (2026-12-05; RF-GAM-106; lienzo «9. Semana de bienvenida», tablero B): lo
// que suma y en qué día va. Va debajo del potenciador activo, con el mismo patrón pero en ámbar para no confundirse
// con él. Con un potenciador activo dice el total (se suman, decisión del 5 dic); el tiempo ya lo muestra el
// potenciador. Solo en escritorio: en teléfono va la franja de Inicio (FranjaDeBienvenida). Desaparece el día 8.

import type { SemanaDeBienvenida } from "@/lib/gamificacion/bienvenida-tipos";
import type { ResumenDePotenciadores } from "@/lib/gamificacion/progreso-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { useSegundosDelPotenciador } from "../useSegundosDelPotenciador";
import { Brote, DiasDeLaSemana } from "./piezas";

const T = TEXTOS.bienvenida;

export default function BienvenidaDelMenu({ semana, potenciadores }: { semana: SemanaDeBienvenida | null; potenciadores: ResumenDePotenciadores | null }) {
  const activo = potenciadores?.activo ?? null;
  const segundos = useSegundosDelPotenciador(activo);
  if (!semana) return null;
  const conPotenciador = activo !== null && segundos > 0;
  return (
    <section aria-labelledby="bienvenida-del-menu" className="mt-4 rounded-lg border border-warning-200 bg-warning-50 p-3 max-md:hidden">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-warning-100 text-warning-700">
          <Brote className="h-[22px] w-[22px]" />
        </span>
        <div>
          <h2 id="bienvenida-del-menu" className="text-[12.5px] font-bold text-warning-800">
            {T.menuTitulo}
          </h2>
          <p className="text-[19px] font-extrabold leading-tight text-system-900">{T.suma(semana.bonificacion)}</p>
        </div>
      </div>
      <div className="mt-2.5">
        <DiasDeLaSemana dia={semana.dia} dias={semana.dias} etiqueta={T.diasAria(semana.dia, semana.dias)} />
      </div>
      {conPotenciador && (
        <p className="mt-2 border-t border-warning-200 pt-2 text-[12.5px] font-semibold leading-snug text-warning-800">
          {T.conPotenciador(semana.bonificacion + activo.bonificacion)}
        </p>
      )}
    </section>
  );
}
