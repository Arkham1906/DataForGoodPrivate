"use client";

// Barra de tramos de la tarjeta de rango de Inicio (components/gamificacion/RangoCompacto.tsx). Un tramo por
// requisito del rango siguiente, con los colores de las barras del Resumen (BarraConRayado): cumplidos con el color de
// avance y los que faltan rayados con el color al que llegaría la barra. Sin naranja: en el módulo es de la racha.
//
// Movimiento (2026-12-03, opción B): los cumplidos se llenan al cargar (clase `tramo-llena`, globals.css) y las rayas
// del tramo siguiente «respiran» (rayas-que-respiran.ts) con la tarjeta como contenedor.

import { useRef } from "react";
import { colorDeAvance } from "@/lib/gamificacion/color-de-avance";
import { useRayasQueRespiran } from "./rayas-que-respiran";

const LLENADO_MS = 400;
const ESCALON_MS = 60;

export default function BarraDeTramos({
  pasos,
  etiqueta,
  contenedor = "section",
}: {
  pasos: boolean[];
  etiqueta: string;
  contenedor?: string;
}) {
  const siguienteRef = useRef<HTMLSpanElement>(null);
  const cumplidos = pasos.filter(Boolean).length;
  const indiceDelSiguiente = pasos.findIndex((p) => !p);
  const color = colorDeAvance(cumplidos / Math.max(1, pasos.length));
  const colorDelRayado = colorDeAvance((cumplidos + 1) / Math.max(1, pasos.length));

  useRayasQueRespiran(siguienteRef, { contenedor, retrasoInicial: LLENADO_MS + cumplidos * ESCALON_MS });

  return (
    <div role="img" aria-label={etiqueta} className="flex max-w-[540px] gap-1">
      {pasos.map((cumplido, i) =>
        cumplido ? (
          <span
            key={i}
            className="tramo-llena h-3 flex-1 rounded-sm"
            style={{ background: color, ["--i" as string]: i }}
          />
        ) : (
          <span
            key={i}
            ref={i === indiceDelSiguiente ? siguienteRef : undefined}
            className="h-3 flex-1 rounded-sm"
            style={{
              backgroundImage: `repeating-linear-gradient(135deg, ${colorDelRayado} 0 3px, color-mix(in srgb, ${colorDelRayado} 30%, transparent) 3px 6px)`,
            }}
          />
        ),
      )}
    </div>
  );
}
