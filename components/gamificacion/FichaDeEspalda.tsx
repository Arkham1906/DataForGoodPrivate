"use client";

// Ficha de un objeto de espalda (2026-12-03; lienzo «Avatar e inventario» aprobado el 29 nov): la figura de frente y de
// espalda, lado a lado, con ese objeto puesto y lo demás como está en el borrador. Es la única vista de espalda de la
// pantalla (decisión del 28 nov). Ventana nativa <dialog>: Esc o «Cerrar» la cierran y el foco vuelve a quien la abrió
// (EditorDeAvatar). «Ponérmela» o «Quitármela» cambia el borrador y cierra; no guarda. Texto en TEXTOS.avatar.pantalla.ficha.

import { useLayoutEffect, useRef } from "react";
import type { Apariencia, CapasDelManifiesto } from "@/lib/gamificacion/avatar-figura";
import type { ObjetoDelAvatar } from "@/lib/gamificacion/objetos-avatar";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { buttonClasses } from "@/components/ui/Button";
import FiguraDelAvatar from "./FiguraDelAvatar";

const T = TEXTOS.avatar.pantalla;
const ENFOQUE = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

export default function FichaDeEspalda({
  objeto,
  apariencia,
  puesto,
  etapa,
  capas,
  huella,
  alCambiar,
  alCerrar,
}: {
  objeto: ObjetoDelAvatar;
  /** Apariencia del borrador: la ficha le pone este objeto en la espalda. */
  apariencia: Apariencia;
  /** ¿Lo lleva puesto en el borrador? Decide «Ponérmela» o «Quitármela». */
  puesto: boolean;
  etapa: number;
  capas: CapasDelManifiesto;
  huella: string;
  alCambiar: (clave: string | null) => void;
  alCerrar: () => void;
}) {
  const ventana = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const v = ventana.current;
    if (v && !v.open) v.showModal();
  }, []);

  const conElObjeto: Apariencia = { ...apariencia, espalda: objeto.clave };
  const origen = objeto.origen === "sorpresa" ? T.ficha.sorpresa : T.rango(objeto.rango ?? 0);

  return (
    <dialog
      ref={ventana}
      aria-labelledby="ficha-de-espalda"
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      className="avatar-ficha m-auto w-[calc(100%-2rem)] max-w-[560px] rounded-2xl border-0 bg-white p-0 text-system-900 shadow-2xl backdrop:bg-system-900/45"
    >
      <div className="space-y-4 p-6 max-md:p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11.5px] font-bold uppercase tracking-wide text-brand-700">{T.ficha.origen(origen)}</p>
            <h2 id="ficha-de-espalda" className="mt-0.5 text-xl font-extrabold">
              {objeto.nombre}
            </h2>
          </div>
          <button
            type="button"
            onClick={alCerrar}
            aria-label={T.ficha.cerrar}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-system-200 bg-white text-xl hover:bg-system-100 ${ENFOQUE}`}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(["frente", "espalda"] as const).map((vista) => (
            <figure key={vista} className="m-0 flex flex-col items-center gap-1.5 rounded-xl bg-system-100 px-2 pb-2.5 pt-3">
              <div className="aspect-[3/4] w-full max-w-[190px]">
                <FiguraDelAvatar apariencia={conElObjeto} etapa={etapa} capas={capas} huella={huella} vista={vista} conCompania={false} className="h-full w-full" />
              </div>
              <figcaption className="text-[12.5px] font-semibold text-system-700">{vista === "frente" ? T.ficha.deFrente : T.ficha.deEspalda}</figcaption>
            </figure>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={alCerrar} className={buttonClasses("secondary", "md", "min-h-11")}>
            {T.ficha.cerrar}
          </button>
          <button
            type="button"
            onClick={() => {
              alCambiar(puesto ? null : objeto.clave);
              alCerrar();
            }}
            className={buttonClasses("primary", "md", "min-h-11")}
          >
            {puesto ? T.ficha.quitarmela : T.ficha.ponermela}
          </button>
        </div>
      </div>
    </dialog>
  );
}
