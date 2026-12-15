"use client";

// «Ordenar por» del panel que se escribe en la URL (?orden=), con el selector de orden de siempre (ui/SelectorDeOrden,
// el de Mis aportes, campañas y revisiones). 2026-12-14, listado de organizaciones: el orden lo aplica la página en el
// servidor, como los filtros de sistema/FiltrosEnLaUrl. La opción con valor "" es la de por defecto y quita ?orden=;
// cada cambio conserva los demás parámetros y quita ?pagina=. Por defecto 176 px (w-44, no los 160 de Mis aportes)
// para que «Más campañas» se lea completo; `className` cambia el ancho (en la fila de FiltrosEnLaUrl, la columna entera).

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useTransition } from "react";
import SelectorDeOrden from "@/components/ui/SelectorDeOrden";

type Props = { opciones: { value: string; label: string }[]; clave?: string; className?: string };

/** useSearchParams pide un Suspense alrededor; así cada página no tiene que ponerlo. */
export default function OrdenEnLaUrl(props: Props) {
  return (
    <Suspense fallback={null}>
      <Selector {...props} />
    </Suspense>
  );
}

function Selector({ opciones, clave = "orden", className = "w-44" }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pendiente, iniciar] = useTransition();
  const actual = searchParams.get(clave) ?? "";
  const valor = opciones.some((o) => o.value === actual) ? actual : "";

  function cambiar(nuevo: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nuevo) params.set(clave, nuevo);
    else params.delete(clave);
    params.delete("pagina");
    const consulta = params.toString();
    iniciar(() => router.replace(consulta ? `${pathname}?${consulta}` : pathname, { scroll: false }));
  }

  return (
    <div className={`flex min-w-0 ${className} transition-opacity ${pendiente ? "opacity-60" : ""}`}>
      <SelectorDeOrden valor={valor} onCambiar={cambiar} opciones={opciones} />
    </div>
  );
}
