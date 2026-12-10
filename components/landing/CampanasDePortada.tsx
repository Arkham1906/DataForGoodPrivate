// Tarjetas de las campañas recientes y destacadas de la portada.

import Link from "next/link";
import { BASE_PATH } from "@/lib/base-path";
import { etiquetaDeCierre } from "@/lib/campanas/etiqueta-de-cierre";
import { fechasDeTarjeta } from "@/lib/campanas/fechas-de-tarjeta";
import ProgressBar from "@/components/ui/ProgressBar";
import Tag from "@/components/ui/Tag";
import { BANNER_DE_PORTADA, CUADRICULA_DE_PORTADA, TARJETA_DE_PORTADA } from "@/components/landing/estilos";

export interface CampanaDePortada {
  id: string;
  name: string;
  hasBanner: boolean;
  bannerVersion?: string;
  bannerScale: number;
  bannerPositionX: number;
  bannerPositionY: number;
  /** Tipos de dato ya con su nombre (Foto, Video...). */
  tipos: string[];
  tematica: string;
  startDate: string | null;
  daysRemaining: number | null;
  pct: number;
}

function TarjetaDeCampana({ campana }: { campana: CampanaDePortada }) {
  return (
    <Link href={`/campanas/${campana.id}`} className={TARJETA_DE_PORTADA}>
      <div data-campana-banner className={BANNER_DE_PORTADA}>
        {campana.hasBanner && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${BASE_PATH}/api/campanas/${campana.id}/banner?v=${encodeURIComponent(campana.bannerVersion ?? "")}`}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
              style={{ objectPosition: `${campana.bannerPositionX}% ${campana.bannerPositionY}%`, transform: `scale(${campana.bannerScale})` }}
            />
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="min-h-[2.75rem] line-clamp-2 break-words text-[16px] font-semibold leading-snug text-system-900" title={campana.name}>
          {campana.name}
        </h3>
        <div className="mt-2 flex h-8 items-start overflow-hidden">
          {campana.tematica && <Tag tone="ok" className="max-w-full truncate whitespace-nowrap">{campana.tematica}</Tag>}
        </div>
        <div className="mt-auto">
          <ProgressBar pct={campana.pct} tone="ok" conPorcentaje />
          <div className="mt-3 flex h-14 flex-wrap content-start gap-1.5 overflow-hidden">
            {campana.tipos.map((tipo) => (
              <Tag key={tipo}>{tipo}</Tag>
            ))}
          </div>
          <div className="mt-2 grid min-h-5 grid-cols-[auto_minmax(0,1fr)] items-start gap-2 border-t border-system-200 pt-2 text-[11px] text-system-600">
            <span className="whitespace-nowrap">{etiquetaDeCierre(campana.daysRemaining)}</span>
            <span className="min-w-0 text-right" title={fechasDeTarjeta(campana)}>{fechasDeTarjeta(campana)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function CampanasDePortada({ campanas }: { campanas: CampanaDePortada[] }) {
  return (
    <ul className={CUADRICULA_DE_PORTADA}>
      {campanas.map((c) => (
        <li key={c.id} className="min-w-0">
          <TarjetaDeCampana campana={c} />
        </li>
      ))}
    </ul>
  );
}
