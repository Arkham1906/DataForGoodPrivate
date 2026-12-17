"use client";

import CantidadPorPagina, { useCantidadPorPagina } from "@/components/ui/CantidadPorPagina";


// Pestaña "Campañas" del supervisor (/supervision/campanas; hasta el 2026-11-13 era /supervision, page.tsx):
// campañas en revisión que puedes tomar y las que ya supervisas. /supervision es ahora el dashboard.
// Componente cliente. Datos: GET /api/campanas, GET /api/campanas?supervised=true y GET /api/auth/sesion.
// Cada estado tiene su propia pestaña y se pagina después de aplicar los filtros de campañas.

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Tag from "@/components/ui/Tag";
import TarjetaDeCampanaDeSupervision, { VISTA_DE_CAMPANAS_DE_SUPERVISION, type DatosDeTarjetaDeSupervision } from "@/components/supervision/TarjetaDeCampanaDeSupervision";
import BarraDeFiltros, { type ValoresDeFiltros } from "@/components/campanas/BarraDeFiltros";
import OrdenDeCampanas from "@/components/campanas/OrdenDeCampanas";
import SelectorDeVistaCampanas from "@/components/campanas/SelectorDeVistaCampanas";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";
import { BASE_PATH } from "@/lib/base-path";
import BotonDejarSupervision from "@/components/supervision/BotonDejarSupervision";
import { FILTROS_VACIOS, avisoSinResultados, etiquetasPorTematica, filtrarCampanas } from "@/lib/campanas/filtro-local";
import { opcionDeLaUrl, paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import PantallaEsqueleto from "@/components/ui/Esqueletos";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import { estaTerminada } from "@/lib/campanas/terminada";
import { DESCRIPCION_DE_PESTANA, FILTROS_DE_LISTA_DE_SUPERVISION, PESTANA_TODAS_DE_SUPERVISION, parametrosDeListaDeSupervision, pestanaDeListaDeSupervision, type PestanaDeListaDeSupervision } from "@/lib/supervision/descripcion-de-pestanas";
import AvisoDeAlcance from "@/components/supervision/AvisoDeAlcance";
import type { AlcanceDeSupervision } from "@/lib/supervision/alcance-tematico";
import { claveDeTematica } from "@/lib/tematicas/analizar";
import { esCampanaPorSupervisar, tematicaDeCampana } from "@/lib/supervision/por-supervisar";
import { ubicacionesDeCampana } from "@/lib/campanas/ubicacion";

type CampaignApiItem = DatosDeTarjetaDeSupervision & {
  creatorId: string;
  supervisorId?: string | null;
  supervisedByRoot?: boolean;
  datosAbiertos?: { estado: string } | null;
  etiquetas?: { nombre: string; pendiente: boolean }[];
  status: string;
  latestSupervisionAction?: "aceptada" | "rechazada" | "reportada" | "reasignada" | null;
  currentContributions?: number;
  endDate?: string | null;
};

function limitarFiltroDeTematica(filtros: ValoresDeFiltros, tematicas: string[]): ValoresDeFiltros {
  if (!filtros.tematica || tematicas.includes(filtros.tematica)) return filtros;
  return { ...filtros, tematica: "", etiqueta: "" };
}

function estaBajoSupervision(campana: CampaignApiItem): boolean {
  return campana.status === "activa" || campana.status === "aceptada" || campana.status === "pausada";
}

const ESTADOS_DE_SUPERVISION = { activa: "Activas", aceptada: "Programadas", pausada: "Pausadas" };
const FILTRO_POR_PESTANA = {
  todas: {
    etiqueta: "Estado actual",
    opciones: { en_revision: "En revisión", ...ESTADOS_DE_SUPERVISION, rechazada: "Rechazadas", finalizada: "Finalizadas" },
  },
  pending: { etiqueta: "Asignación", opciones: { disponible: "Disponibles", propia: "A mi cargo" } },
  supervised: { etiqueta: "Estado", opciones: ESTADOS_DE_SUPERVISION },
  flagged: { etiqueta: "Resultado", opciones: { reportada: "Reportadas", rechazada: "Rechazadas" } },
  finished: { etiqueta: "Datos abiertos", opciones: { pendiente: "Por decidir", publicada: "Publicados", no_publicada: "No publicados" } },
};

function coincideConClasificacion(campana: CampaignApiItem, pestana: PestanaDeListaDeSupervision, seleccion: string) {
  if (!seleccion) return true;
  if (pestana === "pending") return seleccion === (campana.supervisorId ? "propia" : "disponible");
  if (pestana === "flagged" && seleccion === "reportada") return campana.latestSupervisionAction === "reportada";
  if (pestana === "finished") return seleccion === (campana.datosAbiertos?.estado ?? "pendiente");
  return seleccion === campana.status;
}

export default function ListaDeSupervision({ pestanas }: {
  pestanas: ReactNode;
}) {
  const searchParams = useSearchParams();
  const estado = searchParams.get("estado");
  const activeTab = pestanaDeListaDeSupervision(estado);
  const enTodas = activeTab === PESTANA_TODAS_DE_SUPERVISION;
  const [campanasPorVista, setCampanasPorVista] = useState<Record<PestanaDeListaDeSupervision, CampaignApiItem[]>>({
    pending: [], todas: [], supervised: [], flagged: [], finished: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Qué temáticas supervisa (2026-11-28): las campañas en revisión que llegan de la API ya vienen filtradas por esto.
  const [alcance, setAlcance] = useState<AlcanceDeSupervision | null>(null);

  // Vuelve a leer cuando algo cambia en la base (actualización en vivo).
  const recarga = useRecargaEnVivo();
  useEffect(() => {
    async function load() {
      try {
        const [campaignsResponse, supervisedResponse, sessionResponse, alcanceResponse] = await Promise.all([
          fetch(`${BASE_PATH}/api/campanas`, { cache: "no-store" }),
          fetch(`${BASE_PATH}/api/campanas?supervised=true`, { cache: "no-store" }),
          fetch(`${BASE_PATH}/api/auth/sesion`, { cache: "no-store" }),
          fetch(`${BASE_PATH}/api/supervision/alcance`, { cache: "no-store" }),
        ]);
        const alcancePayload = alcanceResponse.ok ? await alcanceResponse.json().catch(() => null) : null;
        const alcanceActual: AlcanceDeSupervision | null = alcancePayload?.data ?? null;
        const tematicasAsignadas = alcanceActual?.tematicas ?? [];
        setAlcance(alcanceActual);

        if (!campaignsResponse.ok) {
          throw new Error("No se pudieron cargar las campañas");
        }

        if (!supervisedResponse.ok) {
          throw new Error("No se pudieron cargar las campañas supervisadas");
        }

        const campaignsPayload = await campaignsResponse.json();
        const supervisedPayload = await supervisedResponse.json();
        const sessionPayload = await sessionResponse.json().catch(() => ({ data: null }));
        const userId = sessionPayload?.data?.id ? String(sessionPayload.data.id) : null;
        const clavesDeLaEspecialidad = new Set(tematicasAsignadas.map(claveDeTematica));

        const rows: CampaignApiItem[] = Array.isArray(campaignsPayload?.data) ? campaignsPayload.data : [];
        const supervisedRows: CampaignApiItem[] = Array.isArray(supervisedPayload?.data) ? supervisedPayload.data : [];
        const pending = rows.filter((campaign) =>
          esCampanaPorSupervisar(campaign, userId, clavesDeLaEspecialidad)
        );
        const supervised = supervisedRows.filter(estaBajoSupervision);
        const finished = supervisedRows.filter((campaign) => estaTerminada(campaign.status));
        const flagged = supervisedRows.filter((campaign) =>
          campaign.latestSupervisionAction === "reportada" || campaign.status === "rechazada"
        );
        const porId = new Map([...pending, ...supervised, ...finished, ...flagged].map((campaign) => [campaign.id, campaign]));
        // La lista general ya viene ordenada de la más reciente a la más antigua.
        const ordenadas = rows.flatMap(({ id }) => {
          const campana = porId.get(id);
          if (!campana) return [];
          porId.delete(id);
          return [campana];
        });
        setCampanasPorVista({ pending, supervised, flagged, finished, todas: [...ordenadas, ...porId.values()] });
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No se pudieron cargar las campañas");
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [recarga]);

  const tematicasAsignadas = alcance?.tematicas ?? [];
  const tematicaDe = useMemo(() => {
    const nombres = new Map(alcance?.tematicas.map((tema) => [claveDeTematica(tema), tema]));
    return (campana: CampaignApiItem) => {
      const tema = tematicaDeCampana(campana);
      return nombres.get(claveDeTematica(tema)) ?? tema;
    };
  }, [alcance]);

  function aplicarFiltros(cambios: Partial<ValoresDeFiltros>) {
    const url = new URL(window.location.href);
    const consultaAnterior = url.searchParams.toString();
    for (const clave of FILTROS_DE_LISTA_DE_SUPERVISION) {
      const valor = cambios[clave];
      if (valor === undefined) continue;
      if (valor) url.searchParams.set(clave, valor);
      else url.searchParams.delete(clave);
    }
    if (url.searchParams.toString() === consultaAnterior) return;
    url.searchParams.delete("pagina");
    window.history.replaceState(null, "", url);
  }

  function guardarPagina(pagina: number) {
    const consulta = parametrosDeListaDeSupervision(estado, pagina, searchParams);
    window.history.replaceState(null, "", `${window.location.pathname}${consulta}`);
  }

  function cambiarFiltro(clave: keyof ValoresDeFiltros, valor: string) {
    aplicarFiltros(clave === "tematica" ? { tematica: valor, etiqueta: "" } : { [clave]: valor });
  }

  const etiquetasDelFiltro = useMemo(
    () => etiquetasPorTematica(campanasPorVista.todas, tematicaDe),
    [campanasPorVista.todas, tematicaDe]
  );

  const categorias = {
    pending: { resumen: "esperando revisión", vacio: "No hay campañas pendientes por revisar." },
    todas: { resumen: "campañas", vacio: "No hay campañas disponibles para tu supervisión." },
    supervised: { resumen: "bajo supervisión", vacio: "Todavía no tienes campañas aceptadas bajo supervisión." },
    flagged: { resumen: "con incidencia", vacio: "No tienes campañas reportadas o rechazadas." },
    finished: { resumen: "finalizadas", vacio: "Todavía no tienes campañas finalizadas." },
  };
  const { resumen, vacio } = categorias[activeTab];
  const campanas = campanasPorVista[activeTab];
  const ubicaciones = useMemo(() => {
    const opciones = new Map(campanas.flatMap(ubicacionesDeCampana).map(({ valor, etiqueta }) => [valor, etiqueta]));
    return [...opciones].map(([valor, etiqueta]) => ({ valor, etiqueta })).sort((a, b) =>
      a.valor === "pais" ? -1 : b.valor === "pais" ? 1 : a.etiqueta.localeCompare(b.etiqueta, "es-MX")
    );
  }, [campanas]);
  const filtroDePestana = FILTRO_POR_PESTANA[activeTab];
  const filtros: ValoresDeFiltros = limitarFiltroDeTematica({
    ...FILTROS_VACIOS,
    ...Object.fromEntries(FILTROS_DE_LISTA_DE_SUPERVISION.map((clave) => [clave, searchParams.get(clave) ?? ""])),
    ubicacion: opcionDeLaUrl(searchParams.get("ubicacion"), ubicaciones.map(({ valor }) => valor)),
    clasificacion: opcionDeLaUrl(searchParams.get("clasificacion"), Object.keys(filtroDePestana.opciones)),
  }, tematicasAsignadas);
  const alcancePorSupervisar = activeTab === "pending" ? alcance : null;
  const seleccion = campanas.filter((c) =>
    coincideConClasificacion(c, activeTab, filtros.clasificacion ?? "") &&
    (!filtros.ubicacion || ubicacionesDeCampana(c).some(({ valor }) => valor === filtros.ubicacion))
  );
  const visibles = filtrarCampanas(seleccion, filtros, tematicaDe);
  const porPagina = useCantidadPorPagina();
  const pagina = Math.min(paginaDeLaUrl(searchParams.get("pagina")), Math.max(1, Math.ceil(visibles.length / porPagina)));
  const inicio = (pagina - 1) * porPagina;
  const campanasPaginadas = visibles.slice(inicio, inicio + porPagina);
  const consulta = parametrosDeListaDeSupervision(estado, pagina, searchParams);

  const renderCampaignList = () => (
    <SelectorDeVistaCampanas
      vistaInicial="lista"
      toolbar={null}
      enBarra
      orden={<>
        <CantidadPorPagina nombre="Campañas" presentacion="barra" />
        <OrdenDeCampanas valor={filtros.orden} onCambiar={(valor) => cambiarFiltro("orden", valor)} compacto />
      </>}
      persistKey={VISTA_DE_CAMPANAS_DE_SUPERVISION}
      uniformListRows
      afterToolbar={(
        <BarraDeFiltros
          key={activeTab}
          etiquetaDeTipo="Tipo de aporte"
          listasAdicionales={[
            { clave: "ubicacion", etiqueta: "Filtrar por ubicación", todas: "Cualquier ubicación", opciones: ubicaciones },
            {
              clave: "clasificacion",
              etiqueta: filtroDePestana.etiqueta,
              todas: `${filtroDePestana.etiqueta}: cualquiera`,
              opciones: Object.entries(filtroDePestana.opciones).map(([valor, etiqueta]) => ({ valor, etiqueta })),
            },
          ]}
          textoSinTematica="Cualquier temática"
          ordenRedondeado
          ordenFuera
          valores={filtros}
          tematicas={tematicasAsignadas}
          etiquetasPorTematica={etiquetasDelFiltro}
          onCambiar={cambiarFiltro}
          onAplicarPanel={aplicarFiltros}
          colapsableEnMovil
        />
      )}
      renderChildren={(vistaCuadricula) => visibles.length === 0 ? (
        <div className="col-span-full rounded-lg border border-system-200 bg-white p-5 text-13 text-system-600">
          {avisoSinResultados(campanas.length, vacio)}
        </div>
      ) : campanasPaginadas.map((campaign) => {
        const href = `/supervision/${campaign.id}`;
        const estadoDeTarjeta = !enTodas ? activeTab
          : campaign.status === "en_revision" ? "pending"
          : estaBajoSupervision(campaign) ? "supervised"
          : estaTerminada(campaign.status) ? "finished" : "flagged";
        const reportada = campaign.latestSupervisionAction === "reportada";
        const rechazada = campaign.status === "rechazada";
        const etiquetaDeEstado = estadoDeTarjeta === "pending"
          ? campaign.supervisorId ? <Tag tone="ok">La supervisas tú</Tag> : <Tag tone="warn">Disponible</Tag>
          : estadoDeTarjeta === "supervised"
            ? <Tag tone={campaign.status === "activa" ? "ok" : "warn"}>{campaign.status === "activa" ? "Activa" : campaign.status === "pausada" ? "Pausada" : "Programada"}</Tag>
            : estadoDeTarjeta === "flagged"
              ? <Tag tone={rechazada ? "danger" : "warn"}>{rechazada ? "Rechazada" : "Reportada"}</Tag>
              : <Tag>Finalizada</Tag>;
        const etiquetas = (
          <>
            {etiquetaDeEstado}
            {(enTodas || activeTab === "flagged") && reportada && (estadoDeTarjeta !== "flagged" || rechazada) && <Tag tone="warn">Reportada</Tag>}
            {estadoDeTarjeta === "finished" && campaign.datosAbiertos?.estado === "pendiente" && <Tag tone="warn">Datos por decidir</Tag>}
          </>
        );
        return (
          <TarjetaDeCampanaDeSupervision
            key={campaign.id}
            campana={campaign}
            href={href + consulta}
            vistaCuadricula={vistaCuadricula}
            etiquetas={vistaCuadricula || activeTab !== "pending" ? etiquetas : undefined}
            mostrarAvance={estadoDeTarjeta === "supervised"}
            rutaPendiente={href}
          />
        );
      })}
    />
  );

  return (
    <div className="mx-auto max-w-4xl lg:mx-0 lg:max-w-none">
      {pestanas}
      <div>
        {loading ? (
          <PantallaEsqueleto tipo="tabla" etiqueta="Cargando campañas por supervisar…" />
        ) : error ? (
          <div className="rounded-lg border border-error-700/30 bg-error-50 p-4 text-sm text-error-700">{error}</div>
        ) : (
          <>
            <p className="mb-3 text-13 text-system-600">
              {enTodas
                ? "Campañas disponibles para revisar, supervisadas, reportadas o rechazadas y finalizadas."
                : activeTab === "flagged" ? "Campañas que se rechazaron en la revisión o que recibieron amonestaciones." : DESCRIPCION_DE_PESTANA[activeTab]}
              {alcancePorSupervisar?.fuente === "especialidad" && (
                <>{" "}<AvisoDeAlcance alcance={alcancePorSupervisar} comoTooltip /></>
              )}
            </p>
            <div className="mb-4">
              <BotonDejarSupervision />
            </div>
            {alcancePorSupervisar?.fuente === "ninguna" && <AvisoDeAlcance alcance={alcancePorSupervisar} className="mb-4" />}
            <p className="sr-only" role="status">{visibles.length} {resumen}</p>
            {renderCampaignList()}
            <PaginacionDeCampanas porPagina={porPagina} pagina={pagina} total={visibles.length} alCambiar={guardarPagina} nombre="campañas de supervisión" />
          </>
        )}
      </div>
    </div>
  );
}
