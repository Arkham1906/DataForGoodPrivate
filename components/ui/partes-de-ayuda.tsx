// Partes del contenido de ui/VentanaDeAyuda: secciones con título y ejemplos. Sin estado: sirven también en Server
// Components.

import type { ReactNode } from "react";

export function SeccionDeAyuda({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 text-[15px] font-extrabold text-system-900">{titulo}</h3>
      {children}
    </section>
  );
}

/** Un ejemplo aparte del texto: dentro va una muestra de la interfaz o una imagen (con su `alt`), y debajo qué se ve. */
export function EjemploDeAyuda({ etiqueta = "Ejemplo", pie, children }: { etiqueta?: string; pie?: string; children: ReactNode }) {
  return (
    <figure className="rounded-lg border border-system-200 bg-system-50 p-3.5">
      <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-system-600">{etiqueta}</p>
      <div className="rounded-lg border border-system-200 bg-white p-3.5 text-system-900">{children}</div>
      {pie && <figcaption className="mt-2 text-[13px] leading-snug text-system-600">{pie}</figcaption>}
    </figure>
  );
}
