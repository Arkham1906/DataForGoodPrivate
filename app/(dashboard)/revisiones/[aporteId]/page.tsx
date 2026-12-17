"use client";

// Pantalla /revisiones/[aporteId]: revisar un aporte como revisor.
// Pantalla de concentración (2026-12-06): las celebraciones esperan con el chip de la barra (lib/gamificacion/celebraciones-en-espera.ts).
// Componente cliente. Datos: GET /api/aportes/[id].
// Acciones: aceptar o rechazar (con motivo) con PATCH /api/aportes/[id] { status, rejectionReason, inapropiado? }.
// La revisión ordinaria es final; el creador puede corregir una vez una decisión del revisor.
// Aporte anónimo sin decisión: "Contenido inapropiado" al rechazar o "Marcar como inapropiado" sin decidir
// (POST /api/aportes/[id]/inapropiado). Banear, bloquear o borrar archivos es solo del creador.
// "Reportar aporte" (POST /api/aportes/[id]/reportar con motivo y/o descripción; rechaza el aporte): entra a
// la bandeja de Reportes y avisa solo a los supervisores (2026-10-15). Solo aportes con cuenta. Uno por
// aporte, antes o después de decidirlo. Desde el 2026-11-07 reemplaza a "Reportar a supervisión" y
// "Reportar a quien aportó", que hacían lo mismo.
// Quien aportó ve su aporte en /mis-aportes/[campanaId]/[aporteId] (2026-10-31, a pedido del usuario: desde Mis
// aportes caía aquí y el menú marcaba Revisión de aportes): esa ruta reutiliza esta pantalla con el menú y el
// regreso de Mis aportes, y si quien aportó abre /revisiones/[aporteId] se le lleva allá.

import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import { Field, Textarea } from "@/components/ui/Input";
import Tag from "@/components/ui/Tag";
import type { Contribution } from "@/types";
import { BASE_PATH } from "@/lib/base-path";
import { formatearTamano } from "@/lib/aportes/archivo";
import { MOTIVOS_DE_RECHAZO, resolverMotivoDeRechazo } from "@/lib/aportes/motivos-de-rechazo";
import ReportarAPlataforma from "@/components/ui/ReportarAPlataforma";
import { MOTIVOS_DE_REPORTE_DE_APORTE, OTRO_MOTIVO } from "@/lib/reportes/motivos";
import PantallaEsqueleto from "@/components/ui/Esqueletos";
import ArchivoDelAporte from "@/components/ui/ArchivoDelAporte";
import BotonPantallaCompletaDeAporte from "@/components/ui/BotonPantallaCompletaDeAporte";
import { useRecargaEnVivo } from "@/lib/en-vivo-cliente";
import SelectorDeCalificacion from "@/components/aportes/SelectorDeCalificacion";
import type { CalificacionDeAporte } from "@/lib/aportes/calificacion";
import EstrellasDeCalificacion from "@/components/aportes/EstrellasDeCalificacion";
import ExpDelAporte from "@/components/gamificacion/ExpDelAporte";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { RUTA_DE_AMONESTACIONES, esBandejaDeRevision, rutaDeBandejaDeRevision } from "@/lib/revisiones/bandejas";
import DatosDeCampanaDelAporte from "@/components/revisiones/DatosDeCampanaDelAporte";

const STATUS_LABELS: Record<string, string> = {
  pendiente: "Sin revisar",
  espera_final: "Sin revisar",
  aceptado: "Aceptado",
  rechazado: "Rechazado",
};

