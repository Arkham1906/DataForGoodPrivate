// Select nativo de los filtros, con la misma flecha y los mismos márgenes que los selectores personalizados.
// Conserva los eventos, opciones, etiquetas y navegación por teclado del control nativo.
import type { SelectHTMLAttributes } from "react";

export function FlechaDeFiltro({ className = "" }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={`pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-system-500 ${className}`}>
    <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export default function SelectDeFiltro({ className = "", claseContenedor = "w-full", children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & {
  claseContenedor?: string;
}) {
  return <span className={`relative block min-w-0 ${claseContenedor}`}>
    <select {...props} className={`${className} w-full min-w-0 appearance-none !pl-3.5 !pr-10`}>
      {children}
    </select>
    <FlechaDeFiltro className={props.disabled ? "opacity-60" : ""} />
  </span>;
}
