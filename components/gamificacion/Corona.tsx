// Corona del podio del reto (patch 15): junto al nombre de las 3 primeras personas del podio de ayer, durante 24 horas.
// Solo decora y dice por qué: el nombre accesible es «Podio del reto de ayer».

import { TEXTOS } from "@/lib/gamificacion/textos";

export const TRAZO_DE_CORONA = "M2 20h20 M4 17 2 6l6 5 4-7 4 7 6-5-2 11z";

export default function Corona({
  className = "size-4",
}: {
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={TEXTOS.reto.podio.corona}
      title={TEXTOS.reto.podio.corona}
      className="inline-flex text-warning-600"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={TRAZO_DE_CORONA} />
      </svg>
    </span>
  );
}
