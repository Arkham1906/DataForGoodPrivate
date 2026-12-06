"use client";

// Celebración de la misión sorpresa completada (2026-12-04; lienzo «4. Misiones», decisiones del 3 dic): el objeto se
// presenta («¡Era yo, el Dron!»), con la frase que cierra la pista de la tarjeta y cuántas sorpresas lleva, sin decir
// cuáles faltan. «Ponérmelo» lo equipa en su lugar (PUT /api/avatar) y lleva a Avatar; «Más tarde» solo cierra. Mismo
// armazón que la del objeto ganado: halo y chispas, la ilustración abajo de un fondo azul oscuro. Ventana; en teléfono,
// hoja que sube desde abajo. Con movimiento reducido, solo un fundido (las clases cel-* ya lo respetan, RNF-GAM-17).
// El título lleva el único signo de exclamación de la pantalla (RNF-GAM-15).

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BASE_PATH } from "@/lib/base-path";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { SorpresaGanada } from "@/lib/gamificacion/celebraciones-tipos";
import { Accion, Icono, Paso, TRAZOS, retraso } from "./piezas";

const C = TEXTOS.misiones.sorpresa.celebracion;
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

export default function CelebracionDeSorpresa({
  datos,
  paso,
  alSiguiente,
}: {
  datos: SorpresaGanada;
  paso: string | null;
  /** Pasa al siguiente paso (o cierra) y marca esta misión vista. */
  alSiguiente: () => void;
}) {
  const router = useRouter();
  const [poniendo, setPoniendo] = useState(false);
  const { objeto } = datos;

  async function ponermelo() {
    if (poniendo) return;
    setPoniendo(true);
    // Si no se puede equipar (sin red, por ejemplo), igual lo lleva a Avatar: ahí lo equipa a mano.
    await fetch(`${BASE_PATH}/api/avatar`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        equipar: { ranura: objeto.ranura, objeto: objeto.clave },
      }),
    }).catch(() => {});
    alSiguiente();
    router.push("/progreso/avatar");
  }

  return (
    <div className="cel-ventana relative overflow-hidden">
      <div className="flex flex-col items-center gap-2.5 bg-brand-950 px-6 pb-6 pt-7 text-center text-white">
        <span
          aria-hidden="true"
          className="relative flex h-[168px] w-[168px] items-center justify-center"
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
          <span className="cel-aparece relative block" style={retraso(200)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- icono recortado por el servidor, ya optimizado */}
            <img
              src={`${BASE_PATH}/api/avatar/iconos/${objeto.clave}?v=${encodeURIComponent(datos.huella)}`}
              alt=""
              width={128}
              height={128}
              draggable={false}
              className="h-32 w-32 object-contain"
            />
          </span>
        </span>
        <p
          className="cel-linea inline-flex items-center gap-1.5 text-sm font-bold text-warning-300"
          style={retraso(520)}
        >
          <Icono trazo={TRAZOS.regalo} className="h-4 w-4" />
          {C.eyebrow}
        </p>
        <h2
          id="celebracion-titulo"
          className="cel-linea text-[30px] font-extrabold leading-[1.1] tracking-[-0.015em]"
          style={retraso(570)}
        >
          {C.titulo(datos.quien)}
        </h2>
        <p
          className="cel-linea text-[15px] text-brand-100"
          style={retraso(620)}
        >
          {datos.revelacion}
        </p>
      </div>
      <div className="flex flex-col gap-3.5 px-6 pb-6 pt-5">
        <p className="rounded-xl bg-warning-50 px-3.5 py-2.5 text-[13.5px] font-semibold text-warning-900">
          {C.descubiertas(
            TEXTOS.misiones.sorpresa.lugar[objeto.ranura],
            datos.descubiertas,
            datos.total,
          )}
        </p>
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Accion tono="claro" alPulsar={alSiguiente}>
            {C.mastarde}
          </Accion>
          <Accion tono="principal" alPulsar={() => void ponermelo()} foco>
            {C.ponermelo}
          </Accion>
        </div>
      </div>
      <Paso texto={paso} tono="oscuro" />
    </div>
  );
}
