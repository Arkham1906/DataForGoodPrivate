"use client";

import CantidadPorPagina, { useCantidadPorPagina } from "@/components/ui/CantidadPorPagina";


import { useState } from "react";
import { ListadoDeAportes, SelectorDeVistaAportes } from "@/components/aportes/ListadoDeAportes";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";
import FiltrosDeAportes, { FILTROS_DE_APORTES_INICIALES, filtrarAportes, OrdenDeAportes, type FiltrosDeAportes as Valores } from "@/components/revisiones/FiltrosDeAportes";
import Button from "@/components/ui/Button";
import { plural } from "@/lib/pendientes/tipos";
import type { AporteDeRevision } from "@/lib/revisiones/aportes";
import { BANDEJAS_DE_REVISION, type BandejaDeRevision } from "@/lib/revisiones/bandejas";

const CLAVE_VISTA = "dfg:revisiones:bandejas:vista";

export default function BandejaDeAportes({ bandeja, aportes }: { bandeja: BandejaDeRevision; aportes: AporteDeRevision[] }) {
  const { titulo, vacio, decisiones } = BANDEJAS_DE_REVISION[bandeja];
  const conCalificacion = decisiones.some((decision) => decision === "aceptado");
  const filtrosIniciales: Valores = {
    ...FILTROS_DE_APORTES_INICIALES,
    campanaId: "",
    tematica: "",
    origen: "",
    ...(conCalificacion ? { calificacion: "" } : {}),
  };
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [pagina, setPagina] = useState(1);
  const porPagina = useCantidadPorPagina();
  const tipos = [...new Set(aportes.map((aporte) => aporte.fileType))].sort();
  const campanas = [...new Map(aportes.map((aporte) => [aporte.campaignId, aporte.campaignName]))].sort((a, b) => a[1].localeCompare(b[1], "es"));
  const tematicas = [...new Set(aportes.map((aporte) => aporte.campaignTematica).filter((tema): tema is string => Boolean(tema)))].sort((a, b) => a.localeCompare(b, "es"));
  const filtrados = filtrarAportes(aportes, filtros, (aporte) => aporte.submittedAt);
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(filtrados.length / porPagina)));
  const inicio = (paginaActual - 1) * porPagina;
  const filtrosAplicados = Object.keys(filtros).some((clave) => filtros[clave as keyof Valores] !== filtrosIniciales[clave as keyof Valores]);

  function cambiarFiltros(cambio: Partial<Valores>) {
    setFiltros((actual) => ({ ...actual, ...cambio }));
    setPagina(1);
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-13 text-system-600">
          {filtrados.length === aportes.length ? plural(aportes.length, "aporte", "aportes") : `${filtrados.length} de ${plural(aportes.length, "aporte", "aportes")}`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <CantidadPorPagina nombre="Aportes" presentacion="barra" onCambiar={() => setPagina(1)} />
          <OrdenDeAportes conCalificacion={conCalificacion} valor={filtros.orden} onCambiar={(orden) => cambiarFiltros({ orden })} compacto />
          <SelectorDeVistaAportes persistKey={CLAVE_VISTA} vistaInicial="lista" enBarra />
        </div>
      </div>
      <FiltrosDeAportes filtros={filtros} tipos={tipos} campanas={campanas} tematicas={tematicas} alCambiar={cambiarFiltros} />
      {filtrosAplicados && (
        <div className="mb-4 flex justify-end">
          <Button type="button" size="sm" onClick={() => cambiarFiltros(filtrosIniciales)}>Limpiar filtros</Button>
        </div>
      )}
      {filtrados.length === 0 ? (
        <p className="rounded-lg border border-dashed border-system-300 p-6 text-13 text-system-600">
          {aportes.length ? "Ningún aporte coincide con los filtros." : vacio}
        </p>
      ) : (
        <>
          <ListadoDeAportes
            items={filtrados.slice(inicio, inicio + porPagina)}
            vistaDelRevisor={bandeja}
            marcarPorRevisar
            persistKey={CLAVE_VISTA}
            vistaInicial="lista"
          />
          <PaginacionDeCampanas porPagina={porPagina} pagina={paginaActual} total={filtrados.length} alCambiar={setPagina} nombre={titulo.toLowerCase()} />
        </>
      )}
    </>
  );
}
