import Link from "next/link";
import type { ReactNode } from "react";
import ProgressBar from "@/components/ui/ProgressBar";
import Tag from "@/components/ui/Tag";
import { BASE_PATH } from "@/lib/base-path";
import { porcentajeDeMeta } from "@/lib/campanas/meta";
import { NOMBRE_DE_TIPO, type TipoDeDato } from "@/lib/campanas/sistema-opciones";
import { textoDeUbicacion } from "@/lib/campanas/ubicacion";

export const VISTA_DE_CAMPANAS_DE_SUPERVISION = "dfg:supervision:campanas:vista";

export type DatosDeTarjetaDeSupervision = {
  id: string;
  name: string;
  creatorName?: string;
  hasBanner?: boolean;
  bannerVersion?: string;
  bannerScale?: number;
  bannerPositionX?: number;
  bannerPositionY?: number;
  tag?: string;
  tematica?: string;
  approvedContributions?: number;
  goalContributions?: number;
  participants?: number;
  dataTypes?: TipoDeDato[];
  todoElPais?: boolean;
  locationCity?: string;
  locationState?: string;
};

export default function TarjetaDeCampanaDeSupervision({
  campana,
  href,
  vistaCuadricula,
  etiquetas,
  detalle,
  mostrarAvance = false,
  mostrarDatos = true,
  rutaPendiente,
}: {
  campana: DatosDeTarjetaDeSupervision;
  href?: string;
  vistaCuadricula: boolean;
  etiquetas?: ReactNode;
  detalle?: ReactNode;
  mostrarAvance?: boolean;
  mostrarDatos?: boolean;
  rutaPendiente?: string;
}) {
  const ubicacion = textoDeUbicacion({
    todoElPais: campana.todoElPais,
    municipio: campana.locationCity,
    estado: campana.locationState,
  }, "Sin ubicación");
  const clase = vistaCuadricula
    ? "relative block rounded-lg border border-system-200 bg-white p-5 shadow-sm transition-shadow hover:border-brand-600 hover:shadow-md"
    : "relative grid min-h-40 min-w-0 grid-cols-[144px_minmax(0,1fr)] items-stretch overflow-hidden rounded-lg border border-system-200 bg-white p-0 shadow-sm transition-shadow hover:border-brand-600 hover:shadow-md";
  const contenido = (
    <>
      {vistaCuadricula ? (
        <>
          <div className="mb-1.5 flex flex-wrap items-start justify-between gap-3 [.aviso-pendiente+&]:pr-3">
            <h2 className="text-14 font-extrabold text-system-900">{campana.name}</h2>
            {etiquetas && <div className="flex flex-wrap gap-1.5">{etiquetas}</div>}
          </div>
          {campana.hasBanner && (
            <div data-campana-banner className="mt-3 aspect-[4/3] overflow-hidden rounded-lg bg-system-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${BASE_PATH}/api/campanas/${campana.id}/banner?v=${encodeURIComponent(campana.bannerVersion ?? "")}`}
                alt=""
                loading="lazy"
                className="h-full w-full object-contain"
                style={{ objectPosition: `${campana.bannerPositionX ?? 50}% ${campana.bannerPositionY ?? 50}%`, transform: `scale(${campana.bannerScale ?? 1})` }}
              />
            </div>
          )}
          {mostrarDatos && <p className="text-12 text-system-500">
            {(campana.creatorName || "Usuario")} · {(campana.tag || campana.tematica || "Sin temática")} · meta {Number(campana.goalContributions ?? 0)} aportes
          </p>}
          {detalle}
          {mostrarAvance && <div className="mt-3"><ProgressBar pct={porcentajeDeMeta(Number(campana.approvedContributions ?? 0), Number(campana.goalContributions ?? 0))} tone="ok" /><p className="mt-2 text-11 text-system-600">{campana.approvedContributions ?? 0} / {campana.goalContributions ?? 0} aportes aprobados · {campana.participants ?? 0} participantes</p></div>}
        </>
      ) : (
        <>
          <div data-campana-banner className="relative min-h-40 w-36 shrink-0 overflow-hidden rounded-l-lg bg-system-100">
            {campana.hasBanner ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`${BASE_PATH}/api/campanas/${campana.id}/banner?v=${encodeURIComponent(campana.bannerVersion ?? "")}`}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
                style={{ objectPosition: `${campana.bannerPositionX ?? 50}% ${campana.bannerPositionY ?? 50}%`, transform: `scale(${campana.bannerScale ?? 1})` }}
              />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-11 font-semibold uppercase tracking-[0.06em] text-system-400">Sin imagen</span>
            )}
          </div>
          <div className="grid min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-2 p-4">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
              <h2 className="min-w-0 flex-1 basis-40 break-words text-14 font-bold leading-5 text-system-900">{campana.name}</h2>
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {etiquetas}
                {(campana.tag || campana.tematica) && <Tag tone="ok" className="max-w-full truncate whitespace-nowrap">{campana.tag || campana.tematica}</Tag>}
              </div>
            </div>
            {(mostrarDatos || detalle) && (
              <div className="grid min-w-0 grid-cols-1 items-center gap-x-4 gap-y-2 text-11 sm:grid-cols-2 text-system-600">
                <div className="min-w-0 space-y-1">
                  {detalle}
                  {mostrarDatos && <>
                    <p className="truncate" title={campana.creatorName || "Usuario"}>
                      <span className="font-semibold text-system-700">Creador:</span> {campana.creatorName || "Usuario"}
                    </p>
                    <p className="truncate" title={ubicacion}>
                      <span className="font-semibold text-system-700">Ubicación:</span> {ubicacion}
                    </p>
                  </>}
                </div>
                {mostrarDatos && <div className="min-w-0">
                  <p className="font-semibold text-system-700">Meta total:</p>
                  <p className="font-mono">{Number(campana.goalContributions ?? 0).toLocaleString("es-MX")} aportes</p>
                  {mostrarAvance && <p className="mt-1">{campana.approvedContributions ?? 0} aprobados · {campana.participants ?? 0} participantes</p>}
                </div>}
              </div>
            )}
            {mostrarDatos && <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-system-200 pt-2">
              <p className="text-11 font-semibold text-system-700">Tipo de dato:</p>
              <div className="flex min-w-0 flex-wrap gap-1.5">
                {(campana.dataTypes ?? []).map((type) => <Tag key={type}>{NOMBRE_DE_TIPO[type]}</Tag>)}
              </div>
            </div>}
          </div>
        </>
      )}
    </>
  );

  return href ? <Link href={href} className={clase}>{contenido}</Link> : <article className={clase}>{contenido}</article>;
}
