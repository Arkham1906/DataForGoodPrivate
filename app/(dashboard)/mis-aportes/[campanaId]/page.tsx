"use client";

import ListaPaginada from "@/components/ui/ListaPaginada";

// Pantalla /mis-aportes/[campanaId]: tus aportes en una campaña.
// Componente cliente. Datos: GET /api/campanas?id= y GET /api/aportes?campaignId=&mine=true.
// Acción: borrar un aporte antes de que termine la campaña, previa confirmación.

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ContributionCard from "@/components/cards/ContributionCard";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import ProgressBar from "@/components/ui/ProgressBar";
import type { Campaign, Contribution } from "@/types";
import { BASE_PATH } from "@/lib/base-path";
import PantallaEsqueleto from "@/components/ui/Esqueletos";
import { AvisoNoEncontrado } from "@/components/ui/AvisoNoEncontrado";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { ETIQUETA_DE_CAMPANA } from "@/lib/campanas/sistema-opciones";
import { estaTerminada } from "@/lib/campanas/terminada";

export default function CampaignContributionsPage() {
  const params = useParams<{ campanaId: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [items, setItems] = useState<Contribution[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState("todos");
  const [error, setError] = useState<string | null>(null);
  // 404: no existe o no la puede ver (lib/campanas/visibilidad.ts).
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [porEliminar, setPorEliminar] = useState<Contribution | null>(null);

  // Vuelve a leer cuando algo cambia en la base (actualización en vivo).
  const recarga = useRecargaEnVivo();
  useEffect(() => {
    async function load() {
      try {
        const [campaignRes, aportesRes] = await Promise.all([
          fetch(`${BASE_PATH}/api/campanas?id=${encodeURIComponent(params.campanaId)}`, { cache: "no-store" }),
          fetch(`${BASE_PATH}/api/aportes?campaignId=${encodeURIComponent(params.campanaId)}&mine=true`, { cache: "no-store" }),
        ]);

        const campaignPayload = await campaignRes.json().catch(() => ({}));
        if (campaignRes.status === 404) {
          setNoEncontrada(true);
          return;
        }
        if (!campaignRes.ok) throw new Error(campaignPayload.error ?? "No se pudo cargar la campaña");
        setCampaign(campaignPayload.data as Campaign);

        const aportesPayload = await aportesRes.json().catch(() => ({}));
        if (!aportesRes.ok) throw new Error(aportesPayload.error ?? "No se pudieron cargar tus aportes");
        setItems(
          (Array.isArray(aportesPayload.data) ? (aportesPayload.data as Contribution[]) : []).map((item) => ({
            ...item,
            campaignId: campaignPayload.data.id,
            campaignName: campaignPayload.data.name,
          }))
        );
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No se pudo cargar la información");
      }
    }
    void load();
  }, [params.campanaId, recarga]);

  if (noEncontrada) return <AvisoNoEncontrado volverA="/mis-aportes" textoVolver="Volver a Mis aportes" />;
  if (error && !campaign) return <p className="text-sm text-error-700">{error}</p>;
  if (!campaign) return <PantallaEsqueleto tipo="tabla" etiqueta="Cargando tus aportes…" />;

  const visible = items.filter((item) => !removedIds.includes(item.id));
  const accepted = visible.filter((item) => item.status === "aceptado");
  // EXP real que dejaron (aportes.exp_otorgada; RF-GAM-15). Sustituye a aceptados × xpPerContribution (2026-11-13).
  const expDeAceptados = accepted.reduce((suma, item) => suma + (item.expOtorgada ?? 0), 0);
  const pending = visible.filter((item) => item.status === "pendiente" || item.status === "espera_final");
  const rejected = visible.filter((item) => item.status === "rechazado");
  const filteredItems =
    statusFilter === "todos"
      ? visible
      : visible.filter((item) =>
          statusFilter === "aceptados"
            ? item.status === "aceptado"
            : statusFilter === "revision"
              ? item.status === "pendiente" || item.status === "espera_final"
              : item.status === "rechazado"
        );
  const canAdd = campaign.status === "activa" && visible.length < campaign.quotaPerUser;
  const campanaTerminada = estaTerminada(campaign.status);
  const progress = campaign.quotaPerUser > 0 ? Math.round((visible.length / campaign.quotaPerUser) * 100) : 0;

  async function deleteContribution(contributionId: string) {
    setDeletingId(contributionId);
    setError(null);

    try {
      const response = await fetch(`${BASE_PATH}/api/aportes/${contributionId}`, { method: "DELETE" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "No se pudo eliminar el aporte");
      setRemovedIds((current) => [...current, contributionId]);
      setItems((current) => current.filter((item) => item.id !== contributionId));
      setPorEliminar(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo eliminar el aporte");
      setPorEliminar(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/mis-aportes"
        className="mb-4 inline-block text-13 text-system-600 hover:text-system-900"
      >
        ← Volver a mis aportes
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-system-900">{campaign.name}</h1>
          <p className="mt-1 text-13 text-system-600">
            Los aportes que enviaste a esta campaña. Puedes eliminarlos antes de que termine.
          </p>
          <p className="mt-1 text-13 text-system-500">{campaign.tag} · campaña {ETIQUETA_DE_CAMPANA[campaign.status].texto.toLowerCase()}</p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href={`/campanas/${campaign.id}`} size="sm">Ver campaña</ButtonLink>
          {canAdd && <ButtonLink href={`/campanas/${campaign.id}/aportar`} variant="primary" size="sm">Añadir aporte</ButtonLink>}
        </div>
      </div>

      <div className="mb-6 rounded-lg border border-system-200 bg-white p-4">
        <div className="mb-2 flex items-center justify-between gap-4 text-13 font-semibold text-system-900">
          <span>Tu cuota en esta campaña</span><span className="font-mono">{visible.length} de {campaign.quotaPerUser} aportes</span>
        </div>
        <ProgressBar pct={progress} />
        <div className="mt-3 grid grid-cols-3 gap-3">
          <div><p className="font-mono text-14 font-bold text-success-700">{accepted.length}</p><p className="text-11 text-system-500">{TEXTOS.cuotaDeCampana.aceptados(expDeAceptados)}</p></div>
          <div><p className="font-mono text-14 font-bold text-warning-800">{pending.length}</p><p className="text-11 text-system-500">en revisión</p></div>
          <div><p className="font-mono text-14 font-bold text-system-900">{Math.max(campaign.quotaPerUser - visible.length, 0)}</p><p className="text-11 text-system-500">disponibles</p></div>
        </div>
      </div>

      <div
        role="group"
        aria-label="Filtrar aportes por estado"
        tabIndex={0}
        className="dashboard-nav mb-4 flex w-full min-w-0 max-w-full touch-pan-x flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-2 [-webkit-overflow-scrolling:touch] max-md:gap-1.5 md:flex-wrap md:overflow-visible md:pb-0"
      >
        {[{ id: "todos", label: "Todos", count: visible.length }, { id: "aceptados", label: "Aceptados", count: accepted.length }, { id: "revision", label: "En revisión", count: pending.length }, { id: "rechazados", label: "Rechazados", count: rejected.length }].map((filter) => (
          <button key={filter.id} type="button" aria-pressed={statusFilter === filter.id} onClick={() => setStatusFilter(filter.id)} className={`shrink-0 whitespace-nowrap rounded-pill border px-3.5 py-1.5 text-13 font-semibold transition-colors max-md:px-2.5 max-md:py-1 max-md:text-12 ${statusFilter === filter.id ? "border-brand-600 bg-brand-600 text-white" : "border-system-300 bg-white text-system-600 hover:border-brand-600"}`}>
            {filter.label} <span className="ml-1 font-mono">{filter.count}</span>
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mb-4 rounded border border-error-700 bg-error-50 p-3 text-sm text-error-700">{error}</p>}
      {filteredItems.length === 0 ? (
        <p className="text-sm text-system-600">Aún no has enviado aportes a esta campaña.</p>
      ) : (
        <ListaPaginada className="flex flex-col gap-3">
          {filteredItems.map((item) => (
            <div key={item.id}>
              <ContributionCard contribution={item} />
              {!campanaTerminada && (
                <div className="-mt-2 rounded-b-lg border border-t-0 border-warning-500 bg-warning-50 px-4 pb-3 pt-4">
                  <Button type="button" variant="danger" size="sm" disabled={deletingId === item.id} onClick={() => setPorEliminar(item)}>
                    Eliminar aporte
                  </Button>
                </div>
              )}
            </div>
          ))}
        </ListaPaginada>
      )}
      <VentanaDeConfirmacion
        abierto={porEliminar !== null}
        titulo="¿Eliminar este aporte?"
        textoConfirmar="Sí, eliminar aporte"
        textoOcupado="Eliminando aporte…"
        peligro
        ocupado={porEliminar !== null && deletingId === porEliminar.id}
        onCancelar={() => setPorEliminar(null)}
        onConfirmar={() => {
          if (porEliminar) void deleteContribution(porEliminar.id);
        }}
      >
        <p>Esta acción no se puede deshacer. Se eliminarán el aporte y su archivo, y recuperarás el espacio de tu cuota.</p>
        {porEliminar && <p className="mt-3 line-clamp-3 font-semibold text-system-900">{porEliminar.description}</p>}
      </VentanaDeConfirmacion>
    </div>
  );
}
