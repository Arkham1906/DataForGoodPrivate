"use client";

// Pantalla /campanas/[id]: detalle de una campaña.
// Componente cliente. Datos: GET /api/campanas?id= (incluye viewer: creador, baneado, aportes propios).
// Acción: guardar/quitar de favoritos con POST/DELETE /api/campanas/[id]/guardar.
// Para aportar hay que inscribirse una vez (viewer.inscrito): sin inscripción, "Realizar un aporte" lleva al formulario,
// donde se aceptan los acuerdos (POST /api/campanas/[id]/inscripcion). La aceptación no se repite.
// "Compartir" abre el cuadro de compartir.tsx (enlace público /c/[token] y QR).
// "Reportar campaña" (reportar.tsx) para quien no la creó: va a la bandeja del SuperUsuario.
// Al final, «Aportes destacados» (components/aportes/AportesDestacados, RF-GAM-110 rehecho, 2026-12-06).
// Compartir, Favorita (estrella) y Reportar (bandera) son íconos (ui/BotonDeIcono) en la fila de la temática
// (2026-11-10, a pedido del usuario). Sin sesión los tres van deshabilitados. Al aportar se elige
// iniciar sesión (con destino al formulario de esta campaña) o participar sin cuenta, si está disponible.

import { textoDeUbicacion } from "@/lib/campanas/ubicacion";
import { IconoDeTipoDeArchivo } from "@/components/aportes/IconosDelAporte";
import { SIN_ROL_DE_APORTADOR } from "@/lib/usuarios/rol-asignable";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import AportesDestacados from "@/components/aportes/AportesDestacados";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Button, { buttonClasses } from "@/components/ui/Button";
import ProgressBar from "@/components/ui/ProgressBar";
import RutaDeTematica from "@/components/ui/RutaDeTematica";
import type { Campaign } from "@/types";
import { BASE_PATH } from "@/lib/base-path";
import { TIPO_DE_DATO, extensionesDe, nombresDeFormatos } from "@/lib/aportes/archivo";
import { fechaCorta } from "@/lib/campanas/especial-reglas";
import { porcentajeDeMeta } from "@/lib/campanas/meta";
import { avisoDePausa } from "@/lib/campanas/pausa";
import CompartirCampana from "./compartir";
import { MarcaDelUsuario } from "@/components/pendientes/PendientesDelUsuario";
import ReportarCampana from "./reportar";
import BotonDeIcono, { IconoReportar, IconoCompartir, IconoEstrella } from "@/components/ui/BotonDeIcono";
import PantallaEsqueleto from "@/components/ui/Esqueletos";
import { AvisoNoEncontrado } from "@/components/ui/AvisoNoEncontrado";
import VentanaDeInteres from "@/components/campanas/VentanaDeInteres";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import { repartoSugerido } from "@/lib/campanas/reparto-sugerido";
import { resumenDeCuotaPorTipo } from "@/lib/campanas/cuota-por-tipo";
import { resumenDeLimites } from "@/lib/campanas/limite-por-tipo";
import { textoDelProposito } from "@/lib/campanas/proposito";
import ExpPorAporte from "@/components/gamificacion/ExpPorAporte";
import ResponderInvitacionDeRevisor from "./responder-invitacion";
import { conDestino } from "@/lib/redireccion";

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const desdeInvitacion = useSearchParams().get("invitacionRevisor") === "1";
  const [invitacionDeRevisor, setInvitacionDeRevisor] = useState<string | null>(null);
  const [soloPorInvitacion, setSoloPorInvitacion] = useState(false);
  const [eligiendoComoAportar, setEligiendoComoAportar] = useState(false);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [conSesion, setConSesion] = useState<boolean | null>(null);
  const [aporteSinCuenta, setAporteSinCuenta] = useState(false);
  const [topeAnonimoLleno, setTopeAnonimoLleno] = useState<string | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [baneado, setBaneado] = useState(false);
  // El SuperUsuario le quitó el rol de aportador (2026-11-22): aviso en vez de "Realizar un aporte".
  const [sinRolDeAportador, setSinRolDeAportador] = useState(false);
  const [motivoDeBaneo, setMotivoDeBaneo] = useState<string | null>(null);
  const [yaReportada, setYaReportada] = useState(false);
  const [inscrito, setInscrito] = useState(false);
  const [interesSugerido, setInteresSugerido] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // 404: no existe o no la puede ver (lib/campanas/visibilidad.ts).
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [saved, setSaved] = useState(false);
  const [guardando, setGuardando] = useState(false);
  // "Gracias…" tras reportar con la bandera (2026-11-10).
  const [avisoDeReporte, setAvisoDeReporte] = useState<string | null>(null);

  // Vuelve a leer cuando algo cambia en la base (actualización en vivo).
  const recarga = useRecargaEnVivo();
  useEffect(() => {
    async function loadCampaign() {
      try {
        const response = await fetch(`${BASE_PATH}/api/campanas?id=${encodeURIComponent(params.id)}${desdeInvitacion ? "&invitacionRevisor=1" : ""}`, { cache: "no-store" });
        const payload = await response.json().catch(() => ({}));
        if (response.status === 404) {
          setNoEncontrada(true);
          return;
        }
        if (!response.ok) throw new Error(payload.error ?? "No se pudo cargar la campaña");
        setCampaign(payload.data as Campaign);
        setNoEncontrada(false);
        setInvitacionDeRevisor(typeof payload.viewer?.invitacionDeRevisor === "string" ? payload.viewer.invitacionDeRevisor : null);
        setSoloPorInvitacion(Boolean(payload.viewer?.soloPorInvitacion));
        setConSesion(Boolean(payload.viewer?.conSesion));
        setAporteSinCuenta(Boolean(payload.viewer?.aporteSinCuenta));
        setTopeAnonimoLleno(payload.viewer?.topeAnonimoLleno ?? null);
        setIsCreator(Boolean(payload.viewer?.isCreator));
        setBaneado(Boolean(payload.viewer?.baneado));
        setSinRolDeAportador(Boolean(payload.viewer?.sinRolDeAportador));
        setMotivoDeBaneo(payload.viewer?.motivoDeBaneo ?? null);
        setYaReportada(Boolean(payload.viewer?.yaReportada));
        setInscrito(Boolean(payload.viewer?.inscrito));
        setSaved(Boolean((payload.data as Campaign)?.isSaved));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No se pudo cargar la campaña");
      }
    }
    void loadCampaign();
  }, [params.id, recarga, desdeInvitacion]);

  const campanaCargada = campaign?.id === params.id && conSesion;
  useEffect(() => {
    if (!campanaCargada) return;
    const destino = window.location.hash.slice(1);
    if (destino === "aportar-a-campana" || destino === "compartir-campana") {
      document.getElementById(destino)?.scrollIntoView({ block: "start" });
    }
  }, [campanaCargada, params.id]);

  async function alternarGuardado() {
    if (guardando) return;
    setGuardando(true);
    const metodo = saved ? "DELETE" : "POST";
    try {
      const response = await fetch(`${BASE_PATH}/api/campanas/${encodeURIComponent(params.id)}/guardar`, {
        method: metodo,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "No se pudo actualizar");
      setSaved(Boolean(payload.data?.isSaved));
    } catch {
      // Si falla, el estado se queda como estaba: no hay nada que revertir.
    } finally {
      setGuardando(false);
    }
  }

  if (noEncontrada) return <AvisoNoEncontrado volverA="/campanas" textoVolver="Volver a campañas" />;
  if (error) return <p className="text-sm text-error-700">{error}</p>;
  if (!campaign) return <PantallaEsqueleto tipo="detalle" etiqueta="Cargando campaña…" />;

  const parseDateOnly = (date: string | null | undefined) => {
    if (!date) return null;
    const [year, month, day] = date.split("-").map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
  };

  const pct = porcentajeDeMeta(campaign.approvedContributions, campaign.goalContributions);
  const closeDate = campaign.endDate ? parseDateOnly(campaign.endDate)?.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }) : "Sin fecha";
  const startDate = campaign.startDate ? parseDateOnly(campaign.startDate)?.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }) : "Sin fecha";
  const remainingDays = Number.isFinite(campaign.daysRemaining) ? Math.max(0, Number(campaign.daysRemaining)) : 0;
  const aportesPropios = conSesion ? (campaign.myContributionsCount ?? 0) : 0;
  const cuotaPorTipo = resumenDeCuotaPorTipo(campaign.dataTypes, campaign.cuotaPorTipo ?? {});
  const reparto = cuotaPorTipo ? null : repartoSugerido(campaign.quotaPerUser, campaign.dataTypes);
  const limitesDeRecepcion = resumenDeLimites(campaign.dataTypes, campaign.limitePorTipo ?? {}, campaign.enviadosPorTipo ?? {});

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="min-w-0">
        {/* Sin sesión /campanas pide entrar: se vuelve a /explorar, de donde llegó (2026-11-11). */}
        <Link href={conSesion ? "/campanas" : "/explorar"} className="mb-4 inline-block text-13 text-system-600 hover:text-system-900">
          {conSesion ? "← Volver a campañas" : "← Volver a explorar"}
        </Link>

        {/* Compartir, Favorita y Reportar como íconos en la fila de la temática (2026-11-10, a pedido del usuario;
            antes, botones con texto: Compartir aquí, Favorita bajo "Realizar un aporte" y Reportar al final). */}
        <h1 className="mb-3 text-24 font-extrabold text-system-900">{campaign.name}</h1>
        <div className="mb-5 flex items-center justify-between gap-3">
          <RutaDeTematica tematica={campaign.tematica || campaign.tag} etiquetas={campaign.etiquetas} />
          {!soloPorInvitacion && (!conSesion ? (
            // Sin sesión (ficha abierta desde /explorar) se ven deshabilitados: los tres piden una cuenta
            // (2026-11-11, a pedido del usuario).
            <div className="flex shrink-0 items-center gap-2">
              <BotonDeIcono etiqueta="Inicia sesión para compartir la campaña" disabled>
                <IconoCompartir />
              </BotonDeIcono>
              <BotonDeIcono etiqueta="Inicia sesión para marcarla como favorita" disabled>
                <IconoEstrella />
              </BotonDeIcono>
              <BotonDeIcono etiqueta="Inicia sesión para reportar la campaña" disabled>
                <IconoReportar />
              </BotonDeIcono>
            </div>
          ) : (
          <div className="flex shrink-0 items-center gap-2">
            <div id="compartir-campana" className="relative scroll-mt-24">
              <CompartirCampana
                campanaId={campaign.id}
                nombre={campaign.name}
                tematica={campaign.tematica || campaign.tag}
                lugar={textoDeUbicacion({ todoElPais: campaign.todoElPais, municipio: campaign.locationCity, estado: campaign.locationState })}
                fechaFin={campaign.endDate}
                banner={campaign.hasBanner ? `/api/campanas/${campaign.id}/banner/vista-previa?v=${encodeURIComponent(campaign.bannerVersion ?? "")}` : null}
              />
              <MarcaDelUsuario claves={[`compartir-${campaign.id}`]} className="pointer-events-none absolute -right-1 -top-1" />
            </div>
            <BotonDeIcono
              etiqueta={saved ? "Quitar de favoritas" : "Marcar como favorita"}
              aria-pressed={saved}
              disabled={guardando}
              onClick={alternarGuardado}
              className={saved ? "!text-warning-500" : ""}
            >
              <IconoEstrella rellena={saved} />
            </BotonDeIcono>
            {!isCreator && (
              <ReportarCampana campanaId={campaign.id} yaReportada={yaReportada} onReportada={setAvisoDeReporte} />
            )}
          </div>
          ))}
        </div>
        {avisoDeReporte && (
          <p role="status" className="mb-2 text-right text-12 text-system-600">
            {avisoDeReporte}
          </p>
        )}

        <div className={`grid items-start gap-5 ${campaign.hasBanner ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" : ""}`}>
          {campaign.hasBanner && (
            <div className="overflow-hidden rounded-xl border border-system-200 bg-system-50 p-2">
              <img
                src={`${BASE_PATH}/api/campanas/${campaign.id}/banner?v=${encodeURIComponent(campaign.bannerVersion ?? "")}`}
                alt={`Banner de ${campaign.name}`}
                className="mx-auto max-h-[300px] min-h-[220px] w-full rounded-lg bg-system-100 object-contain"
              />
            </div>
          )}
          <div className="min-w-0">
            <section className="rounded-lg border border-system-200 bg-white p-4">
              <h2 className="text-14 font-bold text-system-900">Descripción</h2>
              <p className="mt-2 whitespace-pre-line text-13 leading-6 text-system-600">{campaign.description}</p>
            </section>

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-13 text-system-600">
              <p><span className="font-semibold text-system-800">Vigencia:</span> {startDate} – {closeDate}</p>
              {campaign.endDate && campaign.status === "activa" && (
                <p>{remainingDays === 0 ? "Cierra hoy" : `${remainingDays} ${remainingDays === 1 ? "día restante" : "días restantes"}`}</p>
              )}
            </div>

            {campaign.especial && campaign.especial.etapa !== "terminada" && (
              <div className="mt-4 rounded-lg border border-warning-200 bg-warning-50 p-4 text-13 text-warning-900">
                <p className="font-bold">
                  ★ Campaña especial: experiencia ×{campaign.especial.multiplicador}
                  {campaign.especial.etapa === "vigente"
                    ? ` hasta el ${fechaCorta(campaign.especial.fin)}`
                    : ` del ${fechaCorta(campaign.especial.inicio)} al ${fechaCorta(campaign.especial.fin)}`}
                </p>
                <p className="mt-1 text-12">
                  Cada aporte aprobado en ese periodo da {campaign.especial.multiplicador === 1 ? "la experiencia normal" : `${campaign.especial.multiplicador} veces la experiencia`}.
                  {" "}Al completar tu cuota ganas {campaign.especial.bono} XP
                  {campaign.especial.insignia ? <> y la insignia <b>“{campaign.especial.insignia}”</b></> : null}.
                </p>
              </div>
            )}

            <section className="mt-5">
              <h2 className="text-base font-bold text-system-900">Tipos de datos aceptados</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {campaign.dataTypes.map((tipo) => (
                  <div key={tipo} className="rounded-lg border border-system-200 bg-white p-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                        <IconoDeTipoDeArchivo tipo={tipo} className="size-5" />
                      </span>
                      <h3 className="text-14 font-bold text-system-900">{TIPO_DE_DATO[tipo]?.titulo ?? tipo}</h3>
                    </div>
                    <p className="mt-2 text-12 leading-5 text-system-600">
                      {tipo === "documento" && (campaign.formatosDeDocumento ?? []).length > 0
                        ? `Solo ${nombresDeFormatos(campaign.formatosDeDocumento)} (${extensionesDe("documento", campaign.formatosDeDocumento).join(", ")}), un archivo por aporte, de hasta 20 MB.`
                        : TIPO_DE_DATO[tipo]?.detalle}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {(campaign.checklistSecciones ?? []).length > 0 && (
              <section className="mt-5">
                <h2 className="text-14 font-bold text-system-900">Información que se solicita</h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {campaign.checklistSecciones?.map((seccion, i) => (
                    <div key={`${seccion.tipo ?? ""}-${seccion.titulo || i}`} className="rounded-lg border border-system-200 bg-white p-4">
                      <h3 className="text-14 font-bold text-system-900">{seccion.titulo || "Marca lo que aplique"}</h3>
                      {seccion.tipo && (
                        <p className="text-11 font-medium text-brand-600">Al mandar {TIPO_DE_DATO[seccion.tipo]?.titulo.toLowerCase() ?? seccion.tipo}</p>
                      )}
                      <p className="mt-1 text-12 text-system-600">{seccion.opciones.join(" · ")}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4 lg:mt-3 lg:gap-2">
          <section className="rounded-lg border border-system-200 bg-white p-5 lg:p-3">
            <h3 className="mb-3 text-14 font-bold text-system-900 lg:mb-2">Detalles de la campaña</h3>
            <dl className="grid grid-cols-1 gap-2.5 text-13 md:grid-cols-2 xl:grid-cols-3 xl:gap-x-8 lg:gap-y-1">
              <div className="flex justify-between gap-4">
                <dt className="text-system-600">Creador</dt>
                <dd className="min-w-0 break-words text-right font-medium text-system-900">
                  {campaign.creatorName || "Sin especificar"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-system-600">Organización</dt>
                <dd className="min-w-0 break-words text-right font-medium text-system-900">
                  {campaign.organizer || "Sin organización"}
                </dd>
              </div>
              {/* Para qué se usarán los datos (2026-10-27). */}
              {textoDelProposito(campaign.proposito, campaign.propositoOtro) && (
                <div className="flex justify-between gap-4">
                  <dt className="text-system-600">Propósito</dt>
                  <dd className="min-w-0 break-words text-right font-medium text-system-900">
                    {textoDelProposito(campaign.proposito, campaign.propositoOtro)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-system-600">Alcance</dt>
                <dd className="min-w-0 break-words text-right font-medium text-system-900">
                  {textoDeUbicacion({ todoElPais: campaign.todoElPais, municipio: campaign.locationCity, estado: campaign.locationState }, "Sin alcance definido")}
                </dd>
              </div>
              {/* 2026-11-13: la EXP real depende del tipo y de la calificación (RF-GAM-01 a 03); el ícono abre el
                  detalle por tipo. Sustituye a xpPerContribution, que no es lo que se concede. */}
              <div className="flex items-center justify-between">
                <dt className="text-system-600">Experiencia</dt>
                <dd>
                  <ExpPorAporte tipos={campaign.dataTypes} />
                </dd>
              </div>
            </dl>
          </section>

          {/* Progreso de la campaña y cuota personal separados; la barra de la persona aparece tras su primer envío. */}
          <section className="rounded-lg border border-system-200 bg-white p-5 lg:p-3">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="mb-1 text-14 font-bold text-system-900">Meta de la campaña</h3>
                <p className="mb-4 text-12 text-system-600 lg:mb-2">
                  Esta campaña no recibe dinero. Aquí se comparte conocimiento.
                </p>
                <div>
                  <ProgressBar pct={pct} />
                  <p className="mt-2 text-12 text-system-600">
                    {campaign.approvedContributions} de {campaign.goalContributions} aportes aprobados
                  </p>
                </div>
                <div className="mt-4 border-t border-system-200 pt-3 text-12 text-system-600">
                  <p><span className="font-semibold text-system-900">Cuota por persona:</span> {campaign.quotaPerUser} {campaign.quotaPerUser === 1 ? "aporte" : "aportes"}</p>
                  {cuotaPorTipo && <p className="mt-1">Por tipo: {cuotaPorTipo}</p>}
                  {reparto && <p className="mt-1">Distribución sugerida: {reparto}</p>}
                  {limitesDeRecepcion && <p className="mt-1">Límites de recepción de la campaña: {limitesDeRecepcion}</p>}
                </div>
                {aportesPropios > 0 && (
                  <div className="mt-4 border-t border-system-200 pt-3">
                    <p className="mb-2 text-12 font-semibold text-system-900">Ya has aportado en esta campaña.</p>
                    <h4 className="mb-2 text-13 font-semibold text-system-900">Tu participación</h4>
                    <ProgressBar pct={porcentajeDeMeta(aportesPropios, campaign.quotaPerUser)} tone="ok" />
                    <p className="mt-2 text-12 text-system-600">
                      {aportesPropios} de {campaign.quotaPerUser} {campaign.quotaPerUser === 1 ? "aporte enviado" : "aportes enviados"} con tu cuenta
                    </p>
                  </div>
                )}
              </div>

              <div id="aportar-a-campana" className="relative w-full shrink-0 scroll-mt-24 sm:w-64">
                {!conSesion ? (
                  campaign.status === "activa" ? (
                    <>
                      <Button variant="primary" className="w-full" onClick={() => setEligiendoComoAportar(true)} aria-haspopup="dialog">
                        Realizar un aporte
                      </Button>
                      <VentanaDeConfirmacion
                        abierto={eligiendoComoAportar}
                        titulo="¿Cómo quieres aportar?"
                        ocultarCancelar
                        textoConfirmar="Cerrar"
                        textoOcupado="Cerrando…"
                        onCancelar={() => setEligiendoComoAportar(false)}
                        onConfirmar={() => setEligiendoComoAportar(false)}
                      >
                        <div className="flex flex-col gap-3">
                          <p className="text-13 text-system-600">Elige cómo quieres participar en esta campaña.</p>
                          <Button onClick={() => router.push(conDestino("/entrar", `/campanas/${campaign.id}/aportar`))} variant="primary" className="w-full">
                            Iniciar sesión y aportar
                          </Button>
                          {campaign.permiteAnonimos && !topeAnonimoLleno && aporteSinCuenta ? (
                            <Button onClick={() => router.push(`/participa/${campaign.id}`)} className="w-full">
                              Aportar sin iniciar sesión
                            </Button>
                          ) : (
                            <p className="rounded-lg bg-system-100 p-3 text-12 text-system-600">
                              {!campaign.permiteAnonimos ? "Esta campaña solo recibe aportes con cuenta." : topeAnonimoLleno || "Los aportes sin cuenta no están disponibles en este momento."}
                            </p>
                          )}
                        </div>
                      </VentanaDeConfirmacion>
                    </>
                  ) : (
                    <p className="rounded-lg bg-system-100 p-3 text-center text-12 text-system-600">
                      Esta campaña no está recibiendo aportes.
                    </p>
                  )
                ) : isCreator ? (
                  <p className="rounded-lg bg-system-100 p-3 text-center text-12 text-system-600">Creaste esta campaña, por lo que no puedes aportar en ella.</p>
                ) : baneado ? (
                  <p className="rounded-lg bg-error-50 p-3 text-center text-12 text-error-700">
                    Quien creó esta campaña te retiró la posibilidad de aportar en ella.
                    {motivoDeBaneo && <span className="mt-1 block font-semibold">Motivo: {motivoDeBaneo}</span>}
                    {/* Apelar (2026-11-22, lib/apelaciones): dentro de los 30 días del baneo. */}
                    <Link href="/mis-apelaciones" className="mt-1.5 block font-semibold underline">
                      Si crees que es un error, puedes apelarlo
                    </Link>
                  </p>
                ) : sinRolDeAportador ? (
                  <p className="rounded-lg bg-warning-50 p-3 text-center text-12 text-warning-800">{SIN_ROL_DE_APORTADOR}</p>
                ) : campaign.status === "activa" ? (
                  <Link href={`/campanas/${campaign.id}/aportar`} className={buttonClasses("primary", "md", "w-full")}>
                    Realizar un aporte
                  </Link>
                ) : campaign.status === "pausada" ? (
                  <p className="rounded-lg bg-system-100 p-3 text-center text-12 text-system-600">{avisoDePausa(campaign.pausa, "Podrás aportar cuando se reanude.")}</p>
                ) : (
                  <p className="rounded-lg bg-system-100 p-3 text-center text-12 text-system-600">Esta campaña no está recibiendo aportes.</p>
                )}
              </div>
            </div>
          </section>

          {/* Aportes destacados (RF-GAM-110 rehecho, 2026-12-06): al final, con o sin sesión. */}
          {!soloPorInvitacion && <AportesDestacados campanaId={campaign.id} />}
        </div>
      </div>
      {desdeInvitacion && campaign.id === params.id && (
        <ResponderInvitacionDeRevisor key={campaign.id} invitacionId={invitacionDeRevisor} soloPorInvitacion={soloPorInvitacion} />
      )}
      {interesSugerido && (
        <VentanaDeInteres campanaId={campaign.id} tematica={interesSugerido} onTerminar={() => {
          setInteresSugerido(null);
          router.push(`/campanas/${campaign.id}/aportar`);
        }} />
      )}
    </div>
  );
}