export default function RevisionAportePage() {
  const { aporteId } = useParams<{ aporteId: string }>();
  const router = useRouter();
  const desdeMisAportes = usePathname().startsWith("/mis-aportes");
  const bandeja = useSearchParams().get("bandeja");
  const volver = useSearchParams().get("volver");
  const regresoMisAportes = volver === "/mis-aportes" || volver?.startsWith("/mis-aportes?") ? volver : "/mis-aportes";
  const desdeAmonestaciones = !desdeMisAportes && bandeja === "amonestaciones";
  const volverABandeja = !desdeMisAportes && esBandejaDeRevision(bandeja) ? rutaDeBandejaDeRevision(bandeja) : null;
  const [item, setItem] = useState<Contribution | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [motivoPropio, setMotivoPropio] = useState("");
  // Para volver a leer el aporte después de reportarlo (el reporte lo rechaza).
  const [vuelta, setVuelta] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [inapropiado, setInapropiado] = useState(false);
  const [calificacion, setCalificacion] = useState<CalificacionDeAporte | 0>(0);
  const [calificando, setCalificando] = useState(false);
  const [confirmarEliminacion, setConfirmarEliminacion] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [autorBaneado, setAutorBaneado] = useState(false);
  const [confirmarBaneo, setConfirmarBaneo] = useState(false);
  const [motivoBaneo, setMotivoBaneo] = useState("");
  const [gestionandoBaneo, setGestionandoBaneo] = useState(false);

  // Vuelve a leer cuando algo cambia en la base (actualización en vivo).
  const recarga = useRecargaEnVivo();
  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${BASE_PATH}/api/aportes/${aporteId}`, { cache: "no-store" });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error ?? "No se pudo cargar el aporte");
        const aporte = payload.data as Contribution;
        // Su propio aporte (no lo revisa): se ve desde Mis aportes, no desde Revisión de aportes.
        if (!desdeMisAportes && !aporte.canReview) {
          router.replace(`/mis-aportes/${aporte.campaignId}/${aporte.id}`);
          return;
        }
        setItem(aporte);
        if (aporte.canReview && aporte.userId !== null) {
          const baneosRes = await fetch(`${BASE_PATH}/api/campanas/${aporte.campaignId}/baneos`, { cache: "no-store" });
          const baneos = await baneosRes.json().catch(() => ({}));
          if (baneosRes.ok && Array.isArray(baneos.data)) {
            setAutorBaneado(baneos.data.some((b: { usuarioId: string }) => b.usuarioId === String(aporte.userId)));
          }
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No se pudo cargar el aporte");
      }
    }

    void load();
  }, [aporteId, recarga, vuelta, desdeMisAportes, router]);

  async function decidir(status: "aceptado" | "rechazado", rejectionReason?: string) {
    if (!item) {
      setError("No se pudo identificar la campaña del aporte");
      return;
    }

    // Solo se califica al aceptar (2026-11-07): un rechazo no pide estrellas.
    if (status === "aceptado" && !calificacion) {
      setError("Califica el aporte de 1 a 5 estrellas antes de aceptarlo");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`${BASE_PATH}/api/aportes/${aporteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          contenidoVersion: item.contenidoVersion,
          rejectionReason,
          ...(status === "aceptado" ? { calificacion } : {}),
          ...(status === "rechazado" && inapropiado ? { inapropiado: true } : {}),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "No se pudo guardar la decisión");
      router.push(desdeAmonestaciones ? RUTA_DE_AMONESTACIONES : volverABandeja ?? `/revisiones/campanas/${item.campaignId}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar la decisión");
      setSubmitting(false);
    }
  }

  async function marcarInapropiado() {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`${BASE_PATH}/api/aportes/${aporteId}/inapropiado`, { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "No se pudo marcar el aporte");
      setItem((actual) => (actual ? { ...actual, inapropiado: true } : actual));
      setAviso(payload.message ?? "Marcado como inapropiado");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo marcar el aporte");
    } finally {
      setSubmitting(false);
    }
  }

  async function eliminarAporte() {
    setEliminando(true);
    setError(null);
    try {
      const response = await fetch(`${BASE_PATH}/api/aportes/${aporteId}`, { method: "DELETE" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "No se pudo eliminar el aporte");
      router.push(regresoMisAportes);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo eliminar el aporte");
      setEliminando(false);
      setConfirmarEliminacion(false);
    }
  }

  async function gestionarBaneo(quitar = false) {
    if (!item?.userId) return;
    setGestionandoBaneo(true);
    setError(null);
    try {
      const response = await fetch(`${BASE_PATH}/api/campanas/${item.campaignId}/baneos`, {
        method: quitar ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(quitar ? { usuarioId: item.userId } : { contributionId: item.id, reason: motivoBaneo.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "No se pudo gestionar el baneo");
      setAutorBaneado(!quitar);
      setConfirmarBaneo(false);
      setMotivoBaneo("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo gestionar el baneo");
    } finally {
      setGestionandoBaneo(false);
    }
  }

  function confirmarRechazo(e: React.FormEvent) {
    e.preventDefault();
    const motivoFinal = resolverMotivoDeRechazo(motivo, motivoPropio);
    if (motivoFinal) void decidir("rechazado", motivoFinal);
  }

  if (error && !item) {
    return <p className="mx-auto max-w-3xl text-sm text-error-700">{error}</p>;
  }

  if (!item) {
    return <PantallaEsqueleto tipo="detalle" etiqueta="Cargando aporte…" className="mx-auto max-w-3xl" />;
  }

  const yaDecidido = item.status === "aceptado" || item.status === "rechazado";
  const puedeRechazar = resolverMotivoDeRechazo(motivo, motivoPropio) !== null;
  const statusTone = item.status === "aceptado" ? "ok" : item.status === "rechazado" ? "danger" : "warn";
  const submittedAt = new Date(item.submittedAt);
  const calificacionVisual = !item.canReview && item.status !== "aceptado" ? null : item.calificacion;

  return (
    <div className="mx-auto w-full max-w-6xl" data-pantalla-de-concentracion="">
      {desdeMisAportes ? (
        <ButtonLink href={regresoMisAportes} variant="ghost" size="sm" className="mb-5">
          ← Volver a mis aportes
        </ButtonLink>
      ) : desdeAmonestaciones ? (
        <ButtonLink href={RUTA_DE_AMONESTACIONES} variant="ghost" size="sm" className="mb-5">
          ← Volver a Amonestaciones
        </ButtonLink>
      ) : volverABandeja ? (
        <ButtonLink href={volverABandeja} variant="ghost" size="sm" className="mb-5">
          ← Volver a la bandeja
        </ButtonLink>
      ) : (
        <Button type="button" variant="ghost" size="sm" onClick={() => router.back()} className="mb-5">
          ← Volver a revisiones
        </Button>
      )}

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-11 font-semibold uppercase tracking-[0.12em] text-brand-600">
            {item.canReview ? "Revisor de aportes" : "Tu aporte"}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-system-900">Vista previa del aporte</h1>
          <p className="mt-1 text-13 text-system-600">
            {item.canReview
              ? "Revisa el contenido y decide si se acepta o se rechaza."
              : item.correccionCreador
                ? "Consulta la corrección del creador y el estado final de este aporte."
                : "Consulta su estado y, si aún está en revisión o fue rechazado, corrígelo aquí."}
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5">
          {item.inapropiado && <Tag tone="danger">Contenido inapropiado</Tag>}
          <Tag tone={statusTone}>{STATUS_LABELS[item.status] ?? item.status}</Tag>
        </div>
      </div>

      {item.correccionCreador && (
        <p className="mb-5 rounded-lg border border-system-200 bg-white p-3 text-sm text-system-700">
          El creador corrigió la decisión del revisor. Motivo: {item.correccionCreador.motivo}.
          {!item.canReview && item.status === "rechazado" && " Este aporte quedó cerrado; puedes enviar uno nuevo a la campaña."}
        </p>
      )}

      {!item.canReview && (
        <div className="mb-6 flex flex-wrap gap-2">
          {item.puedeEditar && (
            <ButtonLink href={`/mis-aportes/${item.campaignId}/${item.id}/editar`} variant="primary" size="sm">
              {item.status === "rechazado" ? "Corregir y reenviar" : "Editar aporte"}
            </ButtonLink>
          )}
          {item.puedeEliminar && (
            <Button variant="danger" size="sm" onClick={() => setConfirmarEliminacion(true)} disabled={eliminando}>
              Eliminar aporte
            </Button>
          )}
        </div>
      )}

      {!item.canReview && item.reporteBloqueaEdicion && (
        <p className="mb-5 rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-system-700">
          Este aporte está bloqueado mientras Supervisión resuelve el reporte.
        </p>
      )}

      {error && <p className="mb-4 rounded border border-error-700 bg-error-50 p-3 text-12 text-error-700">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch">
        <section className="flex min-w-0 flex-col justify-center rounded-lg border border-system-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-center text-base font-extrabold text-system-900">Aporte enviado</h2>
          <div className="relative mx-auto w-full max-w-3xl">
            {item.archivoBorrado ? (
              <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-system-300 bg-system-100 text-12 text-system-500">
                El creador borró este archivo
              </div>
            ) : (
              <BotonPantallaCompletaDeAporte
                aporteId={item.id}
                tipo={item.fileType}
                mimeType={item.fileMimeType}
                sinArchivo={item.sinArchivo}
                alt={`Archivo del aporte de ${item.participantName}`}
                descripcion={item.description}
              >
                <ArchivoDelAporte
                  aporteId={item.id}
                  tipo={item.fileType}
                  mimeType={item.fileMimeType}
                  sinArchivo={item.sinArchivo}
                  alt={`Archivo del aporte de ${item.participantName}`}
                />
              </BotonPantallaCompletaDeAporte>
            )}
          </div>
          <p className="mx-auto mt-3 w-full max-w-3xl font-mono text-11 text-system-500">
            {item.fileType} {item.fileSizeBytes ? `· ${formatearTamano(item.fileSizeBytes)}` : ""}
          </p>
        </section>

        <div className="flex min-w-0 flex-col gap-6 [&>section]:mb-0">
        <DatosDeCampanaDelAporte key={item.campaignId} campaignId={item.campaignId} compacto />
        <section className="min-w-0 rounded-lg border border-system-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-system-900">Datos del aporte</h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 text-13 sm:grid-cols-2">
            <div className="min-w-0"><dt className="text-11 font-semibold uppercase text-system-500">Participante</dt><dd className="break-words font-semibold text-system-900">{item.participantName}</dd></div>
            <div className="min-w-0 sm:col-span-2 lg:col-span-2"><dt className="text-11 font-semibold uppercase text-system-500">Descripción</dt><dd className="whitespace-pre-wrap break-words text-system-600">{item.description || "Sin descripción"}</dd></div>
            {item.caracteristicas && item.caracteristicas.length > 0 && (
              <div className="min-w-0 sm:col-span-2"><dt className="text-11 font-semibold uppercase text-system-500">Características</dt><dd className="break-words text-system-900">{item.caracteristicas.join(", ")}</dd></div>
            )}
            <div className="min-w-0"><dt className="text-11 font-semibold uppercase text-system-500">Enviado</dt><dd className="break-words font-mono text-system-900">{submittedAt.toLocaleDateString("es-MX", { day: "numeric", month: "short" })} · {submittedAt.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}</dd></div>
            <div className="min-w-0"><dt className="text-11 font-semibold uppercase text-system-500">Tipo</dt><dd className="text-system-900">{item.fileType}</dd></div>
            <div className="min-w-0"><dt className="text-11 font-semibold uppercase text-system-500">Calificación</dt><dd>{calificacionVisual == null ? "Sin calificación" : <EstrellasDeCalificacion valor={calificacionVisual} />}</dd></div>
            {/* Solo quien aportó recibe expOtorgada (RF-GAM-88); al revisor no le llega y la fila no sale. */}
            {item.status === "aceptado" && item.expOtorgada !== undefined && <div className="min-w-0"><dt className="text-11 font-semibold uppercase text-system-500">EXP obtenida</dt><dd><ExpDelAporte estado={item.status} expOtorgada={item.expOtorgada} /></dd></div>}
          </dl>
        </section>
        </div>
      </div>

      {item.status === "rechazado" && item.rejectionReason && (
        <p className="mt-6 rounded border border-error-700 bg-error-50 p-3 text-12 text-error-700">
          Motivo del rechazo: {item.rejectionReason}
        </p>
      )}

      {item.canReview && rechazando && !yaDecidido && (
        <form onSubmit={confirmarRechazo} className="mt-6 rounded-lg border border-error-700 bg-white p-4">
          <p className="mb-2 text-13 font-medium text-system-900">
            Motivo del rechazo <span className="text-error-700">*</span>
          </p>
          <select
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            className="mb-2.5 w-full rounded border border-system-300 bg-white px-3 py-2.5 text-13 text-system-900 outline-none focus:border-brand-600"
          >
            <option value="">Selecciona un motivo ▾</option>
            {MOTIVOS_DE_RECHAZO.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <Field
            label={
              motivo === OTRO_MOTIVO
                ? "Escribe el motivo (obligatorio)"
                : "O redacta el motivo (opcional)"
            }
          >
            <Textarea
              rows={3}
              value={motivoPropio}
              onChange={(e) => setMotivoPropio(e.target.value)}
              placeholder="Motivo técnico o de contenido"
              required={motivo === OTRO_MOTIVO}
            />
          </Field>
          {item.userId === null && !item.inapropiado && (
            <label className="mb-3 flex items-start gap-2 text-12 text-system-900">
              <input type="checkbox" checked={inapropiado} onChange={(e) => setInapropiado(e.target.checked)} className="mt-0.5" />
              <span>
                <span className="font-medium">Contenido inapropiado</span>
                <span className="block text-11 text-system-500">
                  Úsalo solo si el contenido es ofensivo, ilegal o dañino. Si un mismo dispositivo junta varios, se
                  bloquea en toda la plataforma.
                </span>
              </span>
            </label>
          )}
          <p className="mb-3 text-11 text-system-500">
            {item.userId === null
              ? "Obligatorio al rechazar. Es un aporte anónimo: queda registrado, pero nadie lo recibe."
              : "Obligatorio al rechazar. El participante lo recibirá en una notificación y lo verá en Mis aportes."}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setRechazando(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button variant="danger" type="submit" disabled={!puedeRechazar} loading={submitting} loadingText="Guardando…">
              Confirmar rechazo
            </Button>
          </div>
        </form>
      )}

      {aviso && <p className="mt-6 rounded border border-success-700 bg-success-50 p-3 text-12 text-success-700">{aviso}</p>}

      {item.canReview && item.reporte ? (
        <p className="mt-6 rounded border border-warning-500 bg-warning-50 p-3 text-12 text-warning-800">
          Reportado a supervisión · {item.reporte.motivo}
        </p>
      ) : null}

      {item.canReview && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-system-200 pt-5">
          {yaDecidido && <p className="max-w-xl text-12 text-system-600">Este aporte ya tiene una decisión.</p>}
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {item.userId !== null && (
              <div className="order-3 sm:order-1">
                <Button type="button" variant={autorBaneado ? "secondary" : "danger"} disabled={gestionandoBaneo}
                  onClick={() => autorBaneado ? void gestionarBaneo(true) : setConfirmarBaneo(true)}>
                  {autorBaneado ? "Quitar baneo de la campaña" : "Banear usuario de la campaña"}
                </Button>
              </div>
            )}
            {item.userId === null && !item.inapropiado && !yaDecidido && (
              <div className="order-2 sm:order-1">
                <Button type="button" variant="danger" disabled={submitting || rechazando || calificando} onClick={() => void marcarInapropiado()}>
                  Marcar como inapropiado
                </Button>
              </div>
            )}
            {!yaDecidido && (
              <div className="order-1 flex flex-wrap justify-end gap-2 sm:order-2 sm:ml-auto">
                <Button type="button" variant="danger" disabled={submitting || rechazando || calificando} onClick={() => setRechazando(true)}>
                  Rechazar
                </Button>
                <Button type="button" variant="primary" disabled={submitting || rechazando || calificando} onClick={() => { setError(null); setCalificacion(0); setCalificando(true); }}>
                  Aceptar aporte
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* "Reportar aporte" (2026-11-07: une "Reportar a supervisión" y "Reportar a quien aportó"). Solo
          aportes con cuenta y uno por aporte; va a la bandeja de la supervisión, que decide si da un aviso
          (lib/usuarios/escala-de-avisos.ts). Ya reportado, se ve el recuadro de arriba. */}
      {item.canReview && item.userId && !item.reporte && (
        <div className="mt-4 flex flex-col items-center gap-3">
          <ReportarAPlataforma
            url={`/api/aportes/${item.id}/reportar`}
            motivos={MOTIVOS_DE_REPORTE_DE_APORTE}
            titulo="Reportar aporte"
            explicacion={`Para contenido inapropiado o faltas de quien lo envió (acoso, contenido ilegal, abuso repetido). Lo revisa la supervisión, que decide si le da un aviso a la cuenta. ${item.campanaFinalizada ? "La campaña ya finalizó, así que este aporte no cambia." : "Al reportarlo, este aporte se rechaza (aunque ya estuviera aceptado)."} Esa persona no sabrá quién la reportó, y quien creó la campaña no recibe este reporte.`}
            placeholder="Qué tiene de inapropiado el aporte o qué hizo quien lo envió"
            yaReportado={false}
            textoYaReportado="Este aporte ya se reportó. La supervisión lo está revisando."
            enVentana
            onReportado={() => setVuelta((v) => v + 1)}
          />
        </div>
      )}

      <VentanaDeConfirmacion
        abierto={confirmarBaneo}
        titulo="Banear usuario de la campaña"
        textoConfirmar="Confirmar baneo"
        textoOcupado="Guardando…"
        ocupado={gestionandoBaneo}
        peligro
        confirmarDeshabilitado={!motivoBaneo.trim()}
        onCancelar={() => setConfirmarBaneo(false)}
        onConfirmar={() => void gestionarBaneo()}
      >
        <p className="mb-2 text-14 font-medium text-system-900">Explica el motivo del baneo</p>
        <Textarea rows={3} value={motivoBaneo} onChange={(event) => setMotivoBaneo(event.target.value)} required />
        {error && <p className="mt-2 text-12 text-error-700">{error}</p>}
      </VentanaDeConfirmacion>

      <VentanaDeConfirmacion
        abierto={calificando}
        titulo="Calificar y aceptar aporte"
        textoConfirmar="Confirmar aceptación"
        textoOcupado="Guardando…"
        ocupado={submitting}
        confirmarDeshabilitado={!calificacion}
        onCancelar={() => { setCalificando(false); setCalificacion(0); }}
        onConfirmar={() => void decidir("aceptado")}
      >
        <p className="mb-3 text-13 text-system-600">Elige una calificación de 1 a 5 estrellas para aceptar este aporte.</p>
        <SelectorDeCalificacion value={calificacion} onChange={setCalificacion} disabled={submitting} />
        {error && <p className="mt-3 text-12 text-error-700">{error}</p>}
      </VentanaDeConfirmacion>

      <VentanaDeConfirmacion
        abierto={confirmarEliminacion}
        titulo="¿Eliminar este aporte?"
        textoConfirmar="Sí, eliminar aporte"
        textoOcupado="Eliminando…"
        ocupado={eliminando}
        peligro
        onCancelar={() => setConfirmarEliminacion(false)}
        onConfirmar={() => void eliminarAporte()}
      >
        <p>El aporte se eliminará permanentemente y ya no aparecerá en el historial de esta campaña.</p>
      </VentanaDeConfirmacion>
    </div>
  );
}
