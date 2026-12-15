// Tarjeta de sección de Mi progreso (2026-12-15): el contenedor que ya usaban Misiones, EXP y Medallas, en un solo lugar:
// borde system-200, fondo blanco, esquinas `rounded-lg`, sombra suave y p-5 (p-4 en móvil). `Card` se queda para el resto
// de la zona de usuario (p-4). Se puede usar como <section>, <div> o <article>; con <section> hace falta aria-labelledby.

import type { ComponentPropsWithRef, ElementType } from "react";

type Props<E extends ElementType> = { como?: E } & Omit<ComponentPropsWithRef<E>, "as">;

export default function TarjetaDeSeccion<E extends ElementType = "section">({ como, className = "", ...rest }: Props<E>) {
  const Etiqueta: ElementType = como ?? "section";
  return <Etiqueta className={`min-w-0 rounded-lg border border-system-200 bg-white p-5 shadow-sm max-md:p-4 ${className}`} {...rest} />;
}
