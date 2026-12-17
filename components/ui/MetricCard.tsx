// Tarjeta de métrica de la zona de usuario.

import Link from "next/link";
import type { ReactNode } from "react";

interface MetricCardProps {
  label: string;
  value: string | number;
  unidad?: string;
  /** Enlaces opcionales al pie de la tarjeta, p. ej. a un dashboard o una lista. */
  links?: { label: string; href: string }[];
  /** Línea chica bajo el número (2026-11-13, dashboard de /revisiones), p. ej. "12 en los últimos 7 días". */
  detalle?: string;
  /** Ícono de información junto a la etiqueta (p. ej. un ui/VentanaDeAyuda con `soloIcono`). */
  ayuda?: ReactNode;
}

export default function MetricCard({ label, value, unidad, links, detalle, ayuda }: MetricCardProps) {
  return (
    <div className="flex h-full min-w-0 flex-col rounded-lg border border-system-200 bg-white p-4">
      <p className="mb-1 flex min-h-8 items-start gap-1 text-12 leading-4 text-system-600">
        <span>{label}</span>
        {ayuda}
      </p>
      <p className="flex min-h-8 items-end gap-1 text-2xl leading-8 font-extrabold text-system-900">
        <span>{value}</span>
        {unidad && <span className="pb-0.5 text-13 font-normal leading-5 text-system-600">{unidad}</span>}
      </p>
      {detalle ? <p className="mt-1 text-12 leading-4 text-system-500">{detalle}</p> : null}
      {links && links.length > 0 && (
        <div className="mt-auto flex items-center border-t border-system-200 pt-3">
          {links.map((link, i) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-12 font-semibold text-brand-600 hover:text-brand-800 hover:underline ${
                i > 0 ? "ml-3.5 border-l border-system-300 pl-3.5" : ""
              }`}
            >
              {link.label} <span aria-hidden="true">›</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
