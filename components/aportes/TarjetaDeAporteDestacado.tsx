// Tarjeta de un aporte destacado (RF-GAM-110 rehecho; lienzo «13. Aportes destacados», 2026-12-06). La misma tarjeta
// que «Aportes recientes de la comunidad» (aportes/TarjetaDeAporteDeLaComunidad): el aporte completo arriba y la
// descripción entre comillas; abajo, quien lo aportó («Nombre I.», sin fotografía), cuándo llegó y sus estrellas.
// Sin "use client": sirve también en Server Components.

import ArchivoDeAporteDeLaComunidad from "@/components/aportes/ArchivoDeAporteDeLaComunidad";
import type { AporteDestacado } from "@/lib/aportes/destacados";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";

const FECHA = new Intl.DateTimeFormat("es-MX", { timeZone: ZONA_DE_CAMPANAS, day: "numeric", month: "short" });

function Estrellas({ calificacion }: { calificacion: number }) {
  return (
    <span role="img" aria-label={TEXTOS.destacados.estrellas(calificacion)} className="shrink-0 text-[13px] tracking-[1px]">
      <span className="text-warning-600">{"★".repeat(calificacion)}</span>
      <span className="text-system-300">{"★".repeat(Math.max(0, 5 - calificacion))}</span>
    </span>
  );
}

export default function TarjetaDeAporteDestacado({ aporte, className = "" }: { aporte: AporteDestacado; className?: string }) {
  return (
    <li className={`flex flex-col rounded-[16px] border border-system-200 bg-white p-3 ${className}`}>
      <ArchivoDeAporteDeLaComunidad aporte={aporte} />
      {!aporte.sinArchivo && aporte.description && (
        <p className="mt-2.5 text-[13.5px] leading-snug text-system-900">
          &ldquo;{aporte.description.length > 90 ? `${aporte.description.slice(0, 90)}…` : aporte.description}&rdquo;
        </p>
      )}
      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-bold text-system-900">{aporte.autor}</p>
          <p className="font-mono text-[11px] text-system-500">
            <time dateTime={aporte.submittedAt}>{FECHA.format(new Date(aporte.submittedAt))}</time>
          </p>
        </div>
        <Estrellas calificacion={aporte.calificacion} />
      </div>
    </li>
  );
}
