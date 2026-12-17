"use client";

import CantidadPorPagina, { useCantidadPorPagina } from "@/components/ui/CantidadPorPagina";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";

// Pantalla /mis-campanas/[id]/aportes: bandeja de aportes del creador.
// Componente cliente. Datos: GET /api/campanas/[id] y GET /api/aportes?campaignId= (solo el creador).
// Incluye la sección de participantes baneados (baneados.tsx).

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ListadoDeAportes, SelectorDeVistaAportes } from "@/components/aportes/ListadoDeAportes";
import FiltrosDeAportes, { FILTROS_DE_APORTES_INICIALES, OrdenDeAportes, filtrarAportes } from "@/components/revisiones/FiltrosDeAportes";
import PestanasDeEstado, { idDePestana } from "@/components/ui/PestanasDeEstado";
import { MarcaDelUsuario } from "@/components/pendientes/PendientesDelUsuario";
import type { Campaign, Contribution } from "@/types";
import { BASE_PATH } from "@/lib/base-path";
import BaneadosDeCampana from "./baneados";
import PantallaEsqueleto from "@/components/ui/Esqueletos";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";

type Filtro = "todos" | "pendientes" | "aceptados" | "rechazados";
const CLAVE_VISTA = "dfg:mis-campanas:aportes:vista";

const EN_FILTRO: Record<Filtro, (status: string) => boolean> = {
  todos: () => true,
  pendientes: (status) => status === "pendiente" || status === "espera_final",
  aceptados: (status) => status === "aceptado",
  rechazados: (status) => status === "rechazado",
};

export default function BandejaAportesPage() {
  const params = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [inbox, setInbox] = useState<Contribution[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [pagina, setPagina] = useState(1);
  const porPagina = useCantidadPorPagina();
  const [filtrosDeAportes, setFiltrosDeAportes] = useState(FILTROS_DE_APORTES_INICIALES);

  // Vuelve a leer cuando algo cambia en la base (actualización en vivo).
  const recarga = useRecargaEnVivo();
  useEffect(() => {
    async function load() {
      try {
        const [campaignRes, aportesRes] = await Promise.all([
          fetch(`${BASE_PATH}/api/campanas/${params.id}`, { cache: "no-store" }),
          fetch(`${BASE_PATH}/api/aportes?campaignId=${encodeURIComponent(params.id)}`, { cache: "no-store" }),
        ]);

        const campaignPayload = await campaignRes.json().catch(() => ({}));
        if (!campaignRes.ok) throw new Error(campaignPayload.error ?? "No se pudo cargar la campaña");
        setCampaign(campaignPayload.data as Campaign);

        const aportesPayload = await aportesRes.json().catch(() => ({}));
        if (!aportesRes.ok) throw new Error(aportesPayload.error ?? "No se pudieron cargar los aportes");
        setInbox(Array.isArray(aportesPayload.data) ? (aportesPayload.data as Contribution[]) : []);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No se pudo cargar la información");
      }
    }
    void load();
  }, [params.id, recarga]);

  if (error) return <p className="text-sm text-error-700">{error}</p>;
  if (!campaign) return <PantallaEsqueleto tipo="tabla" etiqueta="Cargando aportes…" />;

  const opcionesDeEstado: { id: Filtro; etiqueta: string }[] = [
    { id: "todos", etiqueta: "Todos" },
    { id: "pendientes", etiqueta: campaign.hasReviewerAssigned ? "Pendientes" : "Por revisar" },
    { id: "aceptados", etiqueta: "Aceptados" },
    { id: "rechazados", etiqueta: "Rechazados" },
  ];
  const tipos = [...new Set(inbox.map((item) => item.fileType))].sort((a, b) => a.localeCompare(b, "es"));
  const filtrados = filtrarAportes(inbox, filtrosDeAportes, (item) => item.submittedAt);
  const visibles = filtrados.filter((item) => EN_FILTRO[filtro](item.status));
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(visibles.length / porPagina)));

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl lg:mx-0 lg:max-w-none">
      <Link href={`/mis-campanas/${params.id}`} className="mb-4 inline-block text-13 text-system-600 hover:text-system-900">
        ← Volver a la campaña
      </Link>

      <h1 className="flex items-center gap-2 text-xl font-extrabold text-system-900">Aportes recibidos <MarcaDelUsuario claves={[`mis-aportes-${campaign.id}`]} /></h1>
      <p className="mt-1 text-13 text-system-600">
        Los aportes que llegaron a tu campaña. Busca, filtra y abre uno para aceptarlo o rechazarlo.
      </p>
      <p className="mb-4 mt-1 text-13 text-system-500">{campaign.name}</p>

      <PestanasDeEstado
        etiqueta="Estado de los aportes recibidos"
        idPanel="panel-aportes-recibidos"
        elegida={filtro}
        onElegir={(clave) => { setFiltro(clave as Filtro); setPagina(1); }}
        pestanas={opcionesDeEstado.map((opcion) => ({
          clave: opcion.id,
          titulo: opcion.etiqueta,
          cantidad: filtrados.filter((item) => EN_FILTRO[opcion.id](item.status)).length,
          avisoPendiente: opcion.id === "pendientes",
        }))}
      />
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
        <CantidadPorPagina presentacion="barra" onCambiar={() => setPagina(1)} />
        <OrdenDeAportes
          valor={filtrosDeAportes.orden}
          onCambiar={(orden) => { setFiltrosDeAportes((actual) => ({ ...actual, orden })); setPagina(1); }}
          compacto
        />
        <SelectorDeVistaAportes persistKey={CLAVE_VISTA} enBarra />
      </div>
      <FiltrosDeAportes
        filtros={filtrosDeAportes}
        tipos={tipos}
        alCambiar={(cambio) => { setFiltrosDeAportes((actual) => ({ ...actual, ...cambio })); setPagina(1); }}
      />

      <div role="tabpanel" id="panel-aportes-recibidos" aria-labelledby={idDePestana(filtro)}>
        {visibles.length === 0 ? (
          <p className="rounded-lg border border-dashed border-system-300 p-6 text-sm text-system-600">
            {inbox.length === 0 ? "Aún no llegan aportes a esta campaña." : "No hay aportes que coincidan con los filtros."}
          </p>
        ) : (
          <><ListadoDeAportes items={visibles.slice((paginaActual - 1) * porPagina, paginaActual * porPagina)} vistaDelCreador marcarPorRevisar={campaign.status !== "finalizada"} persistKey={CLAVE_VISTA} /><PaginacionDeCampanas pagina={paginaActual} total={visibles.length} porPagina={porPagina} nombre="aportes recibidos" alCambiar={setPagina} /></>
        )}
      </div>

      {!campaign.hasReviewerAssigned && (
        <div className="mt-4 rounded-lg bg-system-100 p-3.5 text-12 text-system-600">
          Sin revisor, todos los aportes los decides tú: un revisor puede aceptarlos o
          rechazarlos contigo y aligerar la cola de pendientes.
        </div>
      )}

      <BaneadosDeCampana campaignId={campaign.id} />
    </div>
  );
}
