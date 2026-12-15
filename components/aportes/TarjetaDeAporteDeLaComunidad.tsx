// Tarjeta de un aporte de la comunidad (2026-11-22, a pedido del usuario): el aporte completo arriba
// (aportes/ArchivoDeAporteDeLaComunidad), la descripción entre comillas, la temática como #etiqueta, cuándo
// llegó y "Aprobado". Nunca quién lo envió. La usan "Lo último que aportó la comunidad" de la landing y
// /comunidad: es el <li> de su lista. Sin "use client": sirve en Server Components.

import Tag from "@/components/ui/Tag";
import { ESTILOS_DE_APORTE as estilos } from "./estilos-de-aportes";
import ArchivoDeAporteDeLaComunidad from "@/components/aportes/ArchivoDeAporteDeLaComunidad";
import type { AporteDeLaComunidad } from "@/lib/aportes/comunidad";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";

function comoHashtag(texto: string): string {
  const limpio = texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `#${limpio || "campana"}`;
}

const DIA = new Intl.DateTimeFormat("es-MX", { timeZone: ZONA_DE_CAMPANAS, year: "numeric", month: "2-digit", day: "2-digit" });
const HORA = new Intl.DateTimeFormat("es-MX", { timeZone: ZONA_DE_CAMPANAS, hour: "2-digit", minute: "2-digit" });
const FECHA = new Intl.DateTimeFormat("es-MX", { timeZone: ZONA_DE_CAMPANAS, day: "numeric", month: "short" });

/** Solo la hora si llegó hoy (hora de Tepic); si no, también el día ("21 nov., 01:39 p.m."). */
function cuandoLlego(iso: string): string {
  const fecha = new Date(iso);
  const hora = HORA.format(fecha);
  return DIA.format(fecha) === DIA.format(new Date()) ? hora : `${FECHA.format(fecha)}, ${hora}`;
}

export default function TarjetaDeAporteDeLaComunidad({ aporte, className = "" }: { aporte: AporteDeLaComunidad; className?: string }) {
  return (
    <li className={`${estilos.base} ${estilos.cuadricula} ${className}`}>
      <ArchivoDeAporteDeLaComunidad aporte={aporte} />
      {!aporte.sinArchivo && aporte.description && (
        <p className={`line-clamp-2 h-10 ${estilos.descripcion}`}>
          &ldquo;{aporte.description}&rdquo;
        </p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p className="text-13 font-medium leading-5 text-brand-600">{comoHashtag(aporte.tag)}</p>
          <p className={estilos.datos}>
            <time dateTime={aporte.submittedAt}>{cuandoLlego(aporte.submittedAt)}</time>
          </p>
        </div>
        <Tag tone="ok" className={`shrink-0 ${estilos.etiqueta}`}>Aprobado</Tag>
      </div>
    </li>
  );
}
