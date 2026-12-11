"use client";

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
import PaginacionDeCampanas, { CAMPANAS_POR_PAGINA } from "@/components/campanas/PaginacionDeCampanas";
import { BASE_PATH } from "@/lib/base-path";
import { FILTROS_VACIOS, avisoSinResultados, etiquetasPorTematica, filtrarCampanas } from "@/lib/campanas/filtro-local";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import PantallaEsqueleto from "@/components/ui/Esqueletos";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import { estaTerminada } from "@/lib/campanas/terminada";
import { DESCRIPCION_DE_PESTANA, PESTANA_TODAS_DE_SUPERVISION, parametrosDeListaDeSupervision, pestanaDeListaDeSupervision, type PestanaDeListaDeSupervision } from "@/lib/supervision/descripcion-de-pestanas";
import AvisoDeAlcance from "@/components/supervision/AvisoDeAlcance";
import type { AlcanceDeSupervision } from "@/lib/supervision/alcance-tematico";
import { claveDeTematica } from "@/lib/tematicas/analizar";
import { esCampanaPorSupervisar, tematicaDeCampana } from "@/lib/supervision/por-supervisar";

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

function permiteVigencia(pestana: PestanaDeListaDeSupervision) {
  return pestana === "pending" || pestana === "supervised";
}

function estaBajoSupervision(campana: CampaignApiItem): boolean {
  return campana.status === "activa" || campana.status === "aceptada" || campana.status === "pausada";
}

function coincideConVigencia(fin: string | null | undefined, vigencia: string | undefined, hoy: number) {
  if (!vigencia) return true;
  if (!fin) return false;
  const dias = (Date.parse(fin) - hoy) / 86_400_000;
  if (vigencia === "7d") return dias >= 0 && dias < 7;
  if (vigencia === "30d") return dias >= 0 && dias < 30;
  return dias > 30;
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
  const [filtros, setFiltros] = useState<ValoresDeFiltros>(FILTROS_VACIOS);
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
        setFiltros((actuales) => limitarFiltroDeTematica(actuales, tematicasAsignadas));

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
    setFiltros((actuales) => limitarFiltroDeTematica({ ...actuales, ...cambios }, tematicasAsignadas));
    const url = new URL(window.location.href);
    if (url.searchParams.has("pagina")) {
      url.searchParams.delete("pagina");
      window.history.replaceState(null, "", url);
    }
  }

  function guardarPagina(pagina: number) {
    const consulta = parametrosDeListaDeSupervision(estado, pagina);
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
  const alcancePorSupervisar = activeTab === "pending" ? alcance : null;
  const vigencia = permiteVigencia(activeTab) ? filtros.vigencia : "";
  const hoy = vigencia ? Date.parse(hoyEnTepic()) : 0;
  const seleccion = campanas.filter((c) => coincideConVigencia(c.endDate, vigencia, hoy));
  const visibles = filtrarCampanas(seleccion, filtros, tematicaDe);
  const pagina = Math.min(paginaDeLaUrl(searchParams.get("pagina")), Math.max(1, Math.ceil(visibles.length / CAMPANAS_POR_PAGINA)));
  const inicio = (pagina - 1) * CAMPANAS_POR_PAGINA;
  const campanasPaginadas = visibles.slice(inicio, inicio + CAMPANAS_POR_PAGINA);
  const consulta = parametrosDeListaDeSupervision(estado, pagina);

  const renderCampaignList = () => (
    <SelectorDeVistaCampanas
      toolbar={<span className="text-[12px] text-system-500">Vista</span>}
      orden={<OrdenDeCampanas valor={filtros.orden} onCambiar={(valor) => cambiarFiltro("orden", valor)} />}
      persistKey={VISTA_DE_CAMPANAS_DE_SUPERVISION}
      uniformListRows
      afterToolbar={(
        <BarraDeFiltros
          conTipo={false}
          conVigencia={permiteVigencia(activeTab)}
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
        <div className="col-span-full rounded-lg border border-system-200 bg-white p-5 text-[13px] text-system-600">
          {avisoSinResultados(campanas.length, vacio)}
        </div>
      ) : campanasPaginadas.map((campaign) => {
        const href = `/supervision/${campaign.id}`;
        const estadoDeTarjeta = !enTodas ? activeTab
          : campaign.status === "en_revision" ? "pending"
          : estaBajoSupervision(campaign) ? "supervised"
          : estaTerminada(campaign.status) ? "finished" : "flagged";
        const reportada = campaign.latestSupervisionAction === "reportada";
        const mostrarSoloReporte = reportada && (!enTodas || campaign.status !== "rechazada");
        const etiquetaDeEstado = estadoDeTarjeta === "pending"
          ? campaign.supervisorId ? <Tag tone="ok">La supervisas tú</Tag> : <Tag tone="warn">Disponible</Tag>
          : estadoDeTarjeta === "supervised"
            ? <Tag tone={campaign.status === "activa" ? "ok" : "warn"}>{campaign.status === "activa" ? "Activa" : campaign.status === "pausada" ? "Pausada" : "Aceptada"}</Tag>
            : estadoDeTarjeta === "flagged"
              ? <Tag tone={mostrarSoloReporte ? "warn" : "danger"}>{mostrarSoloReporte ? "Reportada" : "Rechazada"}</Tag>
              : <Tag>Finalizada</Tag>;
        const etiquetas = (
          <>
            {etiquetaDeEstado}
            {enTodas && reportada && (estadoDeTarjeta !== "flagged" || !mostrarSoloReporte) && <Tag tone="warn">Reportada</Tag>}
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
      <h1 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-600">Supervisión</h1>
      <div>
        {loading ? (
          <PantallaEsqueleto tipo="tabla" etiqueta="Cargando campañas por supervisar…" />
        ) : error ? (
          <div className="rounded-lg border border-error-700/30 bg-error-50 p-4 text-sm text-error-700">{error}</div>
        ) : (
          <>
            <p className="mb-3 text-[13px] text-system-600">
              {enTodas
                ? "Campañas disponibles para revisar, supervisadas, reportadas o rechazadas y finalizadas."
                : activeTab === "flagged" ? "Campañas que se rechazaron en la revisión o que recibieron amonestaciones." : DESCRIPCION_DE_PESTANA[activeTab]}
              {alcancePorSupervisar?.fuente === "especialidad" && (
                <>{" "}<AvisoDeAlcance alcance={alcancePorSupervisar} comoTooltip /></>
              )}
            </p>
            {alcancePorSupervisar?.fuente === "ninguna" && <AvisoDeAlcance alcance={alcancePorSupervisar} className="mb-4" />}
            <p className="sr-only" role="status">{visibles.length} {resumen}</p>
            {renderCampaignList()}
            <PaginacionDeCampanas pagina={pagina} total={visibles.length} alCambiar={guardarPagina} nombre="campañas de supervisión" />
          </>
        )}
      </div>
    </div>
  );
}
