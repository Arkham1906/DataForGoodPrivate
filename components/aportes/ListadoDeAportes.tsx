"use client";
import { useCallback, useSyncExternalStore } from "react";
import SelectorDeVista from "@/components/ui/SelectorDeVista";
import Tag from "@/components/ui/Tag";
import { MiniaturaDeAporte } from "@/components/ui/ArchivoDelAporte";
import EstrellasDeCalificacion from "@/components/aportes/EstrellasDeCalificacion";
import ExpDelAporte from "@/components/gamificacion/ExpDelAporte";
import MarcaDePendientes from "@/components/pendientes/MarcaDePendientes";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import TarjetaDeAporte from "./TarjetaDeAporte";
import { ESTILOS_DE_APORTE as estilos } from "./estilos-de-aportes";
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

export function SelectorDeVistaAportes({ persistKey = CLAVE_VISTA_MIS_APORTES, vistaInicial = "cuadricula", enBarra = false }: { persistKey?: string; vistaInicial?: "lista" | "cuadricula"; enBarra?: boolean }) {
  const vistaCuadricula = useVistaDeAportes(persistKey, vistaInicial);
  return (
    <SelectorDeVista cuadricula={vistaCuadricula} onCambiar={(vista) => guardarVistaDeMisAportes(persistKey, vista)} etiqueta="Cambiar vista de aportes" enBarra={enBarra} />
  );

}

export type AporteEnListado = Pick<Contribution, "id" | "campaignId" | "campaignName" | "campaignTematica" | "fileType" | "fileMimeType" | "fileSizeBytes" | "sinArchivo" | "archivoBorrado" | "status" | "calificacion" | "expOtorgada" | "submittedAt" | "reviewedAt" | "rejectionReason"> & Partial<Pick<Contribution, "participantName" | "description">>;

function tamanoDeArchivo(bytes?: number): string | null {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}

function contextoDeEstado(item: AporteEnListado): string {
  if (item.status === "pendiente" || item.status === "espera_final") {
    const enviado = new Date(item.submittedAt).getTime();
    if (!Number.isFinite(enviado)) return "En revisión";
    const dias = Math.max(0, Math.floor((Date.now() - enviado) / (24 * 60 * 60 * 1000)));
    return dias === 0 ? "En revisión desde hoy" : `En revisión desde hace ${dias} ${dias === 1 ? "día" : "días"}`;
  }
  if (item.reviewedAt) {
    const fecha = new Date(item.reviewedAt).toLocaleDateString("es-MX", { day: "numeric", month: "short" });
    return item.status === "aceptado" ? `Aceptado el ${fecha}` : item.status === "rechazado" ? `Rechazado el ${fecha}` : "";
  }
  return "";
}

export function ListadoDeAportes({ items, vistaDelCreador = false, vistaDelRevisor, persistKey = CLAVE_VISTA_MIS_APORTES, formato, marcarPorRevisar = false, vistaInicial = "cuadricula", volverA }: {
  items: AporteEnListado[];
  vistaDelCreador?: boolean;
  vistaDelRevisor?: BandejaDeRevision;
  persistKey?: string;
  vistaInicial?: "lista" | "cuadricula";
  formato?: "lista" | "cuadricula";
  marcarPorRevisar?: boolean;
  volverA?: string;
}) {
  const vistaGuardada = useVistaDeAportes(persistKey, vistaInicial);
  const vistaCuadricula = formato ? formato === "cuadricula" : vistaGuardada;
  return <div className={vistaCuadricula ? estilos.rejilla : estilos.filas}>{items.map((item) => {
    const requiereRevision = marcarPorRevisar && item.status === "pendiente";
    const estadoEtiqueta = item.status === "aceptado" ? "Aceptado" : item.status === "rechazado" ? "Rechazado" : "En revisión";
    const estadoTono = item.status === "aceptado" ? "ok" : item.status === "rechazado" || requiereRevision ? "danger" : "warn";
    const nombreDeTipo = NOMBRE_DE_TIPO[item.fileType];
    const tamano = tamanoDeArchivo(item.fileSizeBytes);
    const contexto = contextoDeEstado(item);
    const nota = item.status === "rechazado" && item.rejectionReason
      ? `Motivo: ${item.rejectionReason}`
      : undefined;
    const href = vistaDelRevisor ? `/revisiones/${item.id}?bandeja=${vistaDelRevisor}`
      : vistaDelCreador ? `/mis-campanas/${item.campaignId}/aportes/${item.id}` : `/mis-aportes/${item.campaignId}/${item.id}`;
    const titulo = vistaDelCreador || vistaDelRevisor ? item.participantName || "Anónimo" : item.campaignName;
    const subtitulo = vistaDelRevisor ? [item.campaignName, item.description].filter(Boolean).join(" · ")
      : vistaDelCreador ? item.description || "Sin descripción" : item.campaignTematica || "Sin temática";
    const claseDeMiniatura = vistaCuadricula ? estilos.miniaturaCuadricula : estilos.miniaturaLista;
    return <TarjetaDeAporte
      key={item.id}
      href={volverA && !vistaDelCreador && !vistaDelRevisor ? `${href}?volver=${encodeURIComponent(volverA)}` : href}
      cuadricula={vistaCuadricula}
      titulo={titulo}
      descripcion={subtitulo}
      nota={nota}
      miniatura={item.archivoBorrado ? (
        <div className={`${claseDeMiniatura} grid place-items-center rounded-lg border border-system-200 bg-system-50 text-center ${vistaCuadricula ? estilos.datos : estilos.datosLista}`}>Archivo eliminado</div>
      ) : <MiniaturaDeAporte aporteId={item.id} tipo={item.fileType} sinArchivo={item.sinArchivo} mimeType={item.fileMimeType} alt={`Vista previa de ${nombreDeTipo.toLowerCase()} en ${item.campaignName}`} className={claseDeMiniatura} />}
      estado={<Tag tone={estadoTono} className={estilos.etiqueta}>{estadoEtiqueta}</Tag>}
      detalles={<>
        <span className="font-semibold">{nombreDeTipo}</span>
        {tamano ? <span>{tamano}</span> : null}
        <time dateTime={item.submittedAt} title={new Date(item.submittedAt).toLocaleString("es-MX")}>
          {new Date(item.submittedAt).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}
        </time>
        {contexto ? <span>{contexto}</span> : null}
      </>}
      calificacion={<>
        {item.calificacion != null ? <EstrellasDeCalificacion valor={item.calificacion} className={estilos.calificacion} /> : <span className="text-system-500">Sin calificación</span>}
        <ExpDelAporte estado={item.status} expOtorgada={item.expOtorgada} className={estilos.recompensa} />
      </>}
      aviso={requiereRevision ? <MarcaDePendientes cantidad={1} texto="aporte por revisar" enEsquina /> : undefined}
    />;
  })}</div>;
}
