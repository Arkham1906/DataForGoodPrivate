"use client";

// Listado global de los aportes del usuario, sin agruparlos por campaña.
// Los aportes van separados por estado en pestañas: se ve una
// a la vez, con su número; la elegida queda en la URL (?estado=) y, sin ella, abre «Todos los aportes». Las
// pestañas reemplazan el filtro "Estado"; los demás filtros y el orden se aplican dentro de cada una.

import { ListadoDeAportes, SelectorDeVistaAportes, useVistaDeAportes } from "@/components/aportes/ListadoDeAportes";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import PestanasDeEstado, { idDePestana } from "@/components/ui/PestanasDeEstado";
import SelectorDeOrden from "@/components/ui/SelectorDeOrden";
import PaginacionDeCampanas, { ELEMENTOS_POR_PAGINA } from "@/components/campanas/PaginacionDeCampanas";
import { EsqueletoDeFiltros, EsqueletoDeFilas, EsqueletoDeTarjetas } from "@/components/ui/Esqueletos";
import { BASE_PATH } from "@/lib/base-path";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import { coincideConLaBusqueda, normalizarParaBuscar, opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import FiltroDeCalificacionDeAportes from "@/components/aportes/FiltroDeCalificacionDeAportes";
import { CLAVES_DE_CALIFICACION, coincideLaCalificacion, SIN_TEMATICA_DE_APORTE, type FiltroDeCalificacion } from "@/lib/aportes/filtros-de-mis-aportes";
import { compararAportes, ORDENES_DE_MIS_APORTES } from "@/lib/aportes/orden";
import type { Contribution, DataType } from "@/types";

const TIPOS: { value: DataType; label: string }[] = [
  { value: "texto", label: "Texto" }, { value: "foto", label: "Foto" }, { value: "video", label: "Video" },
  { value: "audio", label: "Audio" }, { value: "documento", label: "Archivo" },
];

type EstadoDePestana = "todos" | "rechazado" | "pendiente" | "aceptado";

/** Pestañas, en el orden que pidió el usuario. "En revisión" junta pendiente y espera_final. */
const PESTANAS_DE_ESTADO: {
  estado: EstadoDePestana;
  /** Valor de ?estado= en la URL. */
  clave: string;
  titulo: string;
  descripcion: string;
  vacia: string;
}[] = [
  {
    estado: "todos",
    clave: "todos",
    titulo: "Todos los aportes",
    descripcion: "Abre un aporte para ver su estado y sus detalles.",
    vacia: "Todavía no has enviado aportes.",
  },
  {
    estado: "rechazado",
    clave: "rechazados",
    titulo: "Rechazados",
    descripcion: "No se aceptaron. Abre cada uno para ver el motivo.",
    vacia: "No tienes aportes rechazados.",
  },
  {
    estado: "pendiente",
    clave: "en-revision",
    titulo: "En revisión",
    descripcion: "Esperan la decisión de quien creó la campaña o de su revisor.",
    vacia: "No tienes aportes en revisión.",
  },
  {
    estado: "aceptado",
    clave: "aceptados",
    titulo: "Aceptados",
    descripcion: "Ya cuentan para la meta de su campaña.",
    vacia: "Todavía no tienes aportes aceptados.",
  },
];

function pestanaDe(status: Contribution["status"]): EstadoDePestana {
  return status === "aceptado" ? "aceptado" : status === "rechazado" ? "rechazado" : "pendiente";
}

function guardarFiltrosEnLaUrl(cambios: Partial<Record<"campana" | "tematica" | "calificacion" | "estado", string>>) {
  const url = new URL(window.location.href);
  for (const [clave, valor] of Object.entries(cambios)) {
    if (valor) url.searchParams.set(clave, valor);
    else url.searchParams.delete(clave);
  }
  window.history.replaceState(null, "", url);
}

type CamposDeFiltrosProps = {
  busqueda: string; onBusqueda: (value: string) => void;
  tipo: string; campanaId: string; tematica: string;
  calificacion: FiltroDeCalificacion | "";
  campanas: [string, string][]; tematicas: string[];
  onTipo: (value: string) => void; onCampana: (value: string) => void; onTematica: (value: string) => void;
  onCalificacion: (value: string) => void;
};

function CamposDeFiltros({
  busqueda, onBusqueda,
  tipo, campanaId, tematica, campanas, tematicas,
  calificacion, onTipo, onCampana, onTematica, onCalificacion,
}: CamposDeFiltrosProps) {
  const clase = "min-h-[38px] w-full rounded border border-system-300 bg-white px-3 text-sm text-system-900 outline-none transition-colors focus:border-brand-600";
  return <>
    <label className="min-w-0 flex-[1.4]">
      <span className="sr-only">Buscar aportes</span>
      <input type="search" value={busqueda} onChange={(evento) => onBusqueda(evento.target.value)} placeholder="Buscar por campaña o descripción" className={clase} />
    </label>
    <label className="min-w-0 flex-1"><span className="sr-only">Tipo de dato</span><select aria-label="Tipo de dato" value={tipo} onChange={(event) => onTipo(event.target.value)} className={clase}><option value="">Tipo de dato: todos</option>{TIPOS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
    <label className="min-w-0 flex-1"><span className="sr-only">Campaña participada</span><select aria-label="Campaña participada" value={campanaId} onChange={(event) => onCampana(event.target.value)} className={clase}><option value="">Campaña: todas</option>{campanas.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}</select></label>
    <label className="min-w-0 flex-1"><span className="sr-only">Temática</span><select aria-label="Temática" value={tematica} onChange={(event) => onTematica(event.target.value)} className={clase}><option value="">Temática: todas</option>{tematicas.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>
    <FiltroDeCalificacionDeAportes valor={calificacion} alCambiar={onCalificacion} className={clase} claseDeEtiqueta="min-w-0 flex-1" />
  </>;
}

export default function ListaDeMisAportes() {
  const [items, setItems] = useState<Contribution[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [tipo, setTipo] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const parametros = useSearchParams();
  const campanaId = parametros.get("campana") ?? "";
  const tematica = parametros.get("tematica") ?? "";
  const calificacion = opcionDeLaUrl(parametros.get("calificacion"), CLAVES_DE_CALIFICACION);
  const actual = PESTANAS_DE_ESTADO.find((p) => p.clave === parametros.get("estado")) ?? PESTANAS_DE_ESTADO[0];
  const [orden, setOrden] = useState("recientes");
  const [pagina, setPagina] = useState(1);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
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
  const hayFiltros = hayFiltrosDeLista || orden !== "recientes";
  const porPestana = Object.fromEntries(
    PESTANAS_DE_ESTADO.map((p) => [p.estado, p.estado === "todos" ? filtrados : filtrados.filter((item) => pestanaDe(item.status) === p.estado)]),
  ) as Record<EstadoDePestana, Contribution[]>;
  const aportesDePestana = porPestana[actual.estado];
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(aportesDePestana.length / ELEMENTOS_POR_PAGINA)));
  const aportesPaginados = aportesDePestana.slice((paginaActual - 1) * ELEMENTOS_POR_PAGINA, paginaActual * ELEMENTOS_POR_PAGINA);

  function cambiarOrden(valor: string) {
    setOrden(valor);
    setPagina(1);
  }

  function limpiarFiltros() {
    setBusqueda(""); setTipo(""); setOrden("recientes"); setPagina(1);
    guardarFiltrosEnLaUrl({ campana: "", tematica: "", calificacion: "" });
  }

  function cambiarFiltros(cambios: Parameters<typeof guardarFiltrosEnLaUrl>[0]) {
    setPagina(1);
    guardarFiltrosEnLaUrl(cambios);
  }

  const propsDeFiltros = {
    busqueda, tipo, campanaId, tematica, calificacion, campanas, tematicas,
    onBusqueda: (valor: string) => { setBusqueda(valor); setPagina(1); },
    onTipo: (valor: string) => { setTipo(valor); setPagina(1); },
    onCampana: (valor: string) => cambiarFiltros({ campana: valor }),
    onTematica: (valor: string) => cambiarFiltros({ tematica: valor }),
    onCalificacion: (valor: string) => cambiarFiltros(valor ? { calificacion: valor, estado: "aceptados" } : { calificacion: "" }),
  };


  return <div>
    <div className="mb-6 max-md:mb-4">
      <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl">Mis aportes</h1>
      <p className="mt-1 text-[13px] text-system-600">Todos tus aportes, en pestañas por estado (rechazados, en revisión y aceptados), con filtros por tipo de dato, campaña, temática y calificación.</p>
    </div>

    <h2 className="mb-4 mt-8 text-lg font-extrabold text-system-900 max-md:mt-6">Aportes</h2>

    <div className="flex flex-wrap items-start justify-end gap-x-4">
      {!error && !cargando && items.length > 0 && (
        <div className="min-w-0 flex-1 max-sm:basis-full">
          <PestanasDeEstado
            etiqueta="Estado de tus aportes"
            idPanel="panel-de-mis-aportes"
            elegida={actual.clave}
            onElegir={(clave) => cambiarFiltros({ estado: clave })}
            pestanas={PESTANAS_DE_ESTADO.map((p) => ({ clave: p.clave, titulo: p.titulo, cantidad: porPestana[p.estado].length }))}
          />
        </div>
      )}
      <ButtonLink href="/mis-aportes/calificaciones" size="sm" className="mb-4">
        Calificaciones
      </ButtonLink>
    </div>

    {error ? <p className="rounded-lg bg-error-50 p-4 text-sm text-error-700">{error}</p> : cargando ? (
      // Esqueleto de filtros y aportes, en la vista elegida (2026-11-13, a pedido del usuario: el 2026-10-31 se había
      // cambiado por el texto "Cargando tus aportes…"). Sin texto, tampoco para el lector de pantalla (decisión del
      // usuario el mismo día, a diferencia de los demás esqueletos): es solo decorativo.
      <div aria-hidden="true">
        <EsqueletoDeFiltros cantidad={5} />
        {vistaCuadricula ? <EsqueletoDeTarjetas cantidad={8} columnas={4} /> : <EsqueletoDeFilas cantidad={8} />}
      </div>
    ) :items.length === 0 ? <p className="rounded-lg border border-dashed border-system-300 p-6 text-sm text-system-600">Todavía no has enviado aportes. Explora una campaña para empezar a participar.</p> : <>
      <div className="mb-3 hidden lg:block">
        <div className="mb-2 flex items-center justify-end gap-2"><div className="flex w-40"><SelectorDeOrden valor={orden} onCambiar={cambiarOrden} opciones={ORDENES_DE_MIS_APORTES} /></div><SelectorDeVistaAportes /></div>
        <div className="grid grid-cols-3 items-center gap-2.5 xl:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))]"><CamposDeFiltros {...propsDeFiltros} /></div>
        {hayFiltros && <div className="mt-2 flex items-center justify-between gap-3"><p className="text-[12px] text-system-500">{filtrados.length} de {items.length} aportes</p><Button size="sm" onClick={limpiarFiltros}>Limpiar filtros</Button></div>}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 lg:hidden"><Button type="button" size="sm" onClick={() => setFiltrosAbiertos(true)} aria-haspopup="dialog" aria-expanded={filtrosAbiertos}><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" /></svg>Filtros{hayFiltros ? ` (${filtrados.length})` : ""}</Button><div className="flex items-center gap-2"><div className="flex w-36 sm:w-40"><SelectorDeOrden valor={orden} onCambiar={cambiarOrden} opciones={ORDENES_DE_MIS_APORTES} /></div><SelectorDeVistaAportes /></div></div>


      {filtrosAbiertos && <div className="fixed inset-0 z-50 flex items-end bg-system-900/40 p-3 lg:hidden" role="dialog" aria-modal="true" aria-labelledby="titulo-filtros"><div className="max-h-[90vh] w-full overflow-y-auto rounded-xl bg-white p-4 shadow-xl"><div className="mb-4 flex items-center justify-between gap-3"><h2 id="titulo-filtros" className="text-base font-extrabold text-system-900">Filtrar mis aportes</h2><button type="button" onClick={() => setFiltrosAbiertos(false)} className="rounded-full p-2 text-xl leading-none text-system-600 hover:bg-system-100" aria-label="Cerrar filtros">×</button></div><div className="flex flex-col gap-2.5"><CamposDeFiltros {...propsDeFiltros} /></div><div className="mt-5 flex items-center justify-between gap-3 border-t border-system-200 pt-4"><p className="text-[12px] text-system-500">{hayFiltros ? `${filtrados.length} de ${items.length} aportes` : "Sin filtros"}</p><div className="flex gap-2"><Button size="sm" onClick={limpiarFiltros}>Limpiar</Button><Button variant="primary" size="sm" onClick={() => setFiltrosAbiertos(false)}>Aplicar</Button></div></div></div></div>}

      <div role="tabpanel" id="panel-de-mis-aportes" aria-labelledby={idDePestana(actual.clave)}>
        <div className="mb-3">
          <p className="min-w-0 text-[12.5px] text-system-600">{actual.descripcion}</p>
        </div>
        {aportesDePestana.length > 0 ? <><ListadoDeAportes items={aportesPaginados} /><PaginacionDeCampanas pagina={paginaActual} total={aportesDePestana.length} alCambiar={setPagina} nombre="mis aportes" /></> : (
          <p className="rounded-lg border border-dashed border-system-300 p-6 text-sm text-system-600">
            {hayFiltrosDeLista ? "Ningún aporte coincide con los filtros." : actual.vacia}
          </p>
        )}
      </div>
    </>}
  </div>;
}
