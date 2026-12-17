// Pantalla /sistema/campanas/[id]: la ficha de una campaña en el panel, con todo lo que el SuperUsuario puede hacer con
// ella. Desde el 2026-12-14 (a pedido del usuario: «quitar toda la sección de supervisor y que las funciones pasen
// directamente al SuperUsuario») es la que antes era /supervisar/[campaignId] del Modo supervisor; la ficha de solo
// consulta que había aquí (métricas) pasó a /sistema/campanas/[id]/panel («Abrir panel»).
// Server Component. Datos: obtenerCampanaParaRoot() y, en revisión, obtenerCampanasSimilares(). Botones en acciones.tsx.
// Participantes (/sistema/campanas/[id]/participantes), panel y aportes de cualquier campaña que ya recolecta.
// «Volver» regresa a la pestaña de donde se llegó con ?origen= (por-supervisar, abandonadas, historial) y sus filtros;
// sin origen, al Listado.
// Activa o pausada: pausar (con motivo), reanudar y finalizar (con motivo), en EstadoComoSuperUsuario.
// En revisión y libre: "Asignar a un supervisor" (asignar.tsx, 2026-11-30), con opcionesDeAsignacion().
// Si ya la supervisa alguien, en cualquier estado: "Cambiar supervisor" con motivo (cambiar-supervisor.tsx, 2026-12-09),
// con opcionesDeCambio().

import { textoDeUbicacion } from "@/lib/campanas/ubicacion";
import Link from "next/link";
import { notFound } from "next/navigation";
import Tag from "@/components/ui/Tag";
import { obtenerCampanaParaRoot } from "@/lib/supervision/root";
import { obtenerCampanasSimilares } from "@/lib/supervision/similares";
import { similaresQueSePuedenNombrar } from "@/lib/supervision/parecido";
import CampanasSimilares from "@/components/supervision/CampanasSimilares";
import { repartoSugerido } from "@/lib/campanas/reparto-sugerido";
import { resumenDeCuotaPorTipo } from "@/lib/campanas/cuota-por-tipo";
import Volver from "@/components/sistema/Volver";
import { quienOrganiza } from "@/lib/campanas/organizacion";
import { textoDelProposito } from "@/lib/campanas/proposito";
import AccionesDeSupervision, { DatosAbiertosComoSuperUsuario, EstadoComoSuperUsuario, ReanudarEnCustodiaComoSuperUsuario } from "./acciones";
import AsignarSupervisor from "./asignar";
import CambiarSupervisor from "./cambiar-supervisor";
import InvitacionesDeSupervision from "./invitaciones";
import { opcionesDeAsignacion, opcionesDeCambio } from "@/lib/supervision/asignacion";
import { listarInvitacionesDeCampana } from "@/lib/supervision/invitaciones-de-campana";
import type { Metadata } from "next";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { BASE_PATH } from "@/lib/base-path";
import {
  consultaDeHistorialRoot,
  RUTA_CAMPANAS_ABANDONADAS_ROOT,
  RUTA_CAMPANAS_EN_CUSTODIA_ROOT,
  RUTA_HISTORIAL_ROOT,
  RUTA_POR_SUPERVISAR_ROOT,
  rutasDeModeracion,
} from "@/lib/moderacion/rutas";
import { FILTROS_DE_LISTA_DE_SUPERVISION } from "@/lib/supervision/descripcion-de-pestanas";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { hasRootSession } from "@/lib/rootSession";
import TraspasoDeCustodia from "./TraspasoDeCustodia";
import { listarDestinatariosDeCustodia, listarInvitacionesDeCustodia } from "@/lib/campanas/traspaso-custodia";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  // Sin sesión raíz no se lee nada, ni siquiera el nombre para el título.
  const campana = /^\d+$/.test(id) && (await hasRootSession()) ? await obtenerCampanaParaRoot(id).catch(() => null) : null;
  return { title: campana ? campana.name : "Campaña" };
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

