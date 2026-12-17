// Tarjeta de campaña para las listas de la zona de usuario (/campanas, /mis-aportes...). Recibe un Campaign de types/index.ts.
// `hrefAlAbrir` hace que un enlace cubra la tarjeta para navegar al detalle; `onAbrir` conserva la
// opción de abrir una ventana en pantallas que todavía la usan.

import Link from "next/link";
import Card from "@/components/ui/Card";
import Tag from "@/components/ui/Tag";
import ProgressBar from "@/components/ui/ProgressBar";
import { etiquetaDeCierre } from "@/lib/campanas/etiqueta-de-cierre";
import { fechasDeTarjeta } from "@/lib/campanas/fechas-de-tarjeta";
import { porcentajeDeMeta } from "@/lib/campanas/meta";
import { ETIQUETA_DE_CAMPANA, NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { textoDeUbicacion } from "@/lib/campanas/ubicacion";
import type { Campaign } from "@/types";
import { BASE_PATH } from "@/lib/base-path";

function parseDateOnly(value: string | null | undefined) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export default function CampaignCard({ campaign, onAbrir, hrefAlAbrir, compact = false, mobileCompact = false, portada = !compact, mostrarCierre = false, mostrarEstado = false }: { campaign: Campaign; onAbrir?: () => void; hrefAlAbrir?: string; compact?: boolean; mobileCompact?: boolean; portada?: boolean; mostrarCierre?: boolean; mostrarEstado?: boolean }) {
  const pct = porcentajeDeMeta(campaign.approvedContributions, campaign.goalContributions);
  const estadoDeCierre = mostrarEstado && campaign.status !== "activa" ? ETIQUETA_DE_CAMPANA[campaign.status].texto : null;
  const closeDate = campaign.endDate ? parseDateOnly(campaign.endDate)?.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }) : "Sin fecha";
  const location = textoDeUbicacion({
    todoElPais: campaign.todoElPais,
    municipio: campaign.locationCity,
    estado: campaign.locationState,
    colonia: campaign.locationColonia,
  }, "Sin ubicación");

  return (
    <Card className={`flex flex-col ${compact ? "h-40 overflow-hidden gap-0 !p-0" : "gap-3 max-md:gap-2.5 max-md:p-3.5"} ${mobileCompact ? "max-sm:gap-2 max-sm:p-2.5" : ""} ${onAbrir || hrefAlAbrir ? "relative cursor-pointer transition-colors hover:border-brand-600" : ""}`}>
      {hrefAlAbrir ? (
        <Link
          href={hrefAlAbrir}
          aria-label={`Ver la campaña ${campaign.name}`}
          className="absolute inset-0 z-10 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        />
      ) : onAbrir ? (
        <button
          type="button"
          onClick={onAbrir}
          aria-label={`Ver la información de ${campaign.name}`}
          data-sin-respuesta
          className="absolute inset-0 z-10 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        />
      ) : null}
      {portada ? (
        <>
          <div data-campana-banner className="aspect-[16/10] overflow-hidden bg-system-100">
            {campaign.hasBanner && (
              <img
                src={`${BASE_PATH}/api/campanas/${campaign.id}/banner?v=${encodeURIComponent(campaign.bannerVersion ?? "")}`}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
                style={{ objectPosition: `${campaign.bannerPositionX ?? 50}% ${campaign.bannerPositionY ?? 50}%`, transform: `scale(${campaign.bannerScale ?? 1})` }}
              />
            )}
          </div>
          <div className="flex flex-1 flex-col p-3">
            <h3 className="min-h-[2.75rem] line-clamp-2 min-w-0 break-words text-16 font-semibold leading-snug text-system-900" title={campaign.name}>
              {campaign.name}
            </h3>
            <div className="mt-2 flex h-8 items-start overflow-hidden">
              <Tag tone="ok" className="max-w-full truncate whitespace-nowrap">
                {campaign.tematica || campaign.tag || "Sin temática"}
              </Tag>
            </div>
            <div className="mt-auto">
              <ProgressBar pct={pct} tone="ok" conPorcentaje />
              <div className="mt-3 flex h-14 flex-wrap content-start gap-1.5 overflow-hidden">
                {campaign.dataTypes.map((type) => (
                  <Tag key={type}>{NOMBRE_DE_TIPO[type]}</Tag>
                ))}
              </div>
              <div className="mt-2 grid min-h-5 grid-cols-[auto_minmax(0,1fr)] items-start gap-2 border-t border-system-200 pt-2 text-11 text-system-600">
                <span className="whitespace-nowrap">{estadoDeCierre ?? etiquetaDeCierre(campaign.daysRemaining)}</span>
                <span className="min-w-0 text-right" title={fechasDeTarjeta(campaign, mostrarCierre)}>{fechasDeTarjeta(campaign, mostrarCierre)}</span>
              </div>
            </div>
          </div>
        </>
      ) : compact ? (
        <div className="grid min-w-0 grid-cols-[144px_minmax(0,1fr)] items-stretch gap-0">
          <div data-campana-banner className="h-40 w-36 shrink-0 overflow-hidden rounded-l-lg bg-system-100">
            {campaign.hasBanner ? (
              // eslint-disable-next-line @next/next/no-img-element -- el banner se sirve por una API autenticada.
              <img
                src={`${BASE_PATH}/api/campanas/${campaign.id}/banner?v=${encodeURIComponent(campaign.bannerVersion ?? "")}`}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
                style={{
                  objectPosition: `${campaign.bannerPositionX ?? 50}% ${campaign.bannerPositionY ?? 50}%`,
                  transform: `scale(${campaign.bannerScale ?? 1})`,
                }}
              />
            ) : (
              <span className="flex h-full items-center justify-center text-11 font-semibold uppercase tracking-[0.06em] text-system-400">Sin imagen</span>
            )}
          </div>
          <div className="min-w-0 p-4">
            <div className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1">
              <h3 className="line-clamp-2 min-w-0 flex-1 break-words text-14 font-bold leading-5 text-system-900" title={campaign.name}>
                {campaign.name}
              </h3>
              <Tag>{campaign.tematica || campaign.tag || "Sin temática"}</Tag>
            </div>

            <div className="mt-3 grid min-w-0 grid-cols-1 gap-x-5 gap-y-2 text-11 leading-[18px] text-system-600 sm:grid-cols-2 xl:grid-cols-4">
              <p className="min-w-0" title={campaign.creatorName || "Sin especificar"}>
                <span className="block font-semibold text-system-700">Creador:</span>
                <span className="block truncate">{campaign.creatorName || "Sin especificar"}</span>
              </p>
              <p className="min-w-0">
                <span className="block font-semibold text-system-700">{estadoDeCierre ?? "Fecha de cierre:"}</span>
                <span className="block truncate">{closeDate}</span>
              </p>
              <p className="min-w-0" title={location}>
                <span className="block font-semibold text-system-700">Ubicación:</span>
                <span className="block truncate">{location}</span>
              </p>
              <p className="min-w-0">
                <span className="block font-semibold text-system-700">Avance total:</span>
                <span className="block font-mono">{pct}%</span>
              </p>
            </div>

            <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-system-200 pt-2">
              <p className="text-11 font-semibold text-system-700">Tipo de dato:</p>
              <div className="flex min-w-0 flex-wrap gap-1.5">
                {campaign.dataTypes.map((type) => <Tag key={type}>{NOMBRE_DE_TIPO[type]}</Tag>)}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="min-w-0">
            <h3 className="line-clamp-2 break-words text-14 font-bold text-system-900">{campaign.name}</h3>
            <div className="mt-1"><Tag>{campaign.tematica || campaign.tag || "Sin temática"}</Tag></div>
          </div>
          {campaign.hasBanner && <div className="aspect-[4/3] overflow-hidden rounded-md bg-system-100"><img src={`${BASE_PATH}/api/campanas/${campaign.id}/banner?v=${encodeURIComponent(campaign.bannerVersion ?? "")}`} alt="" className="h-full w-full object-contain" style={{ objectPosition: `${campaign.bannerPositionX ?? 50}% ${campaign.bannerPositionY ?? 50}%`, transform: `scale(${campaign.bannerScale ?? 1})` }} /></div>}
          <p className="min-w-0 truncate text-12 text-system-600 max-md:text-11" title={campaign.creatorName || "Sin especificar"}>
            <span className="font-semibold text-system-700">Creador:</span> {campaign.creatorName || "Sin especificar"}
          </p>
          <p className="text-12 text-system-600 max-md:text-11">
            <span className="font-semibold text-system-700">{estadoDeCierre ?? "Fecha de cierre:"}</span> {closeDate}
          </p>
          <p className="min-w-0 truncate text-12 text-system-600 max-md:text-11" title={location}>
            <span className="font-semibold text-system-700">Ubicación:</span> {location}
          </p>
          <div className="min-w-0">
            <p className="text-12 font-semibold text-system-700 max-md:text-11">Tipo de dato:</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {campaign.dataTypes.map((type) => <Tag key={type}>{NOMBRE_DE_TIPO[type]}</Tag>)}
            </div>
          </div>
          <p className="mt-auto whitespace-nowrap border-t border-system-200 pt-2 font-mono text-12 font-semibold text-system-700 max-md:text-11">
            Avance total: {pct}%
          </p>
        </>
      )}
    </Card>
  );
}
