// Medalla con su listón detrás (2026-12-05, a pedido del Dr.; lienzo «8. Medallas y listón»). El listón es una capa
// aparte (public/gamificacion/v1/medallas/listones/) con el color del marco del nivel; su lienzo es 640 × 780, así que
// la caja mide el ancho de la medalla y un 22 % más de alto: las colas asoman por abajo. Sin nivel, la medalla y el
// listón van en gris. Va en las tarjetas de la pestaña Medallas, el encabezado de la ficha y la celebración; no en las
// miniaturas de 52 px de la escalera de niveles.

import type { CSSProperties, ReactNode } from "react";

/**
 * `className` fija el ancho (por ejemplo «w-28 max-md:w-[72px]»); el alto sale de la proporción del listón.
 * `listonClassName`: clases extra del listón (la celebración lo hace entrar después de la medalla).
 */
export default function MedallaConListon({
  liston,
  gris = false,
  className = "",
  listonClassName = "",
  listonStyle,
  children,
}: {
  liston: string;
  gris?: boolean;
  className?: string;
  listonClassName?: string;
  listonStyle?: CSSProperties;
  /** La ilustración (o las dos de la celebración), cuadrada y a todo el ancho. */
  children: ReactNode;
}) {
  return (
    <span aria-hidden="true" className={`relative block aspect-[640/780] shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado en public/ */}
      <img
        src={liston}
        alt=""
        className={`absolute inset-x-0 top-0 w-full ${gris ? "opacity-45 grayscale" : ""} ${listonClassName}`}
        style={listonStyle}
      />
      <span className="relative block aspect-square w-full">{children}</span>
    </span>
  );
}
