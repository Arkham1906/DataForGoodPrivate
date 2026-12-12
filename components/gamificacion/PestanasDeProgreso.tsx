"use client";

// Pestañas de «Mi progreso». Cada una es una ruta: la selección sale de la URL. Las pantallas
// que aún no existen se ven deshabilitadas, sin enlace (lib/gamificacion/pantallas-de-progreso.ts).

import Link from "next/link";
import { usePathname } from "next/navigation";
import estilos from "@/components/ui/PestanasDeCarpeta.module.css";
import { usePestanaVisible } from "@/components/ui/usePestanaVisible";
import { PANTALLAS_DE_PROGRESO } from "@/lib/gamificacion/pantallas-de-progreso";

export default function PestanasDeProgreso() {
  const ruta = usePathname();
  const barra = usePestanaVisible<HTMLElement>(ruta);
  return (
    <nav ref={barra} aria-label="Secciones de Mi progreso" className={estilos.barra}>
      <ul className={estilos.lista}>
        {PANTALLAS_DE_PROGRESO.map((p) => (
          <li key={p.clave} className="flex min-w-0">
            {p.href ? (
              <Link
                href={p.href}
                aria-current={ruta === p.href ? "page" : undefined}
                className={estilos.pestana}
              >
                <span className={estilos.etiqueta}>{p.etiqueta}</span>
              </Link>
            ) : (
              <span aria-disabled="true" title="Próximamente" className={estilos.pestana}>
                <span className={estilos.etiqueta}>{p.etiqueta}</span>
                <span className="sr-only"> (próximamente)</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