function formatDate(date: string | null) {
  if (!date) return "sin fecha";
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return "sin fecha";
  return new Date(year, month - 1, day).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function SupervisarCampanaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigirSesionRoot();
  const [{ id: campaignId }, consulta] = await Promise.all([params, searchParams]);
  if (!/^\d+$/.test(campaignId)) notFound();
  const { reportes, similarDe } = consulta;
  const filtros = new URLSearchParams();
  for (const clave of FILTROS_DE_LISTA_DE_SUPERVISION) {
    const valor = consulta[clave];
    if (typeof valor === "string") filtros.set(clave, valor);
  }
  const pagina = paginaDeLaUrl(consulta.pagina);
  if (pagina > 1) filtros.set("pagina", String(pagina));
  const abandonadas = consulta.origen === "abandonadas";
  const porSupervisar = consulta.origen === "por-supervisar";
  const enCustodia = consulta.origen === "en-custodia";
  const rutaDeRegistro = abandonadas ? RUTA_CAMPANAS_ABANDONADAS_ROOT : consulta.origen === "historial" ? RUTA_HISTORIAL_ROOT : null;
  const historial = consultaDeHistorialRoot({
    q: consulta.q,
    movimiento: abandonadas ? undefined : consulta.movimiento,
    tematica: abandonadas ? consulta.tematica : undefined,
    orden: abandonadas ? consulta.orden : undefined,
    cantidad: consulta.cantidad,
    pagina: consulta.pagina,
  });
  // Sin origen (Listado, tableros, Pendientes, otra sección), Volver regresa a la pantalla anterior (components/sistema/Volver).
  const regreso = rutaDeRegistro
    ? rutaDeRegistro + (historial.size ? `?${historial}` : "")
    : enCustodia
      ? RUTA_CAMPANAS_EN_CUSTODIA_ROOT
    : porSupervisar
      ? RUTA_POR_SUPERVISAR_ROOT + (filtros.size ? `?${filtros}` : "")
      : "/sistema/campanas";
  const textoDeRegreso = abandonadas
    ? "Volver a campañas abandonadas"
    : rutaDeRegistro
      ? "Volver al historial"
      : enCustodia
        ? "Volver a campañas en custodia"
      : porSupervisar
        ? "Volver a por supervisar"
        : "Volver al listado de campañas";
  const campaign = await obtenerCampanaParaRoot(campaignId);
  if (!campaign) notFound();
  const claveDeReporte = reportes === `campana-${campaignId}` ? reportes : null;
  const enRevisionLibre = campaign.status === "en_revision" && campaign.supervision === "libre";
  const [similares, asignacion, cambio, invitaciones, destinatariosCustodia, invitacionesCustodia] = await Promise.all([
    campaign.status === "en_revision" ? obtenerCampanasSimilares(campaign.id) : null,
    enRevisionLibre ? opcionesDeAsignacion(campaign.id) : null,
    campaign.supervision !== "libre" ? opcionesDeCambio(campaign.id) : null,
    listarInvitacionesDeCampana(campaign.id),
    campaign.custodiaRootEn ? listarDestinatariosDeCustodia(Number(campaignId)) : Promise.resolve([]),
    campaign.custodiaRootEn ? listarInvitacionesDeCustodia(Number(campaignId)) : Promise.resolve([]),
  ]);
  const invitadosPendientes = invitaciones.filter((i) => i.estado === "invitado").map((i) => i.usuarioId);

  const currentStatus = statusMap[campaign.status as keyof typeof statusMap] ?? { label: "En revisión", tone: "warn" };
  const dataTypes = campaign.dataTypes.length > 0 ? campaign.dataTypes : ["texto"];
  const yaRecolecta = campaign.status === "activa" || campaign.status === "pausada" || campaign.status === "finalizada";
  const location = textoDeUbicacion({ todoElPais: campaign.todoElPais, colonia: campaign.locationColonia, municipio: campaign.locationCity, estado: campaign.locationState }, "Sin ubicación");

  const filas: [string, React.ReactNode][][] = [
    [
      ["Creador de la campaña", <span key="c" className="font-semibold">{campaign.creatorName || "Usuario"}</span>],
      // La organización que puso; si no puso ninguna, el nombre de quien la creó (2026-10-23).
      ["Organiza", quienOrganiza(campaign)],
      ["Propósito", textoDelProposito(campaign.proposito, campaign.propositoOtro) ?? "Sin definir"],
      ["Supervisada por", campaign.supervisadaPor ?? "Nadie todavía"],
      ["Temática", campaign.tag || "Sin temática"],
      ["Subtemática", campaign.etiquetas.map((etiqueta) => etiqueta.nombre).join(", ") || "Sin subtemática"],
      ["Estado", <Tag key="s" tone={currentStatus.tone}>{currentStatus.label}</Tag>],
      ["Tipo de aporte", dataTypes.join(" y ")],
    ],
    [
      ["Ubicación", location],
      ["Periodo", <span key="p" className="font-mono">{formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}</span>],
      ["Meta de la campaña", <span key="g" className="font-mono">{campaign.goalContributions} aportes</span>],
      [
        "Cuota por usuario",
        <span key="q" className="font-mono">
          {campaign.quotaPerUser}
          {resumenDeCuotaPorTipo(campaign.dataTypes, campaign.cuotaPorTipo)
            ? ` (${resumenDeCuotaPorTipo(campaign.dataTypes, campaign.cuotaPorTipo)})`
            : repartoSugerido(campaign.quotaPerUser, campaign.dataTypes) ? ` (sugerido: ${repartoSugerido(campaign.quotaPerUser, campaign.dataTypes)})` : ""}
        </span>,
      ],
    ],
  ];

  return (
    <div className="w-full min-w-0">
      <Volver href={regreso}>{textoDeRegreso}</Volver>

      {campaign.custodiaRootEn ? (
        <section className="mb-5 rounded-lg border border-warning-200 bg-warning-50 p-4 text-13 text-system-800">
          <h1 className="text-24 font-extrabold text-system-900">{campaign.name}</h1>
          <p className="mt-1 font-bold">Campaña en custodia del SuperUsuario</p>
          <p className="mt-1">El creador la entregó el {new Date(campaign.custodiaRootEn).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mazatlan" })}.</p>
          <p className="mt-1 whitespace-pre-line">Motivo: {campaign.custodiaRootMotivo || "Sin motivo registrado."}</p>
          <p className="mt-2">
            {campaign.status === "finalizada"
              ? "La campaña está finalizada y no recibe aportes."
              : campaign.status === "pausada"
                ? "La campaña está pausada."
                : campaign.status === "activa"
                  ? "La campaña está activa y recibe aportes."
                  : `La campaña conserva el estado ${currentStatus.label.toLowerCase()}.`} El SuperUsuario conserva la gestión y puede revisar o eliminar los aportes.
          </p>
          {campaign.status === "pausada" && (
            <div className="mt-3">
              <ReanudarEnCustodiaComoSuperUsuario campaignId={campaign.id} nombre={campaign.name} />
            </div>
          )}
        </section>
      ) : null}

      {!campaign.custodiaRootEn && similarDe && campaign.supervision !== "mia" && (
        <div role="alert" className="mb-5 rounded-lg border border-warning-200 bg-warning-50 p-4 text-13 text-system-800">
          Esta campaña se parece a la que estás revisando, pero no la estás supervisando.
        </div>
      )}

      {!campaign.custodiaRootEn && <AccionesDeSupervision
        campaignId={campaign.id}
        nombre={campaign.name}
        status={campaign.status}
        supervision={campaign.supervision}
        // Las que siguen en revisión no se nombran ante el creador (2026-12-08).
        similares={similaresQueSePuedenNombrar(similares?.campanas ?? []).map(({ id, name, status, similitud }) => ({ id, name, status, similitud }))}
        encabezado={
          <div className="min-w-0 flex-[1_1_20rem] [overflow-wrap:anywhere]">
            <h1 className="text-xl font-extrabold text-system-900">{campaign.name}</h1>
            <p className="mt-1 text-13 text-system-600">
              {campaign.status === "en_revision"
                ? "Revisa lo que pide esta campaña y decide si se acepta o se rechaza."
                : "Los datos de la campaña, su estado, quién la supervisa y lo que puedes hacer con ella."}
            </p>
            <p className="mt-1 text-13 text-system-500">
              {campaign.tag || "Sin temática"} · creada por {campaign.creatorName || "Usuario"} · meta {campaign.goalContributions} aportes
            </p>
          </div>
        }
      />}

      <div className="mb-5 rounded-lg border border-system-200 bg-system-100 p-4 text-13 text-system-600">
        {campaign.custodiaRootEn
          ? "El SuperUsuario es responsable de revisar los aportes mientras la campaña esté en custodia."
          : "La decisión queda registrada como tomada por el SuperUsuario."}
      </div>

      {campaign.custodiaRootEn && (
        <TraspasoDeCustodia
          campanaId={Number(campaign.id)}
          nombreCampana={campaign.name}
          estadoCampana={campaign.status}
          destinatarios={destinatariosCustodia}
          invitaciones={invitacionesCustodia}
        />
      )}

      {!campaign.custodiaRootEn && asignacion?.asignable && (
        <AsignarSupervisor
          campaignId={campaign.id}
          nombre={campaign.name}
          tematica={asignacion.tematica}
          supervisores={asignacion.supervisores}
          invitados={invitadosPendientes}
        />
      )}

      {!campaign.custodiaRootEn && cambio?.cambiable && (
        <CambiarSupervisor
          campaignId={campaign.id}
          nombre={campaign.name}
          status={campaign.status}
          tematica={cambio.tematica}
          actual={cambio.actual}
          supervisores={cambio.supervisores}
          invitados={invitadosPendientes}
        />
      )}

      {!campaign.custodiaRootEn && invitaciones.length > 0 && (
        // Con «Cancelar» en las pendientes (2026-12-11).
        <InvitacionesDeSupervision campaignId={campaign.id} nombre={campaign.name} invitaciones={invitaciones} />
      )}

      {!campaign.custodiaRootEn && claveDeReporte && campaign.creatorId && (
        <section className="mb-5 rounded-lg border border-warning-200 bg-warning-50 p-4">
          <h2 className="text-13 font-bold text-system-900">Reporte de esta campaña</h2>
          <p className="mt-1 text-12 text-system-600">
            Puedes elegir un aviso, una suspensión o un baneo para el creador. La sanción resolverá los reportes pendientes de esta campaña.
          </p>
          <Link
            href={rutasDeModeracion("supervisar").sancionar(campaign.creatorId, claveDeReporte)}
            className="mt-3 inline-flex rounded-pill border border-error-700/40 bg-white px-3.5 py-2 text-12 font-bold text-error-700 hover:bg-error-50"
          >
            Elegir sanción para el creador
          </Link>
        </section>
      )}

      {/* Activa o pausada, la supervise quien la supervise (2026-10-15). */}
      {!campaign.custodiaRootEn && <EstadoComoSuperUsuario campaignId={campaign.id} status={campaign.status} pausa={campaign.pausa} />}

      {/* Terminada (2026-11-04): el SuperUsuario decide sobre cualquiera. */}
      {!campaign.custodiaRootEn && campaign.datosAbiertos && (
        <DatosAbiertosComoSuperUsuario
          campaignId={campaign.id}
          datos={campaign.datosAbiertos}
          aprobados={campaign.approvedContributions}
          meta={campaign.goalContributions}
          participantes={campaign.participants}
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
                style={{ objectPosition: `${campaign.bannerPositionX}% ${campaign.bannerPositionY}%`, transform: `scale(${campaign.bannerScale})` }}
              />
            </div>
          </div>
        )}

        <div className="p-4 sm:p-5 lg:p-6">
          <p className="max-w-prose text-13 leading-6 text-system-600 [overflow-wrap:anywhere]">{campaign.description}</p>

          <div className="mt-5 grid gap-x-8 gap-y-3 xl:grid-cols-2">
            {filas.map((grupo, indice) => (
              <dl key={indice} className="min-w-0 space-y-3">
                {grupo.map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="flex justify-between gap-3 border-b border-system-200 pb-3 text-13">
                    <dt className="text-system-600">{etiqueta}</dt>
                    <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{valor}</dd>
                  </div>
                ))}
              </dl>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
          {/* Cualquier campaña que ya recolecta, la haya aceptado quien sea (2026-10-15). El panel (métricas, antes la
              ficha de solo consulta) y los aportes recibidos, desde el 2026-12-14. */}
          {yaRecolecta && (
            <Link href={`/sistema/campanas/${campaign.id}/participantes`} className="rounded-pill bg-brand-600 px-5 py-3 text-12 font-bold text-white shadow-sm hover:bg-brand-800">
              Ver participantes
            </Link>
          )}
          {yaRecolecta && (
            <Link href={`/sistema/campanas/${campaign.id}/panel`} className="rounded-pill border border-system-300 bg-white px-5 py-3 text-12 font-bold text-system-600 hover:border-brand-600 hover:text-brand-600">
              Abrir panel
            </Link>
          )}
          {yaRecolecta && (
            <Link href={`/aportes?campana=${campaign.id}`} className="rounded-pill border border-system-300 bg-white px-5 py-3 text-12 font-bold text-system-600 hover:border-brand-600 hover:text-brand-600">
              Ver aportes recibidos
            </Link>
          )}
          </div>
        </div>
      </section>

      {!campaign.custodiaRootEn && similares && <CampanasSimilares similares={similares} rutaBase="/sistema/campanas" origenId={campaign.id} />}
    </div>
  );
}
