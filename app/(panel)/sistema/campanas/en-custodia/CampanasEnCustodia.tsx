"use client";

// Interfaz del listado de campañas en custodia: filtros, estados, orden, vista y paginación.

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import BarraDeFiltros, { type ValoresDeFiltros } from "@/components/campanas/BarraDeFiltros";
import OrdenDeCampanas from "@/components/campanas/OrdenDeCampanas";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";
import SelectorDeVistaCampanas from "@/components/campanas/SelectorDeVistaCampanas";
import TarjetaDeCampanaDeSupervision from "@/components/supervision/TarjetaDeCampanaDeSupervision";
import CantidadPorPagina, { useCantidadPorPagina } from "@/components/ui/CantidadPorPagina";
import PestanasDeEstado, { guardarPestanaEnLaUrl, idDePestana } from "@/components/ui/PestanasDeEstado";
import Tag from "@/components/ui/Tag";
import { avisoSinResultados, conFiltro, etiquetasPorTematica, FILTROS_VACIOS, filtrarCampanas } from "@/lib/campanas/filtro-local";
import { ETIQUETA_DE_CAMPANA, type EstadoDeCampana } from "@/lib/campanas/sistema-opciones";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import type { CampanaSupervisable } from "@/lib/supervision/root";

const VISTA_DE_CAMPANAS = "dfg:mis-campanas:vista";
const ID_PANEL = "panel-de-campanas-en-custodia";

const PESTANAS = [
  { estado: "todas", clave: "todas", titulo: "Todas", descripcion: "Campañas que permanecen bajo la gestión del SuperUsuario.", vacia: "No hay campañas en custodia." },
  { estado: "activa", clave: "activas", titulo: "Activas", descripcion: "Siguen recibiendo aportes mientras están en custodia.", vacia: "No hay campañas activas en custodia.", punto: "bg-success-500" },
  { estado: "pausada", clave: "pausadas", titulo: "Pausadas", descripcion: "No reciben aportes; puedes reanudarlas o transferir su gestión.", vacia: "No hay campañas pausadas en custodia.", punto: "bg-warning-500" },
  { estado: "finalizada", clave: "finalizadas", titulo: "Finalizadas", descripcion: "Conservan su estado finalizado mientras están en custodia.", vacia: "No hay campañas finalizadas en custodia.", punto: "bg-system-600" },
] as const;

const VISTAS = [
  { valor: "todas", etiqueta: "Mostrar: todas" },
  { valor: "proximas", etiqueta: "Cierre en los próximos 5 días" },
];

type EstadoDePestana = (typeof PESTANAS)[number]["estado"];

function esEstadoDeCampana(estado: string): estado is EstadoDeCampana {
  return Object.hasOwn(ETIQUETA_DE_CAMPANA, estado);
}

function tematicaDe(campana: CampanaSupervisable): string {
  return campana.tag;
}

