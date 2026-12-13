"use client";
import { useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Tag from "@/components/ui/Tag";
import { MiniaturaDeAporte } from "@/components/ui/ArchivoDelAporte";
import EstrellasDeCalificacion from "@/components/aportes/EstrellasDeCalificacion";
import ExpDelAporte from "@/components/gamificacion/ExpDelAporte";
import MarcaDePendientes from "@/components/pendientes/MarcaDePendientes";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import type { Contribution } from "@/types";
import type { BandejaDeRevision } from "@/lib/revisiones/bandejas";

const CLAVE_VISTA_MIS_APORTES = "dfg:mis-aportes:vista";
const EVENTO_VISTA_MIS_APORTES = "dfg:mis-aportes:vista-cambio";
const vistasEnMemoria = new Map<string, boolean>();

function leerVistaDeMisAportes(clave: string, inicial: boolean): boolean {
  try {
    const guardada = window.localStorage.getItem(clave);
    return guardada === null ? inicial : guardada === "cuadricula";
  } catch {
    return vistasEnMemoria.get(clave) ?? inicial;
  }
}

function suscribirVistaDeMisAportes(clave: string, alCambiar: () => void): () => void {
  const alCambiarVista = () => alCambiar();
  const alCambiarEnOtraPestana = (evento: StorageEvent) => {
    if (evento.key === null || evento.key === clave) alCambiar();
  };
  window.addEventListener("storage", alCambiarEnOtraPestana);
  window.addEventListener(EVENTO_VISTA_MIS_APORTES, alCambiarVista);
  return () => {
    window.removeEventListener("storage", alCambiarEnOtraPestana);
    window.removeEventListener(EVENTO_VISTA_MIS_APORTES, alCambiarVista);
  };
}

function guardarVistaDeMisAportes(clave: string, vistaCuadricula: boolean): void {
  vistasEnMemoria.set(clave, vistaCuadricula);
  try {
    window.localStorage.setItem(clave, vistaCuadricula ? "cuadricula" : "lista");
  } catch {
    // Si el navegador bloquea el almacenamiento, la selección dura mientras la página siga abierta.
  }
  window.dispatchEvent(new Event(EVENTO_VISTA_MIS_APORTES));
}

export function useVistaDeAportes(clave = CLAVE_VISTA_MIS_APORTES, vistaInicial: "lista" | "cuadricula" = "cuadricula") {
  const inicial = vistaInicial === "cuadricula";
  const suscribir = useCallback((alCambiar: () => void) => suscribirVistaDeMisAportes(clave, alCambiar), [clave]);
  const leer = useCallback(() => leerVistaDeMisAportes(clave, inicial), [clave, inicial]);
  return useSyncExternalStore(suscribir, leer, () => inicial);
}

export function SelectorDeVistaAportes({ persistKey = CLAVE_VISTA_MIS_APORTES, vistaInicial = "cuadricula" }: { persistKey?: string; vistaInicial?: "lista" | "cuadricula" }) {
  const vistaCuadricula = useVistaDeAportes(persistKey, vistaInicial);
  return (
    <div role="group" aria-label="Cambiar vista de aportes" className="relative flex shrink-0 gap-0 overflow-hidden rounded-lg border border-system-300 bg-system-100 p-1">
      <span aria-hidden="true" className={`pointer-events-none absolute left-[3px] top-[3px] z-0 h-8 w-8 rounded-md bg-brand-600 shadow-inner transition-transform duration-200 ease-out motion-reduce:transition-none ${vistaCuadricula ? "translate-x-full" : "translate-x-0"}`} />
      <Button type="button" size="sm" className={`!relative !z-10 !size-8 !rounded-md !border-transparent !bg-transparent !p-0 ${!vistaCuadricula ? "!text-white" : "!text-system-600 hover:!bg-white"}`} onClick={() => guardarVistaDeMisAportes(persistKey, false)} aria-label="Vista de lista" aria-pressed={!vistaCuadricula} title="Vista de lista">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </Button>
      <Button type="button" size="sm" className={`!relative !z-10 !size-8 !rounded-md !border-transparent !bg-transparent !p-0 ${vistaCuadricula ? "!text-white" : "!text-system-600 hover:!bg-white"}`} onClick={() => guardarVistaDeMisAportes(persistKey, true)} aria-label="Vista cuadriculada" aria-pressed={vistaCuadricula} title="Vista cuadriculada">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></svg>
      </Button>
    </div>
  );

}

export type AporteEnListado = Pick<Contribution, "id" | "campaignId" | "campaignName" | "campaignTematica" | "fileType" | "fileMimeType" | "sinArchivo" | "archivoBorrado" | "status" | "calificacion" | "expOtorgada" | "submittedAt"> & Partial<Pick<Contribution, "participantName" | "description">>;

export function ListadoDeAportes({ items, vistaDelCreador = false, vistaDelRevisor, persistKey = CLAVE_VISTA_MIS_APORTES, formato, marcarPorRevisar = false, vistaInicial = "cuadricula" }: {
  items: AporteEnListado[];
  vistaDelCreador?: boolean;
  vistaDelRevisor?: BandejaDeRevision;
  persistKey?: string;
  vistaInicial?: "lista" | "cuadricula";
  formato?: "lista" | "cuadricula";
  marcarPorRevisar?: boolean;
}) {
  const vistaGuardada = useVistaDeAportes(persistKey, vistaInicial);
  const vistaCuadricula = formato ? formato === "cuadricula" : vistaGuardada;
  return (<div className={vistaCuadricula ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" : "flex flex-col gap-2 sm:gap-3"}>{items.map((item) => {
        const requiereRevision = marcarPorRevisar && item.status === "pendiente";
        const estadoEtiqueta = item.status === "aceptado" ? "Aceptado" : item.status === "rechazado" ? "Rechazado" : "En revisión";
        const estadoTono = item.status === "aceptado" ? "ok" : item.status === "rechazado" || requiereRevision ? "danger" : "warn";
        const nombreDeTipo = NOMBRE_DE_TIPO[item.fileType];
        const href = vistaDelRevisor ? `/revisiones/${item.id}?bandeja=${vistaDelRevisor}`
          : vistaDelCreador ? `/mis-campanas/${item.campaignId}/aportes/${item.id}` : `/mis-aportes/${item.campaignId}/${item.id}`;
        const titulo = vistaDelCreador || vistaDelRevisor ? item.participantName || "Anónimo" : item.campaignName;
        const subtitulo = vistaDelRevisor ? [item.campaignName, item.description].filter(Boolean).join(" · ")
          : vistaDelCreador ? item.description || "Sin descripción" : item.campaignTematica || "Sin temática";
        const claseDeMiniatura = vistaCuadricula ? "mb-2 h-32 w-full object-cover sm:h-28" : "h-12 w-12 shrink-0";
        const miniatura = item.archivoBorrado && vistaDelRevisor ? (
          <div className={`${claseDeMiniatura} grid place-items-center rounded-lg border border-system-200 bg-system-50 text-center text-11 text-system-500`}>Archivo eliminado</div>
        ) : (
          <MiniaturaDeAporte
            aporteId={item.id}
            tipo={item.fileType}
            sinArchivo={item.sinArchivo}
            mimeType={item.fileMimeType}
            alt={`Vista previa de ${nombreDeTipo.toLowerCase()} en ${item.campaignName}`}
            className={claseDeMiniatura}
          />
        );

        return (
          <Link
            key={item.id}
            href={href}
            className={`relative flex rounded-lg border border-system-200 bg-white shadow-sm transition-colors hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${vistaCuadricula
              ? "h-full min-w-0 flex-col p-3"
              : "items-center gap-3 p-2.5 max-md:gap-2 has-[>.aviso-pendiente]:pr-9"}`}
          >
              {requiereRevision && (
                <MarcaDePendientes
                  cantidad={1}
                  texto="aporte por revisar"
                  enEsquina
                />
              )}
              {vistaCuadricula ? (
                <>
                  {miniatura}
                  <div className="flex flex-1 flex-col text-left">
                    <div className="flex flex-wrap items-start gap-1.5">
                      <h2 className="line-clamp-2 min-w-0 flex-1 text-13 leading-5 font-bold text-system-900">{titulo}</h2>
                      <Tag tone={estadoTono} className="shrink-0">{estadoEtiqueta}</Tag>
                    </div>
                    <p className="mt-1.5 line-clamp-1 text-12 text-system-600">{subtitulo}</p>
                    <div className="mb-2 mt-1 flex min-h-4 items-center gap-2 whitespace-nowrap text-11">
                      {item.calificacion != null ? (
                        <EstrellasDeCalificacion valor={item.calificacion} className="text-13" />
                      ) : (
                        <span className="text-system-500">Sin calificación</span>
                      )}
                      <ExpDelAporte estado={item.status} expOtorgada={item.expOtorgada} className="ml-auto" />
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-system-200 pt-2 text-11 text-system-600">
                      <span className="font-semibold text-system-900">{nombreDeTipo}</span>
                      <time dateTime={item.submittedAt} className="shrink-0 font-mono">{new Date(item.submittedAt).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}</time>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {miniatura}
                  {/* Mismos tamaños que la cuadrícula (2026-12-11, a pedido del usuario): título a 13 px, el renglón de abajo a 12. */}
                  <div className="min-w-0 flex-1 overflow-hidden text-left">
                    <div className="flex min-w-0 items-center gap-2 overflow-hidden text-13">
                      <span className="truncate font-bold text-system-900">{titulo}</span>
                      <span className="shrink-0 text-system-400">•</span>
                      <span className="shrink-0 text-11 font-medium uppercase tracking-[0.08em] text-system-500">{nombreDeTipo}</span>
                    </div>
                    <div className="mt-1 flex min-w-0 items-center gap-2 overflow-hidden text-12 text-system-600">
                      <span className="truncate">{subtitulo}</span>
                      <span className="h-1 w-1 shrink-0 rounded-full bg-system-300" aria-hidden="true" />
                      <span className="hidden shrink-0 items-center md:inline-flex">
                        {item.calificacion != null ? (
                          <EstrellasDeCalificacion valor={item.calificacion} className="text-13" />
                        ) : (
                          <span className="text-system-500">Sin calificación</span>
                        )}
                      </span>
                      <span className="hidden h-1 w-1 shrink-0 rounded-full bg-system-300 md:inline-block" aria-hidden="true" />
                      <span className="shrink-0">{new Date(item.submittedAt).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}</span>
                      <span className="h-1 w-1 shrink-0 rounded-full bg-system-300" aria-hidden="true" />
                      <span className={`shrink-0 ${requiereRevision ? "font-semibold text-error-700" : ""}`}>{estadoEtiqueta}</span>
                    </div>
                    <span className="mt-1 flex items-center gap-2 md:hidden">
                      {item.calificacion != null ? (
                        <EstrellasDeCalificacion valor={item.calificacion} className="text-13" />
                      ) : (
                        <span className="text-11 text-system-500">Sin calificación</span>
                      )}
                      <ExpDelAporte estado={item.status} expOtorgada={item.expOtorgada} />
                    </span>
                  </div>
                  <span className="hidden shrink-0 md:inline-flex">
                    <ExpDelAporte estado={item.status} expOtorgada={item.expOtorgada} />
                  </span>
                  <Tag tone={estadoTono} className="hidden shrink-0 md:inline-flex">{estadoEtiqueta}</Tag>
                </>
              )}
          </Link>
        );
      })}</div>);
}
