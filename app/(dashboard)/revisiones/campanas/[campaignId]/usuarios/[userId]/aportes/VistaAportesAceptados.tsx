"use client";

// Presenta los aportes aceptados de un usuario en lista o cuadrícula.

import { useState, useSyncExternalStore } from "react";
import Button from "@/components/ui/Button";
import Tag from "@/components/ui/Tag";
import TarjetaDeAporte from "@/components/aportes/TarjetaDeAporte";
import { ESTILOS_DE_APORTE as estilos } from "@/components/aportes/estilos-de-aportes";
import { MiniaturaDeAporte } from "@/components/ui/ArchivoDelAporte";
import EstrellasDeCalificacion from "@/components/aportes/EstrellasDeCalificacion";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import FiltrosDeAportes, { FILTROS_DE_APORTES_INICIALES, OrdenDeAportes, filtrarAportes, type FiltrosDeAportes as ValoresDeFiltros } from "@/components/revisiones/FiltrosDeAportes";
import PaginacionDeCampanas, { ELEMENTOS_POR_PAGINA } from "@/components/campanas/PaginacionDeCampanas";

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
  const tipos = [...new Set(aportes.map((aporte) => aporte.fileType))].sort();
  const filtrados = filtrarAportes(aportes, filtros, (aporte) => aporte.submittedAt);
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(filtrados.length / ELEMENTOS_POR_PAGINA)));
  const paginados = filtrados.slice((paginaActual - 1) * ELEMENTOS_POR_PAGINA, paginaActual * ELEMENTOS_POR_PAGINA);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tag tone="ok">{aportes.length} aceptados</Tag>
        <div className="flex items-center gap-2">
        <OrdenDeAportes conCalificacion valor={filtros.orden} onCambiar={(orden) => { setFiltros((actual) => ({ ...actual, orden })); setPagina(1); }} />
        <div role="group" aria-label="Cambiar vista de aportes aceptados" className="relative flex shrink-0 gap-0 overflow-hidden rounded-lg border border-system-300 bg-system-100 p-1">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-[5px] top-[5px] z-0 h-10 w-10 rounded-md bg-brand-600 shadow-inner transition-transform duration-200 ease-out motion-reduce:transition-none ${vistaCuadricula ? "translate-x-full" : "translate-x-0"}`}
          />
          <Button
            type="button"
            size="sm"
            className={`!relative !z-10 !size-10 !rounded-md !border-transparent !bg-transparent !p-0 hover:!bg-transparent ${!vistaCuadricula ? "!text-white" : "!text-system-600"}`}
            onClick={() => guardarVistaCuadricula(false)}
            aria-label="Vista de lista"
            aria-pressed={!vistaCuadricula}
            title="Vista de lista"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            </svg>
          </Button>
          <Button
            type="button"
            size="sm"
            className={`!relative !z-10 !size-10 !rounded-md !border-transparent !bg-transparent !p-0 hover:!bg-transparent ${vistaCuadricula ? "!text-white" : "!text-system-600"}`}
            onClick={() => guardarVistaCuadricula(true)}
            aria-label="Vista cuadriculada"
            aria-pressed={vistaCuadricula}
            title="Vista cuadriculada"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <rect x="4" y="4" width="6" height="6" rx="1" />
              <rect x="14" y="4" width="6" height="6" rx="1" />
              <rect x="4" y="14" width="6" height="6" rx="1" />
              <rect x="14" y="14" width="6" height="6" rx="1" />
            </svg>
          </Button>
        </div>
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
      <PaginacionDeCampanas pagina={paginaActual} total={filtrados.length} alCambiar={setPagina} nombre="aportes aceptados" />
      </>
      )}
    </>
  );
}
