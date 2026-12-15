"use client";

import { useId, useRef, useState } from "react";
import { buttonClasses } from "./Button";
import { opcionesDePagina } from "@/lib/campanas/paginacion";

export default function SelectorDePagina({ pagina, paginas, onCambiar }: {
  pagina: number; paginas: number; onCambiar: (pagina: number) => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const menu = useRef<HTMLDetailsElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const id = useId();
  const opciones = [
    ...(!busqueda.trim() && pagina > 200 ? [pagina] : []),
    ...opcionesDePagina(paginas, busqueda),
  ];
  function elegir(numero: number) {
    onCambiar(numero);
    if (menu.current) { menu.current.open = false; menu.current.querySelector("summary")?.focus(); }
  }
  return <details ref={menu} className="relative" onToggle={(evento) => {
    if (evento.currentTarget.open) campo.current?.focus();
    else setBusqueda("");
  }} onBlur={(evento) => {
    if (!evento.currentTarget.contains(evento.relatedTarget) && menu.current) menu.current.open = false;
  }} onKeyDown={(evento) => {
    if (evento.key === "Escape" && menu.current) {
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
  }}>
    <summary className={buttonClasses("secondary", "sm", "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
      Ir a página: {pagina} de {paginas} <span aria-hidden="true">▾</span>
    </summary>
    <div className="absolute bottom-full left-1/2 z-30 mb-2 w-64 max-w-[85vw] -translate-x-1/2 rounded-lg border border-system-300 bg-white p-3 text-system-900 shadow-lg">
      <label htmlFor={id} className="mb-2 block text-12 font-semibold">Buscar página por número</label>
      <input ref={campo} id={id} type="search" inputMode="numeric" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} onKeyDown={(evento) => {
        if (evento.key === "Enter" && opciones.length === 1) { evento.preventDefault(); elegir(opciones[0]); }
      }} placeholder={`1 a ${paginas}`} className="mb-2 min-h-11 w-full rounded border border-system-300 px-3 text-sm focus-visible:outline-2 focus-visible:outline-brand-600" />
      {paginas > 200 && !busqueda && <p className="mb-2 text-12 text-system-600">Primeras 200 páginas. Busca un número para ir más lejos.</p>}
      <ul aria-label="Páginas disponibles" className="max-h-56 overflow-y-auto">
        {opciones.map((numero) => <li key={numero}><button type="button" aria-current={numero === pagina ? "page" : undefined} className={`min-h-11 w-full rounded px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-brand-600 ${numero === pagina ? "bg-brand-600 font-bold text-white" : "hover:bg-system-100"}`} onClick={() => elegir(numero)}>Página {numero}</button></li>)}
      </ul>
      {opciones.length === 0 && <p role="status" className="text-12 text-system-600">Elige una página entre 1 y {paginas}.</p>}
    </div>
  </details>;
}
