"use client";

import CantidadPorPagina, { useCantidadPorPagina } from "@/components/ui/CantidadPorPagina";


// Presenta los aportes aceptados de un usuario en lista o cuadrícula.

import { useState, useSyncExternalStore } from "react";
import SelectorDeVista from "@/components/ui/SelectorDeVista";
import Tag from "@/components/ui/Tag";
import TarjetaDeAporte from "@/components/aportes/TarjetaDeAporte";
import { ESTILOS_DE_APORTE as estilos } from "@/components/aportes/estilos-de-aportes";
import { MiniaturaDeAporte } from "@/components/ui/ArchivoDelAporte";
import EstrellasDeCalificacion from "@/components/aportes/EstrellasDeCalificacion";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import FiltrosDeAportes, { FILTROS_DE_APORTES_INICIALES, OrdenDeAportes, filtrarAportes, type FiltrosDeAportes as ValoresDeFiltros } from "@/components/revisiones/FiltrosDeAportes";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";

const CLAVE_VISTA = "dfg:revisiones:aportes-aceptados:vista";
const EVENTO_VISTA = "dfg:revisiones:aportes-aceptados:vista-cambio";
let vistaCuadriculaEnMemoria = false;

function leerVistaCuadricula(): boolean {
  try {
    return window.localStorage.getItem(CLAVE_VISTA) === "cuadricula";
  } catch {
    return vistaCuadriculaEnMemoria;
  }
}

function suscribirVista(alCambiar: () => void): () => void {
  window.addEventListener("storage", alCambiar);
  window.addEventListener(EVENTO_VISTA, alCambiar);
  return () => {
    window.removeEventListener("storage", alCambiar);
    window.removeEventListener(EVENTO_VISTA, alCambiar);
  };
}

function guardarVistaCuadricula(vistaCuadricula: boolean): void {
  vistaCuadriculaEnMemoria = vistaCuadricula;
  try {
    window.localStorage.setItem(CLAVE_VISTA, vistaCuadricula ? "cuadricula" : "lista");
  } catch {
    // Si el navegador bloquea el almacenamiento, la selección dura mientras la página siga abierta.
  }
  window.dispatchEvent(new Event(EVENTO_VISTA));
}

type AporteAceptado = {
  id: string;
  participantId: string;
  sinCuenta: boolean;
  participantName: string;
  description: string;
  fileType: string;
  fileMimeType?: string;
  calificacion: number | null;
  status: "aceptado";
  submittedAt: string;
  acceptedAt: string | null;
  sinArchivo: boolean;
  archivoBorrado: boolean;
};

export default function VistaAportesAceptados({
  campaignId,
  aportes,
}: {
  campaignId: string;
  aportes: AporteAceptado[];
}) {
  const vistaCuadricula = useSyncExternalStore(suscribirVista, leerVistaCuadricula, () => false);
  const [filtros, setFiltros] = useState<ValoresDeFiltros>({ ...FILTROS_DE_APORTES_INICIALES, calificacion: "", origen: "" });
  const [pagina, setPagina] = useState(1);
  const porPagina = useCantidadPorPagina();
  const tipos = [...new Set(aportes.map((aporte) => aporte.fileType))].sort();
  const filtrados = filtrarAportes(aportes, filtros, (aporte) => aporte.submittedAt);
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(filtrados.length / porPagina)));
  const paginados = filtrados.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tag tone="ok">{aportes.length} aceptados</Tag>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          <CantidadPorPagina nombre="Aportes" presentacion="barra" onCambiar={() => setPagina(1)} />
          <OrdenDeAportes conCalificacion valor={filtros.orden} onCambiar={(orden) => { setFiltros((actual) => ({ ...actual, orden })); setPagina(1); }} compacto />
          <SelectorDeVista cuadricula={vistaCuadricula} onCambiar={guardarVistaCuadricula} etiqueta="Cambiar vista de aportes aceptados" enBarra />
        </div>
      </div>
      <FiltrosDeAportes filtros={filtros} tipos={tipos} alCambiar={(cambio) => { setFiltros((actual) => ({ ...actual, ...cambio })); setPagina(1); }} />
      {filtrados.length === 0 ? (
        <p className="rounded-lg border border-dashed border-system-300 p-6 text-13 text-system-600">
          {aportes.length === 0 ? "Aún no has aceptado aportes de usuarios en esta campaña." : "Ningún aporte aceptado coincide con los filtros."}
        </p>
      ) : (
      <>
      <div className={vistaCuadricula ? estilos.rejilla : estilos.filas}>
        {paginados.map((aporte) => {
          const miniatura = vistaCuadricula ? estilos.miniaturaCuadricula : estilos.miniaturaLista;
          return <TarjetaDeAporte
            key={aporte.id}
            href={`/revisiones/campanas/${campaignId}/usuarios/${aporte.participantId}/aportes/${aporte.id}`}
            cuadricula={vistaCuadricula}
            titulo={aporte.participantName || "Anónimo"}
            descripcion={aporte.description || "Sin descripción"}
            miniatura={aporte.archivoBorrado ? (
              <div className={`${miniatura} flex items-center justify-center rounded-lg border border-dashed border-system-300 bg-system-100 text-center ${estilos.datos}`}>Archivo eliminado</div>
            ) : <MiniaturaDeAporte aporteId={aporte.id} tipo={aporte.fileType} sinArchivo={aporte.sinArchivo} mimeType={aporte.fileMimeType} alt={`Aporte de ${aporte.participantName}`} className={miniatura} />}
            estado={<Tag tone="ok" className={estilos.etiqueta}>Aceptado</Tag>}
            detalles={<>
              <span>Aporte #{aporte.id}</span>
              <span>{NOMBRE_DE_TIPO[aporte.fileType as keyof typeof NOMBRE_DE_TIPO] ?? aporte.fileType}</span>
              <time dateTime={aporte.submittedAt}>Enviado: {new Date(aporte.submittedAt).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</time>
              <span>Aceptado: {aporte.acceptedAt ? new Date(aporte.acceptedAt).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" }) : "Sin dato"}</span>
            </>}
            calificacion={aporte.calificacion == null ? <span>Sin calificación</span> : <EstrellasDeCalificacion valor={aporte.calificacion} className={estilos.calificacion} />}
            accion="Ver detalles →"
          />;
        })}
      </div>
      <PaginacionDeCampanas porPagina={porPagina} pagina={paginaActual} total={filtrados.length} alCambiar={setPagina} nombre="aportes aceptados" />
      </>
      )}
    </>
  );
}
