"use client";

// Pantalla /supervision/[campaignId]: revisar una campaña en_revision y dictaminar.
// Componente cliente. Datos: GET /api/campanas?id= y, en revisión, GET /api/campanas/[id]/similares.
// Acciones: tomar con PATCH /api/campanas/[id] { action: "tomar" }; dictaminar con
// PATCH { action: "aceptada" | "rechazada", motivoDeLista, motivo, sancion }. Al rechazar se puede sancionar
// al creador (components/supervision/FormularioDeRechazo); "Reportar" se quitó el 2026-10-16.
// Reglas en lib/supervision/decision.ts.
// Activa o pausada: PATCH { action: "pausar" | "reanudar" | "finalizar", motivo } con
// components/supervision/EstadoDeCampanaSupervisada (lib/supervision/estado-por-supervision.ts).

import { textoDeUbicacion } from "@/lib/campanas/ubicacion";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Tag from "@/components/ui/Tag";
import ReportarAPlataforma from "@/components/ui/ReportarAPlataforma";
import { MOTIVOS_DE_REPORTE_DE_CAMPANA, type EstadoDeReporte } from "@/lib/reportes/motivos";
import CampanasSimilares from "@/components/supervision/CampanasSimilares";
import DecisionDeDatosAbiertos, { type DecisionPedida } from "@/components/supervision/DecisionDeDatosAbiertos";
import type { DatosAbiertosDeCampana } from "@/lib/campanas/datos-abiertos";
import FormularioDeRechazo, { type RechazoPedido } from "@/components/supervision/FormularioDeRechazo";
import FormularioDeAceptacion, { type AceptacionPedida } from "@/components/supervision/FormularioDeAceptacion";
import RegistroDeSupervision, { HistorialDelDictamen, MovimientosDelHistorial, type DictamenDeAceptacion } from "@/components/supervision/RegistroDeSupervision";
import { BackLink } from "../_ui";
import BotonDejarSupervision from "@/components/supervision/BotonDejarSupervision";
import { BASE_PATH } from "@/lib/base-path";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { parametrosDeListaDeSupervision } from "@/lib/supervision/descripcion-de-pestanas";
import PantallaEsqueleto from "@/components/ui/Esqueletos";
import EstadoDeCampanaSupervisada, { type CambioDeEstado } from "@/components/supervision/EstadoDeCampanaSupervisada";
import type { PausaDeCampana } from "@/lib/campanas/pausa";
import type { CampanasSimilares as Similares } from "@/lib/supervision/similares";
import { similaresQueSePuedenNombrar } from "@/lib/supervision/parecido";
import type { EtiquetaDeCampana } from "@/lib/etiquetas/reglas";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import { repartoSugerido } from "@/lib/campanas/reparto-sugerido";
import { resumenDeCuotaPorTipo } from "@/lib/campanas/cuota-por-tipo";
import { resumenDeLimites } from "@/lib/campanas/limite-por-tipo";
import { quienOrganiza } from "@/lib/campanas/organizacion";
import { textoDelProposito } from "@/lib/campanas/proposito";
import { PESTANA_ABANDONADAS_DE_SUPERVISION, PESTANA_HISTORIAL_DE_SUPERVISION, rutaDelHistorialDeSupervision, rutasDeModeracion } from "@/lib/moderacion/rutas";
import { MarcaDelUsuario } from "@/components/pendientes/PendientesDelUsuario";
import type { RegistroHistoricoDeSupervision } from "@/lib/supervision/historial";
import { filtrosDelHistorial } from "@/lib/supervision/filtros-de-historial";

type Campaign = {
  id: string;
  creatorId?: string;
  name: string;
  status?: string;
  tag?: string;
  tematica?: string;
  etiquetas?: EtiquetaDeCampana[];
  creatorName?: string;
  supervisorId?: string | null;
  supervisedByRoot?: boolean;
  organizer?: string;
  proposito?: string | null;
  propositoOtro?: string | null;
  goalContributions?: number;
  approvedContributions?: number;
  participants?: number;
  quotaPerUser?: number;
  limitePorTipo?: Partial<Record<string, number>>;
  cuotaPorTipo?: Partial<Record<string, number>>;
  enviadosPorTipo?: Partial<Record<string, number>>;
  todoElPais?: boolean;
  description?: string;
  hasBanner?: boolean;
  bannerVersion?: string;
  bannerScale?: number;
  bannerPositionX?: number;
  bannerPositionY?: number;
  dataTypes?: string[];
  locationCity?: string;
  locationState?: string;
  locationColonia?: string;
  startDate?: string | null;
  endDate?: string | null;
  pausa?: PausaDeCampana | null;
  datosAbiertos?: DatosAbiertosDeCampana | null;
  dictamenDeAceptacion?: DictamenDeAceptacion | null;
  registroHistorico?: RegistroHistoricoDeSupervision;
  soloRegistroHistorico?: boolean;
};

