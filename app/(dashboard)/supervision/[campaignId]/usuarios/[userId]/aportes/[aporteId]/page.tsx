// Pantalla .../usuarios/[userId]/aportes/[aporteId] de /supervision: detalle de un aporte (solo lectura).
// Server Component con SQL directo; solo si supervisas la campaña.

import { notFound, redirect } from "next/navigation";
import AccionDeSancionDirecta from "@/components/moderacion/AccionDeSancionDirecta";
import Tag from "@/components/ui/Tag";
import { BackLink } from "../../../../../_ui";
import { pool } from "@/lib/db";
import { columnaDeRespuestas } from "@/lib/campanas/tabla-checklists";
import { columnasDeArchivo } from "@/lib/aportes/tabla-archivos";
import { exigirUsuario } from "@/lib/session";
import { formatearTamano } from "@/lib/aportes/archivo";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Aporte de un participante" };

export default async function SupervisedContributionPage({ params }: { params: Promise<{ campaignId: string; userId: string; aporteId: string }> }) {
  const { campaignId, userId, aporteId } = await params;
  const user = await exigirUsuario();
  if (!user.role.includes("supervisor")) redirect("/campanas");

  const result = await pool.query(
    `SELECT a.id, a.user_id, a.participant_name, a.participant_email, a.description,
            a.file_type, ${columnasDeArchivo("a")}, ${columnaDeRespuestas("a")}, a.status, a.submitted_at,
            a.rejection_reason, a.first_pass_by, c.name AS campaign_name
     FROM aportes a
     JOIN campanas c ON c.id = a.campaign_id
     WHERE a.id = $1 AND a.campaign_id = $2 AND a.user_id = $3
      AND c.supervisor_id = $4 AND c.status IN ('activa', 'pausada', 'finalizada')
     LIMIT 1`,
    [aporteId, campaignId, userId, user.id]
  );
  if (result.rowCount === 0) notFound();
  const contribution = result.rows[0];
  const statusLabel: Record<string, string> = { pendiente: "En revisión", espera_final: "Espera aprobación final", aceptado: "Aceptado", rechazado: "Rechazado" };
  const statusTone = contribution.status === "aceptado" ? "ok" : contribution.status === "rechazado" ? "danger" : "warn";

  return (
    <div className="mx-auto w-full max-w-5xl">
      <BackLink href={`/supervision/${campaignId}/usuarios/${userId}/aportes`}>Volver a aportes</BackLink>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-11 font-semibold uppercase tracking-[0.12em] text-brand-600">Detalle del aporte</p>
          <h1 className="mt-2 break-words text-2xl font-extrabold text-system-900">Aporte #{contribution.id}</h1>
          <p className="mt-1 break-words text-13 text-system-600">{contribution.participant_name} · {contribution.campaign_name}</p>
        </div>
        <Tag tone={statusTone} className="shrink-0">{statusLabel[contribution.status] ?? contribution.status}</Tag>
      </div>
      <div className="mb-5 rounded-lg border border-system-200 bg-system-100 p-4 text-13 text-system-600">El supervisor puede consultar los datos y metadatos, pero el archivo del aporte no está disponible para visualización ni descarga.</div>
      <section className="rounded-lg border border-system-200 bg-white p-5 shadow-sm">
        <h2 className="text-14 font-extrabold text-system-900">Datos del aporte</h2>
        <dl className="mt-3 grid gap-x-8 text-13 md:grid-cols-2">
          <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 border-b border-system-200 py-3">
            <dt className="text-system-600">Participante</dt>
            <dd className="min-w-0 break-words text-right font-medium text-system-900">{contribution.participant_name}</dd>
          </div>
          <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 border-b border-system-200 py-3">
            <dt className="text-system-600">Correo</dt>
            <dd className="min-w-0 break-all text-right text-system-900">{contribution.participant_email || "Sin correo"}</dd>
          </div>
          <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 border-b border-system-200 py-3 md:col-span-2">
            <dt className="text-system-600">Descripción</dt>
            <dd className="min-w-0 break-words leading-6 text-system-900">{contribution.description}</dd>
          </div>
          <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 border-b border-system-200 py-3 md:col-span-2">
            <dt className="text-system-600">Características</dt>
            <dd className="flex min-w-0 flex-wrap justify-end gap-1.5 text-right">
              {Array.isArray(contribution.caracteristicas) && contribution.caracteristicas.length > 0
                ? contribution.caracteristicas.map((item: string) => <Tag key={item}>{item}</Tag>)
                : "Sin características"}
            </dd>
          </div>
          <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 border-b border-system-200 py-3">
            <dt className="text-system-600">Enviado</dt>
            <dd className="min-w-0 break-words text-right font-mono">{new Date(contribution.submitted_at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</dd>
          </div>
          <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 border-b border-system-200 py-3">
            <dt className="text-system-600">Tipo de archivo</dt>
            <dd className="min-w-0 break-words text-right text-system-900">{contribution.file_type}</dd>
          </div>
          <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 border-b border-system-200 py-3">
            <dt className="text-system-600">Tamaño</dt>
            <dd className="min-w-0 break-words text-right font-mono">{contribution.file_size_bytes ? formatearTamano(Number(contribution.file_size_bytes)) : "Sin dato"}</dd>
          </div>
          {contribution.first_pass_by && (
            <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 border-b border-system-200 py-3">
              <dt className="text-system-600">Revisor</dt>
              <dd className="min-w-0 break-words text-right text-system-900">{contribution.first_pass_by}</dd>
            </div>
          )}
          {contribution.rejection_reason && (
            <div className="grid grid-cols-[minmax(6rem,0.8fr)_minmax(0,1fr)] items-start gap-3 py-3 md:col-span-2">
              <dt className="text-system-600">Motivo de rechazo</dt>
              <dd className="min-w-0 break-words text-right font-medium text-error-700">{contribution.rejection_reason}</dd>
            </div>
          )}
        </dl>
      </section>
      <AccionDeSancionDirecta
        campaignId={campaignId}
        userId={userId}
        aporteId={String(contribution.id)}
        nombre={contribution.participant_name}
        objetivo="participante"
      />
    </div>
  );
}
