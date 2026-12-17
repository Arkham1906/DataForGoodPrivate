"use client";

// Listado global de los aportes del usuario, sin agruparlos por campaña.
// Los aportes van separados por estado en pestañas: se ve una
// a la vez, con su número; la elegida queda en la URL (?estado=) y, sin estado, abre «Mapa de aportes». Las
// pestañas reemplazan el filtro "Estado"; los demás filtros y el orden se aplican dentro de cada una.

import SelectorDeCantidadDeAportes from "@/components/aportes/SelectorDeCantidadDeAportes";
import MapaDeAportes from "@/components/gamificacion/MapaDeAportes";
import { cantidadDeAportes } from "@/lib/campanas/paginacion";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import { ListadoDeAportes, SelectorDeVistaAportes, useVistaDeAportes } from "@/components/aportes/ListadoDeAportes";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PestanasDeEstado, { idDePestana } from "@/components/ui/PestanasDeEstado";
import SelectorDeOrden from "@/components/ui/SelectorDeOrden";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";
import { EsqueletoDeFiltros, EsqueletoDeFilas, EsqueletoDeTarjetas } from "@/components/ui/Esqueletos";
import { BASE_PATH } from "@/lib/base-path";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import { coincideConLaBusqueda, normalizarParaBuscar, opcionDeLaUrl, paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { CLAVES_DE_CALIFICACION, coincideLaCalificacion, SIN_TEMATICA_DE_APORTE, FILTROS_DE_CALIFICACION } from "@/lib/aportes/filtros-de-mis-aportes";
import { compararAportes, ORDENES_DE_MIS_APORTES } from "@/lib/aportes/orden";
import type { Contribution, DataType } from "@/types";
import type { DatosDelMapaDeAportes } from "@/lib/gamificacion/mapa-de-aportes-tipos";
import { ENLACE_A_CALIFICACIONES, PESTANAS_DE_ESTADO, type EstadoDePestana } from "./PestanasDeMisAportes";

const TIPOS: { value: DataType; label: string }[] = [
  { value: "texto", label: "Texto" }, { value: "foto", label: "Foto" }, { value: "video", label: "Video" },
  { value: "audio", label: "Audio" }, { value: "documento", label: "Archivo" },
];

function pestanaDe(status: Contribution["status"]): EstadoDePestana {
  return status === "aceptado" ? "aceptado" : status === "rechazado" ? "rechazado" : "pendiente";
}

function guardarFiltrosEnLaUrl(cambios: Partial<Record<"campana" | "tematica" | "calificacion" | "estado" | "pagina" | "cantidad" | "busqueda" | "tipo" | "orden", string>>) {
  const url = new URL(window.location.href);
  for (const [clave, valor] of Object.entries(cambios)) {
    if (valor) url.searchParams.set(clave, valor);
    else url.searchParams.delete(clave);
  }
  window.history.replaceState(null, "", url);
}

export default function ListaDeMisAportes({ mapa }: { mapa: DatosDelMapaDeAportes | null }) {
  const [items, setItems] = useState<Contribution[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const parametros = useSearchParams();
  const tipo = opcionDeLaUrl(parametros.get("tipo"), TIPOS.map((opcion) => opcion.value));
  const busqueda = parametros.get("busqueda") ?? "";
  const porPagina = cantidadDeAportes(parametros.get("cantidad"));
  const pagina = paginaDeLaUrl(parametros.get("pagina"));
  const campanaId = parametros.get("campana") ?? "";
  const tematica = parametros.get("tematica") ?? "";
  const calificacion = opcionDeLaUrl(parametros.get("calificacion"), CLAVES_DE_CALIFICACION);
  const esMapa = !parametros.has("estado") || parametros.get("estado") === "mapa";
  const actual = PESTANAS_DE_ESTADO.find((p) => p.clave === parametros.get("estado")) ?? PESTANAS_DE_ESTADO[0];
  const orden = opcionDeLaUrl(parametros.get("orden"), ORDENES_DE_MIS_APORTES.map((opcion) => opcion.value)) || "recientes";
  const vistaCuadricula = useVistaDeAportes();
  const recarga = useRecargaEnVivo();

  useEffect(() => {
    let activo = true;
    async function cargar() {
      try {
        const response = await fetch(`${BASE_PATH}/api/aportes?mine=true`, { cache: "no-store" });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error ?? "No se pudieron cargar tus aportes");
        if (activo) setItems(Array.isArray(payload.data) ? payload.data as Contribution[] : []);
      } catch (cause) {
        if (activo) setError(cause instanceof Error ? cause.message : "No se pudieron cargar tus aportes");
      } finally {
        if (activo) setCargando(false);
      }
    }
    void cargar();
    return () => { activo = false; };
  }, [recarga]);

  const tematicas = Array.from(new Set(items.map((item) => item.campaignTematica || SIN_TEMATICA_DE_APORTE))).sort((a, b) => a.localeCompare(b, "es"));
  const campanas = Array.from(new Map(items.map((item) => [item.campaignId, item.campaignName])).entries()).sort((a, b) => a[1].localeCompare(b[1], "es"));
  if (campanaId && !campanas.some(([id]) => id === campanaId)) campanas.push([campanaId, "Campaña no disponible"]);
  if (tematica && !tematicas.includes(tematica)) tematicas.push(tematica);
  const consulta = normalizarParaBuscar(busqueda);
  const filtrados = items.filter((item) =>
    (!tipo || item.fileType === tipo) &&
    (!campanaId || item.campaignId === campanaId) &&
    (!tematica || (item.campaignTematica || SIN_TEMATICA_DE_APORTE) === tematica) &&
    (!calificacion || coincideLaCalificacion(calificacion, item.status, item.calificacion)) &&
    coincideConLaBusqueda(consulta, item.campaignName, item.description, item.campaignTematica, item.id),
  ).sort((a, b) => compararAportes(a, b, orden));
  const hayFiltrosDeLista = Boolean(consulta || tipo || campanaId || tematica || calificacion);
  const porPestana = Object.fromEntries(
    PESTANAS_DE_ESTADO.map((p) => [p.estado, p.estado === "todos" ? filtrados : filtrados.filter((item) => pestanaDe(item.status) === p.estado)]),
  ) as Record<EstadoDePestana, Contribution[]>;
  const aportesDePestana = porPestana[actual.estado];
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(aportesDePestana.length / porPagina)));
  const aportesPaginados = aportesDePestana.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  function cambiarOrden(valor: string) {
    cambiarFiltros({ orden: valor === "recientes" ? "" : valor });
  }

  function cambiarFiltros(cambios: Parameters<typeof guardarFiltrosEnLaUrl>[0]) {
    guardarFiltrosEnLaUrl({ ...cambios, pagina: "" });
  }

  const totalPaginas = Math.max(1, Math.ceil(aportesDePestana.length / porPagina));
  const volverA = `/mis-aportes${parametros.size ? `?${parametros.toString()}` : ""}`;

  return <div>
    <div className="mb-6 max-md:mb-4">
      <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl">Mis aportes</h1>
      <p className="mt-1 text-13 text-system-600">Consulta el estado de tus aportes y filtra por tipo de dato, campaña, temática o calificación.</p>
    </div>

    <PestanasDeEstado
      apariencia="carpeta"
      etiqueta="Estado de tus aportes"
      idPanel="panel-de-mis-aportes"
      elegida={esMapa ? "mapa" : actual.clave}
      onElegir={(clave) => cambiarFiltros({ estado: clave })}
      pestanas={[
        { clave: "mapa", titulo: ENLACE_A_CALIFICACIONES.titulo },
        ...PESTANAS_DE_ESTADO.map((p) => ({
          clave: p.clave,
          titulo: p.titulo,
          cantidad: cargando || error ? undefined : porPestana[p.estado].length,
        })),
      ]}
    />

    <div role="tabpanel" id="panel-de-mis-aportes" aria-labelledby={idDePestana(esMapa ? "mapa" : actual.clave)}>
      {esMapa ? mapa ? <MapaDeAportes datos={mapa} tematicaInicial={parametros.get("tematica") ?? undefined} sinAnimacionInicial />
        : <p className="rounded-lg bg-error-50 p-4 text-sm text-error-700">No se pudo cargar tu mapa de aportes.</p>
      : error ? <p className="rounded-lg bg-error-50 p-4 text-sm text-error-700">{error}</p> : cargando ? (
        // Esqueleto de filtros y aportes, en la vista elegida (2026-11-13, a pedido del usuario: el 2026-10-31 se había
        // cambiado por el texto "Cargando tus aportes…"). Sin texto, tampoco para el lector de pantalla (decisión del
        // usuario el mismo día, a diferencia de los demás esqueletos): es solo decorativo.
        <div aria-hidden="true">
          <EsqueletoDeFiltros cantidad={5} />
          {vistaCuadricula ? <EsqueletoDeTarjetas cantidad={porPagina} columnas={4} /> : <EsqueletoDeFilas cantidad={porPagina} />}
        </div>
      ) :items.length === 0 ? <p className="rounded-lg border border-dashed border-system-300 p-6 text-sm text-system-600">Todavía no has enviado aportes. Explora una campaña para empezar a participar.</p> : <>
        <FiltrosEnLaUrl
          tituloPanelMovil="Filtros de mis aportes"
          busqueda={{ clave: "busqueda", etiqueta: "Buscar aportes", placeholder: "Buscar por campaña o descripción" }}
          listas={[
            { clave: "tipo", etiqueta: "Tipo de dato", todas: "Tipo de dato: todos", opciones: TIPOS.map(({ value, label }) => ({ valor: value, etiqueta: label })) },
            { clave: "campana", etiqueta: "Campaña participada", todas: "Campaña: todas", opciones: campanas.map(([valor, etiqueta]) => ({ valor, etiqueta })) },
            { clave: "tematica", etiqueta: "Temática", todas: "Temática: todas", opciones: tematicas.map((valor) => ({ valor, etiqueta: valor })) },
            { clave: "calificacion", etiqueta: "Calificación", todas: "Calificación: todas", opciones: CLAVES_DE_CALIFICACION.map((valor) => ({ valor, etiqueta: FILTROS_DE_CALIFICACION[valor].titulo })) },
          ]}
          extra={<>
            <SelectorDeCantidadDeAportes cantidad={porPagina} onCambiar={(cantidad) => cambiarFiltros({ cantidad })} presentacion="barra" />
            <div className="flex w-36 sm:w-40"><SelectorDeOrden valor={orden} onCambiar={cambiarOrden} opciones={ORDENES_DE_MIS_APORTES} compacto /></div>
            <SelectorDeVistaAportes enBarra />
          </>}
          onAplicar={(cambios) => cambiarFiltros({
            ...cambios,
            ...(cambios.calificacion && cambios.calificacion !== calificacion ? { estado: "aceptados" } : {}),
          })}
        />

        <div className="mb-3">
          <p className="min-w-0 text-12 text-system-600">{actual.descripcion}</p>
        </div>
        {aportesDePestana.length > 0 ? <>
          <ListadoDeAportes items={aportesPaginados} volverA={volverA} />
          <p role="status" className="mt-4 text-center text-12 text-system-600">
            Mostrando {(paginaActual - 1) * porPagina + 1}–{Math.min(paginaActual * porPagina, aportesDePestana.length)} de {aportesDePestana.length} aportes · Página {paginaActual} de {totalPaginas}
          </p>
          <PaginacionDeCampanas pagina={paginaActual} total={aportesDePestana.length} porPagina={porPagina} alCambiar={(pagina) => guardarFiltrosEnLaUrl({ pagina: pagina === 1 ? "" : String(pagina) })} nombre="mis aportes" />
        </> : (
          <p className="rounded-lg border border-dashed border-system-300 p-6 text-sm text-system-600">
            {hayFiltrosDeLista ? "Ningún aporte coincide con los filtros." : actual.vacia}
          </p>
        )}
      </>}
    </div>
  </div>;
}