export default function CampaignDetailPage() {
  const params = useParams<{ campaignId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const campaignId = params.campaignId;
  const claveDeReporte = searchParams.get("reportes");
  const similarDe = searchParams.get("similarDe");
  const idDeOrigen = similarDe && /^\d{1,15}$/.test(similarDe) && similarDe !== campaignId ? similarDe : null;
  const estadoDeLista = searchParams.get("estado");
  const desdeAbandonadas = estadoDeLista === PESTANA_ABANDONADAS_DE_SUPERVISION;
  const desdeHistorial = desdeAbandonadas || estadoDeLista === PESTANA_HISTORIAL_DE_SUPERVISION;
  const paginaDeLista = paginaDeLaUrl(searchParams.get("pagina"));
  const consultaDeLista = parametrosDeListaDeSupervision(estadoDeLista, paginaDeLista, searchParams);
  const regreso = idDeOrigen
    ? { href: `/supervision/${idDeOrigen}`, texto: "Volver a la campaña en revisión" }
    : desdeHistorial ? {
        href: rutaDelHistorialDeSupervision(paginaDeLista, true, filtrosDelHistorial(Object.fromEntries(searchParams)), true),
        texto: "Volver a Campañas abandonadas",
      }
      : { href: `/supervision/campanas${consultaDeLista}`, texto: "Volver a Campañas" };
  const reporteDeEstaCampana = claveDeReporte === `campana-${campaignId}`;
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [showAcceptForm, setShowAcceptForm] = useState(false);
  const [errorDeDecision, setErrorDeDecision] = useState<string | null>(null);
  const botonRechazar = useRef<HTMLButtonElement>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [isMySupervision, setIsMySupervision] = useState(false);
  const [reportePropio, setReportePropio] = useState<{ estado: EstadoDeReporte; origen: string } | null>(null);
  const [vueltaReporte, setVueltaReporte] = useState(0);
  // Abierta como similar de otra y fuera de su alcance (una programada o, desde el 2026-12-08, otra en revisión):
  // solo se consulta.
  const [soloConsulta, setSoloConsulta] = useState(false);
  const [similares, setSimilares] = useState<Similares | null>(null);

  // Vuelve a leer cuando algo cambia en la base (actualización en vivo).
  const recarga = useRecargaEnVivo();
  useEffect(() => {
    async function loadCampaign() {
      try {
        const origenSimilar = similarDe ? `&similarDe=${encodeURIComponent(similarDe)}` : "";
        const origenHistorial = desdeHistorial ? "&desdeHistorial=true" : "";
        const response = await fetch(`${BASE_PATH}/api/campanas?id=${campaignId}${origenSimilar}${origenHistorial}`, { cache: "no-store" });
        if (!response.ok) {
          throw new Error("No se pudo cargar la campaña");
        }

        const payload = await response.json();
        setCampaign(payload?.data ?? null);
        setIsCreator(Boolean(payload?.viewer?.isCreator));
        setIsMySupervision(Boolean(payload?.viewer?.isMySupervision));
        setReportePropio(payload?.viewer?.reportePropio ?? null);
        setSoloConsulta(Boolean(payload?.viewer?.soloConsultaSimilar));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No se pudo cargar la campaña");
      } finally {
        setLoading(false);
      }
    }

    if (campaignId) {
      void loadCampaign();
    }
  }, [campaignId, desdeHistorial, recarga, similarDe, vueltaReporte]);

  // Las de la misma temática, para decidir si se acepta (2026-11-04). Si fallan, la revisión sigue.
  const enRevision = campaign?.status === "en_revision";
  useEffect(() => {
    if (!campaignId || !enRevision) return;
    void fetch(`${BASE_PATH}/api/campanas/${campaignId}/similares`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => setSimilares(payload?.data ?? null))
      .catch(() => setSimilares(null));
  }, [campaignId, enRevision, recarga]);

  async function handleDecision(action: "aceptada" | "rechazada", datos?: RechazoPedido | AceptacionPedida) {
    if (!campaignId) return;

    try {
      setActionLoading(action);
      setErrorDeDecision(null);
      const response = await fetch(`${BASE_PATH}/api/campanas/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...(datos ?? {}) }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error ?? "No se pudo registrar la decisión");
      }

      if (action === "aceptada") {
        router.push("/supervision/campanas");
        return;
      }

      router.push("/supervision/campanas");
    } catch (cause) {
      // Junto a los botones, no en lugar de la página (como `error`): así se puede corregir y reintentar.
      setErrorDeDecision(cause instanceof Error ? cause.message : "No se pudo registrar la decisión");
    } finally {
      setActionLoading(null);
    }
  }

  // Publicar o no los datos abiertos de la campaña terminada que supervisa (2026-11-04). Devuelve el error o null.
  async function handleDatosAbiertos(decision: DecisionPedida, motivo: string): Promise<string | null> {
    try {
      const response = await fetch(`${BASE_PATH}/api/campanas/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: decision, motivo }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) return payload?.error ?? "No se pudo guardar la decisión";
      if (payload?.data) setCampaign(payload.data);
      return null;
    } catch {
      return "No se pudo guardar la decisión";
    }
  }

  // Pausar, reanudar o finalizar la campaña que supervisa (2026-10-15). Devuelve el error o null.
  async function handleCambioDeEstado(cambio: CambioDeEstado, motivo: string): Promise<string | null> {
    try {
      const response = await fetch(`${BASE_PATH}/api/campanas/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: cambio, motivo }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) return payload?.error ?? "No se pudo cambiar el estado de la campaña";
      if (payload?.data) setCampaign(payload.data);
      return null;
    } catch {
      return "No se pudo cambiar el estado de la campaña";
    }
  }

  if (loading) {
    return <PantallaEsqueleto tipo="detalle" etiqueta="Cargando campaña…" />;
  }

  if (error || !campaign) {
    return (
      <div className="w-full min-w-0">
        <BackLink href={regreso.href}>{regreso.texto}</BackLink>
        <p className="text-14 text-system-600">{error ?? "No se encontró la campaña."}</p>
      </div>
    );
  }

  if (campaign.soloRegistroHistorico && campaign.registroHistorico) {
    return (
      <div className="w-full min-w-0">
        <BackLink href={regreso.href}>{regreso.texto}</BackLink>
        <RegistroDeSupervision registro={campaign.registroHistorico} />
      </div>
    );
  }

  const statusMap = {
    en_revision: { label: "En revisión", tone: "warn" },
    aceptada: { label: "Aceptada", tone: "warn" },
    activa: { label: "Activa", tone: "ok" },
    rechazada: { label: "Rechazada", tone: "danger" },
    borrador: { label: "Borrador", tone: "default" },
    finalizada: { label: "Finalizada", tone: "default" },
    pausada: { label: "Pausada", tone: "default" },
  } as const;

  const parseDateOnly = (date: string | null | undefined) => {
    if (!date) return null;
    const [year, month, day] = date.split("-").map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
  };

  const isAvailable = campaign.status === "en_revision" && !campaign.supervisorId && !campaign.supervisedByRoot && !soloConsulta && !desdeHistorial;
  const puedeDictaminar = !isCreator && enRevision && (isMySupervision || isAvailable);
  const puedeGestionar = isMySupervision && !isCreator;
  const estado = campaign.status ?? "";
  const puedeCambiarEstado = puedeGestionar && (estado === "activa" || estado === "pausada");
  const accionDeSalida = puedeGestionar ? (
    <BotonDejarSupervision campana={{ id: campaign.id, nombre: campaign.name, enRevision }} disabled={actionLoading !== null} />
  ) : null;
  // Al aceptar o rechazar, el creador ve el nombre de la campaña elegida: las que siguen en revisión no se ofrecen.
  const similaresParaNombrar = similaresQueSePuedenNombrar(similares?.campanas ?? []);
  const currentStatus = statusMap[String(campaign.status ?? "en_revision") as keyof typeof statusMap] ?? { label: "En revisión", tone: "warn" };
  const formatDate = (date: string | null | undefined) => {
    const parsed = parseDateOnly(date);
    return parsed ? parsed.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "sin fecha";
  };
  const dataTypes = Array.isArray(campaign.dataTypes) && campaign.dataTypes.length > 0 ? campaign.dataTypes : ["texto"];
  const location = textoDeUbicacion({ todoElPais: campaign.todoElPais, colonia: campaign.locationColonia, municipio: campaign.locationCity, estado: campaign.locationState }, "Sin ubicación");

  return (
    <div className="w-full min-w-0">
      <BackLink href={regreso.href}>{regreso.texto}</BackLink>

      {similarDe && !isMySupervision && !isAvailable && (
        <div role="alert" className="mb-5 rounded-lg border border-warning-200 bg-warning-50 p-4 text-13 text-system-800">
          Esta campaña se parece a la que estás revisando, pero no la supervisas. Puedes consultarla; no puedes dictaminarla ni cambiar su estado.
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-[1_1_20rem] [overflow-wrap:anywhere]">
          <p className="font-mono text-11 font-semibold uppercase tracking-[0.12em] text-brand-600">Detalle de campaña</p>
          <h1 className="mt-2 text-2xl font-extrabold text-system-900">{campaign.name}<MarcaDelUsuario ruta={`/supervision/${campaign.id}`} className="ml-2 align-middle" /></h1>
          <p className="mt-1 text-13 text-system-600">
            {campaign.status === "en_revision"
              ? "Revisa lo que pide esta campaña y decide si se acepta o se rechaza."
              : "Los datos de la campaña, su estado y lo que puedes hacer con ella como supervisor."}
          </p>
          <p className="mt-1 text-13 text-system-500">
            {(campaign.tag || campaign.tematica || "Sin temática")} · creada por {campaign.creatorName || "Usuario"} · meta {Number(campaign.goalContributions ?? 0)} aportes
          </p>
        </div>

        {isCreator ? (
          // Un supervisor no supervisa sus propias campañas (el PATCH también lo rechaza).
          <Tag>Tu campaña · no puedes supervisarla</Tag>
        ) : !isAvailable && !isMySupervision ? (
          <Tag>{similarDe || desdeHistorial ? "No supervisas esta campaña" : "La supervisa otro supervisor"}</Tag>
        ) : null}
      </div>

      {accionDeSalida && (
        <section aria-label="Acciones de supervisión" className="mb-5 rounded-lg border border-system-200 bg-white p-3 shadow-sm sm:p-4">
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
            {accionDeSalida}
            {puedeCambiarEstado && (
              <EstadoDeCampanaSupervisada status={estado} pausa={campaign.pausa} onCambiar={handleCambioDeEstado} compacto />
            )}
          </div>
        </section>
      )}

      <div className="mb-5 rounded-lg border border-system-200 bg-system-100 p-4 text-13 text-system-600">
        La decisión queda registrada y vinculada al supervisor que la toma.
      </div>
      {(isMySupervision || desdeHistorial) && campaign.dictamenDeAceptacion && <HistorialDelDictamen dictamen={campaign.dictamenDeAceptacion} />}
      {desdeHistorial && <MovimientosDelHistorial registro={campaign.registroHistorico} />}

      {puedeGestionar && reporteDeEstaCampana && campaign.creatorId && (
        <section className="mb-5 rounded-lg border border-warning-200 bg-warning-50 p-4">
          <h2 className="text-13 font-bold text-system-900">Amonestación de esta campaña</h2>
          <p className="mt-1 text-12 text-system-600">
            Puedes elegir un aviso, una suspensión o un baneo para el creador. La sanción resolverá las amonestaciones pendientes de esta campaña.
          </p>
          <Link
            href={rutasDeModeracion("supervision").sancionar(campaign.creatorId, claveDeReporte ?? undefined)}
            className="mt-3 inline-flex rounded-pill border border-error-700/40 bg-white px-3.5 py-2 text-12 font-bold text-error-700 hover:bg-error-50"
          >
            Elegir sanción para el creador
          </Link>
        </section>
      )}

      {campaign.datosAbiertos && (
        <DecisionDeDatosAbiertos
          datos={campaign.datosAbiertos}
          aprobados={Number(campaign.approvedContributions ?? 0)}
          meta={Number(campaign.goalContributions ?? 0)}
          participantes={Number(campaign.participants ?? 0)}
          puedeDecidir={isMySupervision && !isCreator}
          conTicket
          onDecidir={handleDatosAbiertos}
        />
      )}

      <section className="overflow-hidden rounded-lg border border-system-200 bg-white shadow-sm">
        {campaign.hasBanner && (
          <div className="border-b border-system-200 bg-system-50 p-3 sm:p-5">
            <div className="mx-auto w-1/2 max-w-md overflow-hidden rounded-lg bg-system-100">
              <img
                src={`${BASE_PATH}/api/campanas/${campaign.id}/banner?v=${encodeURIComponent(campaign.bannerVersion ?? "")}`}
                alt={`Banner de ${campaign.name}`}
                className="block aspect-[4/3] max-h-48 w-full object-contain"
                style={{ objectPosition: `${campaign.bannerPositionX ?? 50}% ${campaign.bannerPositionY ?? 50}%`, transform: `scale(${campaign.bannerScale ?? 1})` }}
              />
            </div>
          </div>
        )}

        <div className="p-4 sm:p-5 lg:p-6">
          <p className="max-w-prose text-13 leading-6 text-system-600 [overflow-wrap:anywhere]">{campaign.description}</p>

          <div className="mt-5 grid gap-x-4 gap-y-2 border-b border-system-200 pb-3 text-13 [overflow-wrap:anywhere] sm:grid-cols-[11rem_minmax(0,1fr)] xl:w-[calc(50%-1rem)]">
            <span className="text-system-600">Creador de la campaña</span>
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <span className="min-w-0 font-semibold text-system-900">{campaign.creatorName || "Usuario"}</span>
              {campaign.creatorId && !soloConsulta && !(similarDe && !isMySupervision && campaign.status === "aceptada") && (
                <Link
                  href={`/supervision/${campaignId}/creador`}
                  className="rounded-pill border border-brand-600 px-3 py-1.5 text-12 font-bold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                >
                  Ver perfil
                </Link>
              )}
            </div>
          </div>

          <div className="mt-3 grid gap-x-8 gap-y-3 [overflow-wrap:anywhere] xl:grid-cols-2">
          <div className="space-y-3">
            <div className="flex justify-between gap-4 border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Organiza</span>
              {/* La organización que puso; si no puso ninguna, el nombre de quien la creó (2026-10-23). */}
              <span className="min-w-0 break-words text-right">{quienOrganiza(campaign)}</span>
            </div>
            {/* Para qué se usarán los datos (2026-10-27): el supervisor lo revisa antes de aceptarla. */}
            <div className="flex justify-between gap-4 border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Propósito</span>
              <span className="min-w-0 break-words text-right">{textoDelProposito(campaign.proposito, campaign.propositoOtro) ?? "Sin definir"}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Temática</span>
              <span className="text-right">{campaign.tag || campaign.tematica || "Sin temática"}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Subtemática</span>
              <span className="min-w-0 break-words text-right">{campaign.etiquetas?.map((etiqueta) => etiqueta.nombre).join(", ") || "Sin subtemática"}</span>
            </div>
            <div className="flex justify-between border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Estado</span>
              <Tag tone={currentStatus.tone}>{currentStatus.label}</Tag>
            </div>
            <div className="flex justify-between border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Tipo de aporte</span>
              <span>{dataTypes.join(" y ")}</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between gap-4 border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Ubicación</span>
              <span className="text-right">{location}</span>
            </div>
            <div className="flex justify-between border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Periodo</span>
              <span className="text-right font-mono">{formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}</span>
            </div>
            <div className="flex justify-between border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Meta de la campaña</span>
              <span className="font-mono">{Number(campaign.goalContributions ?? 0)} aportes</span>
            </div>
            <div className="flex justify-between border-b border-system-200 pb-3 text-13">
              <span className="text-system-600">Cuota por usuario</span>
              <span className="text-right font-mono">
                {Number(campaign.quotaPerUser ?? 0)}
                {resumenDeCuotaPorTipo(dataTypes, campaign.cuotaPorTipo ?? {})
                  ? ` (${resumenDeCuotaPorTipo(dataTypes, campaign.cuotaPorTipo ?? {})})`
                  : repartoSugerido(campaign.quotaPerUser, dataTypes) ? ` (sugerido: ${repartoSugerido(campaign.quotaPerUser, dataTypes)})` : ""}
              </span>
            </div>
            {resumenDeLimites(dataTypes, campaign.limitePorTipo ?? {}, campaign.enviadosPorTipo ?? {}) && (
              <div className="flex justify-between gap-3 border-b border-system-200 pb-3 text-13">
                <span className="text-system-600">Límite por tipo</span>
                <span className="text-right font-mono">{resumenDeLimites(dataTypes, campaign.limitePorTipo ?? {}, campaign.enviadosPorTipo ?? {})}</span>
              </div>
            )}
          </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
          {isMySupervision && (campaign.status === "activa" || campaign.status === "pausada" || campaign.status === "finalizada") && (
            <Link href={`/supervision/${campaign.id}/usuarios`} className="rounded-pill bg-brand-600 px-5 py-3 text-12 font-bold text-white shadow-sm hover:bg-brand-800">
              Ver participantes
            </Link>
          )}
          {isMySupervision && (
            <Link href={`/supervision/${campaign.id}/panel`} className="rounded-pill border border-system-300 bg-white px-5 py-3 text-12 font-bold text-system-600 hover:border-brand-600 hover:text-brand-600">
              Abrir panel
            </Link>
          )}
          </div>
        </div>
      </section>

      {campaign.status === "en_revision" && similares && <CampanasSimilares similares={similares} rutaBase="/supervision" origenId={campaign.id} />}

      {puedeDictaminar && (
        <div className="mt-6 border-t border-system-200 pt-4">
          <div className="flex flex-wrap items-center gap-3">
            {puedeDictaminar && (
              <div className="ml-auto flex flex-wrap justify-end gap-2">
                <button
                  ref={botonRechazar}
                  type="button"
                  aria-expanded={showRejectForm}
                  aria-controls="formulario-de-rechazo"
                  onClick={() => { setErrorDeDecision(null); setShowRejectForm(true); }}
                  disabled={actionLoading !== null}
                  className="rounded-pill border border-error-700/40 bg-error-50 px-3.5 py-2 text-12 font-bold text-error-700 disabled:opacity-60"
                >
                  Rechazar
                </button>
                <button
                  type="button"
                  onClick={() => { setErrorDeDecision(null); setShowAcceptForm(true); }}
                  disabled={actionLoading !== null}
                  className="rounded-pill border border-success-700/40 bg-success-50 px-3.5 py-2 text-12 font-bold text-success-700 disabled:opacity-60"
                >
                  {actionLoading === "aceptada" ? "Aceptando…" : "Aceptar campaña"}
                </button>
              </div>
            )}
          </div>

          {puedeDictaminar && (
            <>
              {errorDeDecision && (
                <div role="alert" className="mt-4 rounded-lg border border-error-700/30 bg-error-50 p-4 text-sm text-error-700">{errorDeDecision}</div>
              )}

              <FormularioDeAceptacion
                abierto={showAcceptForm}
                nombre={campaign.name}
                ocupado={actionLoading !== null}
                similares={similaresParaNombrar}
                onCancelar={() => setShowAcceptForm(false)}
                onConfirmar={(datos) => void handleDecision("aceptada", datos)}
              />

              <div id="formulario-de-rechazo" className={showRejectForm ? "mt-4" : undefined}>
                {showRejectForm && (
                  <FormularioDeRechazo
                    conTicket
                    enfocarMotivo
                    ocupado={actionLoading !== null}
                    similares={similaresParaNombrar}
                    onCancelar={() => { setShowRejectForm(false); botonRechazar.current?.focus(); }}
                    onConfirmar={(rechazo) => void handleDecision("rechazada", rechazo)}
                  />
                )}
              </div>
            </>
          )}
        </div>
      )}
      {(puedeDictaminar || puedeGestionar) && (
        <div className="mt-4 flex justify-center">
          <ReportarAPlataforma
            key={`${campaign.id}:${reportePropio?.estado}:${reportePropio?.origen}`}
            url={`/api/campanas/${campaign.id}/reportar-supervision`}
            motivos={MOTIVOS_DE_REPORTE_DE_CAMPANA}
            titulo="Reportar campaña"
            explicacion={`Reportas la campaña «${campaign.name}» y la falta de quien la creó. El SuperUsuario revisará el caso. Enviar el reporte no cambia el estado de la campaña ni aplica una sanción. El creador no recibe este reporte ni sabrá quién lo envió.`}
            placeholder="Describe la falta o el contenido que debe revisar el SuperUsuario"
            yaReportado={reportePropio !== null}
            textoYaReportado={reportePropio?.estado === "pendiente"
              ? reportePropio.origen === "supervisor" ? "Reporte enviado. Pendiente de revisión por el SuperUsuario." : "Reporte enviado. Pendiente de revisión por moderación."
              : "Este reporte ya fue resuelto por moderación."}
            enVentana
            onReportado={() => setVueltaReporte((valor) => valor + 1)}
          />
        </div>
      )}
    </div>
  );
}