export default function CampanasEnCustodia({ campanas }: { campanas: CampanaSupervisable[] }) {
  const parametros = useSearchParams();
  const [filtros, setFiltros] = useState<ValoresDeFiltros>({ ...FILTROS_VACIOS, vista: "todas" });
  const [pagina, setPagina] = useState(1);
  const porPagina = useCantidadPorPagina();
  const [pestanaElegida, setPestanaElegida] = useState(() => parametros.get("estado"));

  const tematicas = [...new Set(campanas.map(tematicaDe).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "es"));
  const actual = PESTANAS.find((pestana) => pestana.clave === pestanaElegida) ?? PESTANAS[0];
  const filtradasPorCierre = filtros.vista === "proximas"
    ? campanas.filter((campana) => {
      const dias = (Date.parse(campana.endDate ?? "") - Date.parse(hoyEnTepic())) / 86_400_000;
      return dias >= 0 && dias <= 5;
    })
    : campanas;
  const porEstado = (estado: EstadoDePestana, lista = filtradasPorCierre) =>
    estado === "todas" ? lista : lista.filter((campana) => campana.status === estado);
  const visibles = filtrarCampanas(porEstado(actual.estado), filtros, tematicaDe, "alguno");
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(visibles.length / porPagina)));
  const visiblesPaginadas = visibles.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  function cambiarFiltro(clave: keyof ValoresDeFiltros, valor: string) {
    setFiltros((actuales) => conFiltro(actuales, clave, valor));
    setPagina(1);
  }

  function elegirPestana(clave: string) {
    setPestanaElegida(clave);
    setPagina(1);
    guardarPestanaEnLaUrl(clave);
  }

  return (
    <div className="w-full min-w-0">
      {campanas.length === 0 ? (
        <div className="rounded-lg border border-system-200 bg-white p-5 text-13 text-system-600">
          No hay campañas en custodia.
        </div>
      ) : (
        <>
          <PestanasDeEstado
            apariencia="carpeta"
            etiqueta="Estado de las campañas en custodia"
            idPanel={ID_PANEL}
            elegida={actual.clave}
            onElegir={elegirPestana}
            pestanas={PESTANAS.map((pestana) => ({
              clave: pestana.clave,
              titulo: pestana.titulo,
              punto: "punto" in pestana ? pestana.punto : undefined,
              cantidad: filtrarCampanas(porEstado(pestana.estado), filtros, tematicaDe, "alguno").length,
            }))}
          />
          <div role="tabpanel" id={ID_PANEL} aria-labelledby={idDePestana(actual.clave)}>
            <p className="mb-3 text-12 text-system-600">{actual.descripcion}</p>
            <SelectorDeVistaCampanas
              toolbar={(
                <div className="flex flex-wrap items-center gap-2 text-12 text-system-600">
                  <span>{visibles.length} {visibles.length === 1 ? "campaña" : "campañas"}</span>
                  <CantidadPorPagina nombre="Campañas" presentacion="barra" onCambiar={() => setPagina(1)} />
                </div>
              )}
              orden={<OrdenDeCampanas valor={filtros.orden} onCambiar={(valor) => cambiarFiltro("orden", valor)} compacto />}
              persistKey={VISTA_DE_CAMPANAS}
              vistaInicial="cuadricula"
              enBarra
              uniformListRows
              afterToolbar={(
                <BarraDeFiltros
                  valores={filtros}
                  vistas={VISTAS}
                  tematicas={tematicas}
                  textoSinTematica="Cualquier temática"
                  etiquetasPorTematica={etiquetasPorTematica(campanas, tematicaDe)}
                  onCambiar={cambiarFiltro}
                  ordenRedondeado
                  ordenFuera
                  colapsableEnMovil
                />
              )}
              renderChildren={(vistaCuadricula) => visibles.length === 0
                ? (
                  <p className="col-span-full rounded-lg bg-system-100 p-4 text-13 text-system-600">
                    {avisoSinResultados(porEstado(actual.estado, campanas).length, actual.vacia)}
                  </p>
                )
                : visiblesPaginadas.map((campana) => {
                  const etiquetaEstado = esEstadoDeCampana(campana.status)
                    ? ETIQUETA_DE_CAMPANA[campana.status]
                    : null;
                  return (
                    <TarjetaDeCampanaDeSupervision
                      key={campana.id}
                      campana={campana}
                      href={`/sistema/campanas/${campana.id}?origen=en-custodia`}
                      vistaCuadricula={vistaCuadricula}
                      mostrarAvance
                      etiquetas={(
                        <>
                          {etiquetaEstado && <Tag tone={etiquetaEstado.tono}>{etiquetaEstado.texto}</Tag>}
                          <Tag tone="warn">En custodia</Tag>
                        </>
                      )}
                      detalle={(
                        <div className="text-12 text-system-600">
                          <p className="font-semibold text-system-700">Motivo de entrega</p>
                          <p className="line-clamp-3 whitespace-pre-line">{campana.custodiaRootMotivo || "Sin motivo registrado."}</p>
                          <p className="mt-1 text-11 text-system-500">
                            Entregada {campana.custodiaRootEn ? new Date(campana.custodiaRootEn).toLocaleDateString("es-MX", { dateStyle: "medium", timeZone: "America/Mazatlan" }) : ""}
                          </p>
                        </div>
                      )}
                    />
                  );
                })}
            />
            <PaginacionDeCampanas
              pagina={paginaActual}
              total={visibles.length}
              porPagina={porPagina}
              alCambiar={setPagina}
              nombre="campañas en custodia"
            />
          </div>
        </>
      )}
    </div>
  );
}
