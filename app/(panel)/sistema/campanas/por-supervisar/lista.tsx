"use client";

import CantidadPorPagina, { useCantidadPorPagina } from "@/components/ui/CantidadPorPagina";


// Lista de /sistema/campanas/por-supervisar (2026-12-14; antes pestanas.tsx de /supervisar, con las pestañas por
// estado del Modo supervisor). Solo «por supervisar»: las demás vistas son filtros del Listado. Filtros en la URL
// (window.history, sin volver al servidor): búsqueda, temática, subtemática, tipo, ubicación, «Quién supervisa» y orden.
// Cada tarjeta abre la ficha con ?origen=por-supervisar y los filtros, para que «Volver» regrese aquí.

import { useSearchParams } from "next/navigation";
import BarraDeFiltros, { type ValoresDeFiltros } from "@/components/campanas/BarraDeFiltros";
import OrdenDeCampanas from "@/components/campanas/OrdenDeCampanas";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";
import SelectorDeVistaCampanas from "@/components/campanas/SelectorDeVistaCampanas";
import TarjetaDeCampanaDeSupervision from "@/components/supervision/TarjetaDeCampanaDeSupervision";
import Tag from "@/components/ui/Tag";
import { avisoSinResultados, etiquetasPorTematica, filtrarCampanas, opcionesDeTematica } from "@/lib/campanas/filtro-local";
import { ordenDeCampanasValido } from "@/lib/campanas/sistema-opciones";
import { ubicacionesDeCampana } from "@/lib/campanas/ubicacion";
import { opcionDeLaUrl, paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { FILTROS_DE_LISTA_DE_SUPERVISION } from "@/lib/supervision/descripcion-de-pestanas";
import type { CampanaSupervisable } from "@/lib/supervision/root";

const MODO_DE_TIPOS = "alguno";
const opcionesDeSupervisor = [
  { valor: "mia", etiqueta: "A mi cargo" },
  { valor: "libre", etiqueta: "Disponibles" },
];

const tematicaDe = (campana: CampanaSupervisable) => campana.tag;

/** Los filtros y la página, para la URL de esta lista y para volver a ella desde la ficha. */
function consultaDeLaLista(pagina: number, filtros: Pick<URLSearchParams, "get">): string {
  const params = new URLSearchParams();
  const cantidad = filtros.get("cantidad");
  if (cantidad) params.set("cantidad", cantidad);
  for (const clave of FILTROS_DE_LISTA_DE_SUPERVISION) {
    const valor = filtros.get(clave);
    if (valor) params.set(clave, valor);
  }
  if (pagina > 1) params.set("pagina", String(pagina));
  return params.toString();
}

const conConsulta = (consulta: string) => (consulta ? `?${consulta}` : "");

export default function ListaPorSupervisar({ campanas }: { campanas: CampanaSupervisable[] }) {
  const consulta = useSearchParams();
  const ubicaciones = [...new Map(campanas.flatMap(ubicacionesDeCampana).map(({ valor, etiqueta }) => [valor, etiqueta]))]
    .map(([valor, etiqueta]) => ({ valor, etiqueta }))
    .sort((a, b) => a.valor === "pais" ? -1 : b.valor === "pais" ? 1 : a.etiqueta.localeCompare(b.etiqueta, "es-MX"));
  const filtros: ValoresDeFiltros = {
    q: consulta.get("q") ?? "",
    tematica: consulta.get("tematica") ?? "",
    etiqueta: consulta.get("etiqueta") ?? "",
    tipo: consulta.get("tipo") ?? "",
    orden: ordenDeCampanasValido(consulta.get("orden")),
    ubicacion: opcionDeLaUrl(consulta.get("ubicacion"), ubicaciones.map(({ valor }) => valor)),
    clasificacion: opcionDeLaUrl(consulta.get("clasificacion"), opcionesDeSupervisor.map(({ valor }) => valor)),
  };

  function aplicarFiltros(cambios: Partial<ValoresDeFiltros>) {
    const params = new URLSearchParams(window.location.search);
    for (const clave of FILTROS_DE_LISTA_DE_SUPERVISION) {
      const valor = cambios[clave];
      if (valor === undefined) continue;
      if (valor) params.set(clave, valor);
      else params.delete(clave);
    }
    window.history.replaceState(null, "", window.location.pathname + conConsulta(consultaDeLaLista(1, params)));
  }

  function cambiarFiltro(clave: keyof ValoresDeFiltros, valor: string) {
    aplicarFiltros(clave === "tematica" ? { tematica: valor, etiqueta: "" } : { [clave]: valor });
  }

  const seleccion = campanas.filter((campana) =>
    (!filtros.clasificacion || campana.supervision === filtros.clasificacion) &&
    (!filtros.ubicacion || ubicacionesDeCampana(campana).some(({ valor }) => valor === filtros.ubicacion))
  );
  const visibles = filtrarCampanas(seleccion, filtros, tematicaDe, MODO_DE_TIPOS);
  const porPagina = useCantidadPorPagina();
  const pagina = Math.min(paginaDeLaUrl(consulta.get("pagina")), Math.max(1, Math.ceil(visibles.length / porPagina)));
  const inicio = (pagina - 1) * porPagina;
  const paginaDeCampanas = visibles.slice(inicio, inicio + porPagina);
  // La ficha sabe volver aquí con los mismos filtros y la misma página.
  const regreso = new URLSearchParams(consultaDeLaLista(pagina, consulta));
  regreso.set("origen", "por-supervisar");

  return (
    <>
      <p role="status" className="mb-4 text-13 text-system-500">
        {visibles.length} {visibles.length === 1 ? "campaña" : "campañas"}
        {visibles.length < campanas.length ? ` de ${campanas.length}` : ""}
      </p>
      <SelectorDeVistaCampanas
        vistaInicial="lista"
        toolbar={<CantidadPorPagina nombre="Campañas" presentacion="barra" />}
        enBarra
        orden={<OrdenDeCampanas valor={filtros.orden} onCambiar={(valor) => cambiarFiltro("orden", valor)} compacto />}
        persistKey="dfg:root:campanas:por-supervisar:vista"
        uniformListRows
        afterToolbar={(
          <BarraDeFiltros
            etiquetaDeTipo="Tipo de aporte"
            ordenFuera
            valores={filtros}
            textoSinTematica="Cualquier temática"
            tematicas={opcionesDeTematica(campanas.map(tematicaDe))}
            etiquetasPorTematica={etiquetasPorTematica(campanas, tematicaDe)}
            listasAdicionales={[
              { clave: "ubicacion", etiqueta: "Filtrar por ubicación", todas: "Cualquier ubicación", opciones: ubicaciones },
              { clave: "clasificacion", etiqueta: "Quién supervisa", todas: "Supervisión: cualquiera", opciones: opcionesDeSupervisor },
            ]}
            onCambiar={cambiarFiltro}
            onAplicarPanel={aplicarFiltros}
            colapsableEnMovil
          />
        )}
        renderChildren={(vistaCuadricula) => paginaDeCampanas.length === 0 ? (
          <div className="col-span-full rounded-lg border border-system-200 bg-white p-5 text-13 text-system-600">
            {avisoSinResultados(campanas.length, "No hay campañas que esperen tu supervisión.", {
              tipo: filtros.tipo,
              sinFiltroDeTipo: filtrarCampanas(seleccion, { ...filtros, tipo: "" }, tematicaDe).length,
              modo: MODO_DE_TIPOS,
            })}
          </div>
        ) : paginaDeCampanas.map((campana) => {
          const href = `/sistema/campanas/${campana.id}`;
          const disponible = campana.supervision === "libre";
          return (
            <TarjetaDeCampanaDeSupervision
              key={campana.id}
              campana={campana}
              href={`${href}?${regreso}`}
              rutaPendiente={href}
              vistaCuadricula={vistaCuadricula}
              detalle={<p className="mt-1 text-12 text-system-600">Supervisa: {campana.supervisadaPor ?? "Sin asignar"}</p>}
              mostrarAvance={false}
              etiquetas={<Tag tone="warn">{disponible ? "Disponible" : "Tomada por ti"}</Tag>}
            />
          );
        })}
      />
      <PaginacionDeCampanas porPagina={porPagina}
        pagina={pagina}
        total={visibles.length}
        nombre="campañas por supervisar"
        alCambiar={(numero) => window.history.replaceState(null, "", window.location.pathname + conConsulta(consultaDeLaLista(numero, consulta)))}
      />
    </>
  );
}
