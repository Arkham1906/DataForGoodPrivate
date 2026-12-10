"use client";

// Celebración de la misión sorpresa que acaba de aparecer (2026-12-04; aprobada con el lienzo «4. Misiones»). Mismo
// armazón que la del objeto ganado: halo y chispas sobre azul oscuro, pero con el regalo cerrado en lugar del objeto,
// que sigue sin nombrarse (RNF-GAM-14). Muestra la pista y el lugar del avatar, igual que la tarjeta. «Ver la misión» lleva a
// Misiones; «Más tarde» solo cierra. Ventana; en teléfono, hoja que sube desde abajo. El título lleva el único signo de
// exclamación de la pantalla (RNF-GAM-15).

import { TEXTOS } from "@/lib/gamificacion/textos";
import type { SorpresaNueva } from "@/lib/gamificacion/celebraciones-tipos";
import { Accion, Icono, Paso, TRAZOS, retraso } from "./piezas";

const C = TEXTOS.misiones.sorpresa.aparicion;
const S = TEXTOS.misiones.sorpresa;
const COLOR = "var(--color-warning-300)";

const CHISPAS = [
  { dx: -78, dy: -44, lado: 6, d: 520 },
  { dx: 80, dy: -34, lado: 5, d: 560 },
  { dx: -64, dy: 52, lado: 5, d: 600 },
  { dx: 70, dy: 56, lado: 6, d: 540 },
  { dx: 0, dy: -86, lado: 4, d: 580 },
  { dx: -92, dy: 6, lado: 4, d: 620 },
  { dx: 94, dy: 4, lado: 5, d: 640 },
];

export default function CelebracionDeSorpresaNueva({
  datos,
  paso,
  alSiguiente,
}: {
  datos: SorpresaNueva;
  paso: string | null;
  /** Pasa al siguiente paso (o cierra) y marca esta aparición vista. */
  alSiguiente: () => void;
}) {
  return (
    <div className="cel-ventana relative overflow-hidden">
      <div className="flex flex-col items-center gap-2.5 bg-brand-950 px-6 pb-6 pt-7 text-center text-white">
        <span
          aria-hidden="true"
          className="relative flex h-[148px] w-[148px] items-center justify-center"
        >
          <span className="cel-solo-mov cel-halo absolute inset-2 rounded-full border-2 border-warning-300" />
          {CHISPAS.map((c, i) => (
            <span
              key={i}
              className="cel-solo-mov cel-chispa absolute rounded-full"
              style={retraso(c.d, {
                left: `calc(50% - ${c.lado / 2}px)`,
                top: `calc(50% - ${c.lado / 2}px)`,
                width: c.lado,
                height: c.lado,
                background: COLOR,
                ["--dx" as string]: `${c.dx}px`,
                ["--dy" as string]: `${c.dy}px`,
              })}
            />
          ))}
          <span
            className="cel-aparece relative flex h-24 w-24 items-center justify-center rounded-full bg-warning-300 text-brand-950"
            style={retraso(200)}
          >
            <Icono trazo={TRAZOS.regalo} className="h-12 w-12" grosor={1.7} />
          </span>
        </span>
        <p
          className="cel-linea text-sm font-bold text-warning-300"
          style={retraso(520)}
        >
          {C.eyebrow}
        </p>
        <h2
          id="celebracion-titulo"
          className="cel-linea text-[28px] font-extrabold leading-[1.1] tracking-[-0.015em]"
          style={retraso(570)}
        >
          {C.titulo}
        </h2>
        <p
          className="cel-linea text-[15px] text-brand-100"
          style={retraso(620)}
        >
          {C.texto}
        </p>
      </div>
      <div className="flex flex-col gap-3.5 px-6 pb-6 pt-5">
        <div className="rounded-xl bg-warning-50 px-4 py-3 text-warning-900">
          <p className="text-[14px] font-extrabold text-system-900">
            {datos.nombre}
          </p>
          <p className="mt-1.5 text-[13.5px] text-system-800">
            <span className="block text-[12.5px] font-semibold text-warning-900">{S.pistaDelObjeto}</span>
            <span className="italic">«{datos.pista}»</span>
          </p>
          <p className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] font-semibold">
            <span>{S.lugar[datos.ranura]}</span>
            <span>{S.quedan(datos.quedan)}</span>
          </p>
        </div>
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Accion tono="claro" alPulsar={alSiguiente}>
            {C.mastarde}
          </Accion>
          <Accion
            tono="principal"
            alPulsar={alSiguiente}
            href="/progreso/misiones"
            foco
          >
            {C.ver}
          </Accion>
        </div>
      </div>
      <Paso texto={paso} tono="oscuro" />
    </div>
  );
}
