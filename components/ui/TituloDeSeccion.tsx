// Título de sección de la zona de usuario (2026-12-15, homogeneización pedida por el Dr.): una sola escala para los
// títulos de las tarjetas de Mi progreso. «seccion»: 20 px en escritorio y 16 px en móvil, extrabold (la medida que ya
// tenían EXP y Medallas). «subseccion»: el título de un bloque dentro de una tarjeta (16 px; 14 px en móvil).
// La ayuda va como ícono ⓘ pegado al título (VentanaDeAyuda o Ayuda); el texto «Cómo se calcula» queda para la franja
// superior de cada pestaña. Acepta lo que acepta un <h2> o <h3> (id, ref, tabIndex…); `children` es el texto.

import type { ComponentPropsWithRef, ReactNode } from "react";

const ESCALA = {
  seccion: "text-base font-extrabold text-system-900 md:text-xl",
  subseccion: "text-sm font-extrabold text-system-900 md:text-base",
} as const;

type Props = Omit<ComponentPropsWithRef<"h2">, "children"> & {
  children: ReactNode;
  nivel?: keyof typeof ESCALA;
  /** Etiqueta HTML; por defecto h2 para «seccion» y h3 para «subseccion». */
  como?: "h2" | "h3";
  /** Ícono de ayuda junto al título. */
  ayuda?: ReactNode;
};

export default function TituloDeSeccion({ nivel = "seccion", como, ayuda, className = "", children, ...rest }: Props) {
  const Etiqueta = como ?? (nivel === "seccion" ? "h2" : "h3");
  return (
    <Etiqueta className={`flex items-center gap-1.5 ${ESCALA[nivel]} ${className}`} {...rest}>
      {children}
      {ayuda}
    </Etiqueta>
  );
}
