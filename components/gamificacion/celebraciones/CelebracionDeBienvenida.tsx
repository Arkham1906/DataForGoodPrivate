"use client";

// Celebración de la semana de bienvenida (2026-12-05; RF-GAM-106; lienzo «9. Semana de bienvenida», tablero A). Sale
// una sola vez, la primera de la cola, dentro de esa semana. Dice cuánto más valen los aportes, hasta cuándo y que se
// suma al potenciador, y lista las misiones de la primera semana con su EXP. Ventana; en teléfono, hoja que sube desde
// abajo. Sin signos de exclamación (RNF-GAM-15). Textos en TEXTOS.bienvenida.

import { TEXTOS } from "@/lib/gamificacion/textos";
import type { CelebracionDeBienvenida as Datos } from "@/lib/gamificacion/celebraciones-tipos";
import { Accion, Paso, retraso } from "./piezas";
import { Brote, DiasDeLaSemana } from "../bienvenida/piezas";

const T = TEXTOS.bienvenida;

export default function CelebracionDeBienvenida({
  datos,
  paso,
  alSiguiente,
}: {
  datos: Datos;
  paso: string | null;
  /** Pasa al siguiente paso (o cierra) y marca la celebración vista. */
  alSiguiente: () => void;
}) {
  return (
    <div className="cel-ventana relative overflow-hidden">
      <div className="flex flex-col items-center gap-2.5 bg-gradient-to-b from-brand-950 to-brand-900 px-6 pb-6 pt-7 text-center text-white">
        <span aria-hidden="true" className="relative flex h-[104px] w-[104px] items-center justify-center">
          <span className="cel-solo-mov cel-halo absolute inset-1 rounded-full border-2 border-warning-300" />
          <span className="cel-aparece flex h-[84px] w-[84px] items-center justify-center rounded-full bg-warning-300/15 text-warning-300" style={retraso(160)}>
            <Brote className="h-11 w-11" grosor={1.8} />
          </span>
        </span>
        <p className="cel-linea text-sm font-bold text-warning-300" style={retraso(420)}>
          {T.eyebrow}
        </p>
        <h2 id="celebracion-titulo" className="cel-linea max-w-[420px] text-[26px] font-extrabold leading-[1.15] tracking-[-0.015em] sm:text-[28px]" style={retraso(470)}>
          {T.titulo(datos.bonificacion, datos.dias)}
        </h2>
        <p className="cel-linea max-w-[400px] text-[13.5px] leading-snug text-brand-100" style={retraso(520)}>
          {T.texto(T.fin(datos.finEn))}
        </p>
        <span className="cel-linea" style={retraso(570)}>
          <DiasDeLaSemana dia={datos.dia} dias={datos.dias} etiqueta={T.diasAria(datos.dia, datos.dias)} oscuro />
        </span>
      </div>
      <div className="flex flex-col gap-3 px-6 pb-6 pt-4">
        {datos.misiones.length > 0 && (
          <div>
            <p className="text-[12.5px] font-extrabold text-brand-800">{T.misionesTitulo}</p>
            <ul className="mt-1">
              {datos.misiones.map((m) => (
                <li key={m.clave} className="flex items-center justify-between gap-3 border-t border-system-100 py-2 text-[13.5px] font-semibold text-system-900">
                  <span>{m.nombre}</span>
                  {m.exp > 0 && <span className="shrink-0 font-mono text-[12px] font-extrabold text-success-700">+{m.exp} EXP</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Accion tono="claro" alPulsar={alSiguiente} href="/progreso/misiones">
            {T.verMisiones}
          </Accion>
          <Accion tono="principal" alPulsar={alSiguiente} href="/campanas" foco>
            {T.explorar}
          </Accion>
        </div>
      </div>
      <Paso texto={paso} tono="oscuro" />
    </div>
  );
}
