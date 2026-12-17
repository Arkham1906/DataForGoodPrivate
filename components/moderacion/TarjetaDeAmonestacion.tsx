"use client";

import { useId, useState, type ReactNode } from "react";
import Tag from "@/components/ui/Tag";
import type { EstadoDeCaso } from "@/lib/reportes/presentacion";

const estados = {
  pendiente: { texto: "Pendiente de revisión", tono: "warn" },
  esperando: { texto: "Esperando al SuperUsuario", tono: "warn" },
  resuelto: { texto: "Resuelto", tono: "default" },
  registrado: { texto: "Marca registrada", tono: "default" },
} as const;

export default function TarjetaDeAmonestacion({ titulo, tipo, campana, estado, responsable, fecha, actualizacion, motivo, descripcion, resumen, children }: {
  titulo: string; tipo: string; campana: string; estado: EstadoDeCaso; responsable: string;
  fecha: string; actualizacion?: string | null; motivo?: string | null; descripcion?: string | null;
  resumen?: ReactNode; children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const idPanel = useId();
  const etiqueta = estados[estado];
  return <article className="min-w-0 rounded-xl border border-system-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-11 font-semibold uppercase tracking-wide text-brand-700">{tipo}</p>
        <h2 className="mt-1 break-words text-base font-extrabold text-system-900">{titulo}</h2>
        <p className="mt-1 break-words text-13 text-system-600">{campana}</p>
      </div>
      <Tag tone={etiqueta.tono}>{etiqueta.texto}</Tag>
    </div>
    {motivo && <p className="mt-3 break-words text-13 font-semibold text-system-900">{motivo}</p>}
    {descripcion && <p className="mt-1 line-clamp-2 break-words text-13 text-system-600">{descripcion}</p>}
    {resumen && <div className="mt-3 text-13 text-system-600">{resumen}</div>}
    <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-system-100 pt-3 text-12 text-system-600">
      <div><dt className="font-semibold">Enviado</dt><dd>{fecha}</dd></div>
      <div><dt className="font-semibold">Última actualización</dt><dd>{actualizacion || fecha}</dd></div>
      <div><dt className="font-semibold">{estado === "registrado" ? "Acción" : "Responsable"}</dt><dd>{responsable}</dd></div>
    </dl>
    <div className="mt-4 border-t border-system-200 pt-3">
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={idPanel}
        onClick={() => setAbierto((valor) => !valor)}
        className="flex min-h-11 w-full cursor-pointer select-none items-center gap-2 rounded-pill px-3 text-left text-13 font-bold text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className={`h-3.5 w-3.5 shrink-0 transition-transform motion-reduce:transition-none ${abierto ? "rotate-90" : ""}`}>
          <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>Ver detalle</span>
      </button>
      {abierto && <div id={idPanel} className="mt-3 space-y-4">{children}</div>}
    </div>
  </article>;
}
