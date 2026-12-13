"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BarraDeFiltros, { type ValoresDeFiltros } from "@/components/campanas/BarraDeFiltros";
import OrdenDeCampanas from "@/components/campanas/OrdenDeCampanas";
import PaginacionDeCampanas, { CAMPANAS_POR_PAGINA } from "@/components/campanas/PaginacionDeCampanas";
import SelectorDeVistaCampanas from "@/components/campanas/SelectorDeVistaCampanas";
import TarjetaDeCampanaDeSupervision from "@/components/supervision/TarjetaDeCampanaDeSupervision";
import Tag from "@/components/ui/Tag";
import { avisoSinResultados, etiquetasPorTematica, filtrarCampanas, opcionesDeTematica } from "@/lib/campanas/filtro-local";
import { ordenDeCampanasValido } from "@/lib/campanas/sistema-opciones";
import { ubicacionesDeCampana } from "@/lib/campanas/ubicacion";
import { opcionDeLaUrl, paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { DESCRIPCION_DE_PESTANA, FILTROS_DE_LISTA_DE_SUPERVISION, parametrosDeListaRoot, type PestanaDeListaDeSupervision } from "@/lib/supervision/descripcion-de-pestanas";
import type { CampanaSupervisable } from "@/lib/supervision/root";

const MODO_DE_TIPOS = "alguno";
const OPCIONES_DE_SUPERVISOR = [
  { valor: "mia", etiqueta: "A mi cargo" },
  { valor: "otro", etiqueta: "Otro supervisor" },
  { valor: "libre", etiqueta: "Sin asignar" },
];
const ESTADOS: Record<string, { texto: string; tono: "ok" | "warn" | "danger" | "default" }> = {
  activa: { texto: "Activa", tono: "ok" },
  aceptada: { texto: "Programada", tono: "warn" },
  pausada: { texto: "Pausada", tono: "warn" },
  finalizada: { texto: "Finalizada", tono: "default" },
  rechazada: { texto: "Rechazada", tono: "danger" },
  en_revision: { texto: "En revisión", tono: "warn" },
};

const tematicaDe = (campana: CampanaSupervisable) => campana.tag;

export default function ListaDeCampanasRoot({ listas, vista }: {
  listas: Record<PestanaDeListaDeSupervision, CampanaSupervisable[]>;
  vista: PestanaDeListaDeSupervision;
}) {
  const consulta = useSearchParams();
  const campanas = listas[vista];
  const opcionesDeSupervisor = vista === "pending"
    ? OPCIONES_DE_SUPERVISOR.filter(({ valor }) => valor !== "otro").map((opcion) =>
      opcion.valor === "libre" ? { ...opcion, etiqueta: "Disponibles" } : opcion)
    : OPCIONES_DE_SUPERVISOR;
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
    window.history.replaceState(null, "", window.location.pathname + parametrosDeListaRoot(vista, 1, params));
  }

  function cambiarFiltro(clave: keyof ValoresDeFiltros, valor: string) {
    aplicarFiltros(clave === "tematica" ? { tematica: valor, etiqueta: "" } : { [clave]: valor });
  }

  const seleccion = campanas.filter((campana) =>
    (!filtros.clasificacion || campana.supervision === filtros.clasificacion) &&
    (!filtros.ubicacion || ubicacionesDeCampana(campana).some(({ valor }) => valor === filtros.ubicacion))
  );
  const visibles = filtrarCampanas(seleccion, filtros, tematicaDe, MODO_DE_TIPOS);
  // Las demás vistas mantienen las campañas a cargo del SuperUsuario antes que las de otros supervisores.
  const ordenadas = vista === "pending" || vista === "todas" ? visibles : [
    ...visibles.filter((c) => c.supervision === "mia"),
    ...visibles.filter((c) => c.supervision !== "mia"),
  ];
  const pagina = Math.min(paginaDeLaUrl(consulta.get("pagina")), Math.max(1, Math.ceil(ordenadas.length / CAMPANAS_POR_PAGINA)));
  const inicio = (pagina - 1) * CAMPANAS_POR_PAGINA;
  const paginaDeCampanas = ordenadas.slice(inicio, inicio + CAMPANAS_POR_PAGINA);
  const enlaceDeRegreso = parametrosDeListaRoot(vista, pagina, consulta);
  const datosPorDecidir = listas.finished.filter((c) => c.supervision !== "otro" && c.datosAbiertos?.estado === "pendiente").length;

  return (
    <>
      <header className="mb-5">
        <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-600">Supervisión · SuperUsuario</h1>
        <p className="mt-1 text-[13px] text-system-600">
          {vista === "todas" ? "Campañas en revisión, supervisadas, reportadas o rechazadas y finalizadas." : DESCRIPCION_DE_PESTANA[vista]}
        </p>
        <p role="status" className="mt-1 text-[13px] text-system-500">{visibles.length} {visibles.length === 1 ? "campaña" : "campañas"}</p>
      </header>
      {datosPorDecidir > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning-500 bg-warning-50 p-4" role="status">
          <p className="text-[13px] text-warning-900">
            {datosPorDecidir} {datosPorDecidir === 1 ? "campaña finalizada espera" : "campañas finalizadas esperan"} tu decisión sobre sus datos abiertos.
          </p>
          <Link href={`/supervisar${parametrosDeListaRoot("finished")}`} className="rounded-pill border border-system-300 bg-white px-3.5 py-1.5 text-[13px] font-semibold text-system-900 hover:border-brand-600">
            Ver campañas finalizadas
          </Link>
        </div>
      )}
      <SelectorDeVistaCampanas
        vistaInicial="lista"
        toolbar={<span className="text-[12px] text-system-500">Vista</span>}
        orden={<OrdenDeCampanas valor={filtros.orden} onCambiar={(valor) => cambiarFiltro("orden", valor)} />}
        persistKey="dfg:root:supervision:campanas:vista"
        uniformListRows
        afterToolbar={(
          <BarraDeFiltros
            key={vista}
            etiquetaDeTipo="Tipo de aporte"
            ordenFuera
            valores={filtros}
            textoSinTematica="Cualquier temática"
            tematicas={opcionesDeTematica(listas.todas.map(tematicaDe))}
            etiquetasPorTematica={etiquetasPorTematica(listas.todas, tematicaDe)}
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
          <div className="col-span-full rounded-lg border border-system-200 bg-white p-5 text-[13px] text-system-600">
            {avisoSinResultados(campanas.length, "No hay campañas en esta pestaña.", {
              tipo: filtros.tipo,
              sinFiltroDeTipo: filtrarCampanas(seleccion, { ...filtros, tipo: "" }, tematicaDe).length,
              modo: MODO_DE_TIPOS,
            })}
          </div>
        ) : paginaDeCampanas.map((campana) => {
          const href = `/supervisar/${campana.id}`;
          const estado = ESTADOS[campana.status];
          const disponible = campana.status === "en_revision" && campana.supervision === "libre";
          return (
            <TarjetaDeCampanaDeSupervision
              key={campana.id}
              campana={campana}
              href={href + enlaceDeRegreso}
              rutaPendiente={href}
              vistaCuadricula={vistaCuadricula}
              detalle={<p className="mt-1 text-[12px] text-system-600">Supervisa: {campana.supervisadaPor ?? "Sin asignar"}</p>}
              mostrarAvance={vista === "supervised"}
              etiquetas={(
                <>
                  {estado && <Tag tone={estado.tono}>{disponible ? "Disponible" : estado.texto}</Tag>}
                  {campana.latestSupervisionAction === "reportada" && <Tag tone="warn">Reportada</Tag>}
                  {campana.datosAbiertos?.estado === "pendiente" && <Tag tone="warn">Datos por decidir</Tag>}
                </>
              )}
            />
          );
        })}
      />
      <PaginacionDeCampanas
        pagina={pagina}
        total={visibles.length}
        nombre="campañas de supervisión"
        alCambiar={(numero) => window.history.replaceState(null, "", window.location.pathname + parametrosDeListaRoot(vista, numero, consulta))}
      />
    </>
  );
}
