// Pantalla /sistema/campanas/[id]/participantes/[userId]/aportes/[aporteId] (2026-12-14; antes bajo /supervisar): detalle de un aporte, con «Borrar» (2026-12-14).
// Vale para toda campaña que ya recolecta, la supervise quien sea: hasta el 2026-12-14 solo abría las del SuperUsuario (404 en las demás).
// Server Component con SQL directo; exige sesión raíz vía lib/supervision/root.ts.

import { notFound } from "next/navigation";
import Tag from "@/components/ui/Tag";
import BotonBorrarAporte from "@/components/aportes/BotonBorrarAporte";
import { estaTerminada } from "@/lib/campanas/terminada";
import BackLink from "@/components/sistema/Volver";
import { pool } from "@/lib/db";
import { columnaDeRespuestas } from "@/lib/campanas/tabla-checklists";
import { columnasDeArchivo } from "@/lib/aportes/tabla-archivos";
import { obtenerCampanaSupervisadaPorRoot } from "@/lib/supervision/root";
import { formatearTamano } from "@/lib/aportes/archivo";
import type { Metadata } from "next";
import { exigirSesionRoot } from "@/lib/supervision/root";

export const metadata: Metadata = { title: "Aporte de un participante" };

export default async function SupervisedContributionPage({ params }: { params: Promise<{ id: string; userId: string; aporteId: string }> }) {
  await exigirSesionRoot();
  const { id: campaignId, userId, aporteId } = await params;
  const campaign = await obtenerCampanaSupervisadaPorRoot(campaignId);
  if (!campaign || !/^\d+$/.test(userId) || !/^\d+$/.test(aporteId)) notFound();

  const result = await pool.query(
    `SELECT a.id, a.user_id, a.participant_name, a.participant_email, a.description,
            a.file_type, ${columnasDeArchivo("a")}, ${columnaDeRespuestas("a")}, a.status, a.submitted_at,
            a.rejection_reason, a.first_pass_by, c.name AS campaign_name, c.status AS campaign_status,
            EXISTS (SELECT 1 FROM reportes r WHERE r.tipo = 'aporte' AND r.aporte_id = a.id AND r.estado = 'pendiente') AS reportado
     FROM aportes a
     JOIN campanas c ON c.id = a.campaign_id
     WHERE a.id = $1 AND a.campaign_id = $2 AND a.user_id = $3
     LIMIT 1`,
    [aporteId, campaignId, userId]
  );
  if (result.rowCount === 0) notFound();
  const contribution = result.rows[0];
  const statusLabel: Record<string, string> = { pendiente: "En revisión", espera_final: "Espera aprobación final", aceptado: "Aceptado", rechazado: "Rechazado" };
  const statusTone = contribution.status === "aceptado" ? "ok" : contribution.status === "rechazado" ? "danger" : "warn";

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={`/sistema/campanas/${campaignId}/participantes/${userId}/aportes`}>Volver a aportes</BackLink>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><p className="font-mono text-11 font-semibold uppercase tracking-[0.12em] text-brand-600">Detalle del aporte</p><h1 className="mt-2 text-2xl font-extrabold text-system-900">Aporte #{contribution.id}</h1><p className="mt-1 text-13 text-system-600">{contribution.participant_name} · {contribution.campaign_name}</p></div><div className="flex items-center gap-3"><Tag tone={statusTone}>{statusLabel[contribution.status] ?? contribution.status}</Tag><BotonBorrarAporte aporteId={String(contribution.id)} campana={contribution.campaign_name} conCuenta aprobado={contribution.status === "aceptado"} finalizada={estaTerminada(contribution.campaign_status)} reportado={contribution.reportado} destino="participante" /></div></div>
      <div className="mb-5 rounded-lg border border-system-200 bg-system-100 p-4 text-13 text-system-600">Aquí ves los datos y metadatos y puedes borrar el aporte, pero el archivo del aporte no está disponible para visualización ni descarga.</div>
      <section className="rounded-lg border border-system-200 bg-white p-5 shadow-sm"><h2 className="text-14 font-extrabold text-system-900">Datos del aporte</h2><dl className="mt-4 space-y-3 text-13"><div className="flex justify-between gap-4 border-b border-system-200 pb-3"><dt className="text-system-600">Participante</dt><dd className="text-right font-medium text-system-900">{contribution.participant_name}</dd></div><div className="flex justify-between gap-4 border-b border-system-200 pb-3"><dt className="text-system-600">Correo</dt><dd className="text-right text-system-900">{contribution.participant_email || "Sin correo"}</dd></div><div className="border-b border-system-200 pb-3"><dt className="text-system-600">Descripción</dt><dd className="mt-1 leading-6 text-system-900">{contribution.description}</dd></div><div className="flex justify-between gap-4 border-b border-system-200 pb-3"><dt className="text-system-600">Características</dt><dd className="flex flex-wrap justify-end gap-1.5">{Array.isArray(contribution.caracteristicas) && contribution.caracteristicas.length > 0 ? contribution.caracteristicas.map((item: string) => <Tag key={item}>{item}</Tag>) : "Sin características"}</dd></div><div className="flex justify-between gap-4 border-b border-system-200 pb-3"><dt className="text-system-600">Enviado</dt><dd className="text-right font-mono">{new Date(contribution.submitted_at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</dd></div><div className="flex justify-between gap-4 border-b border-system-200 pb-3"><dt className="text-system-600">Tipo de archivo</dt><dd className="text-right">{contribution.file_type}</dd></div><div className="flex justify-between gap-4 border-b border-system-200 pb-3"><dt className="text-system-600">Tamaño</dt><dd className="text-right font-mono">{contribution.file_size_bytes ? `${formatearTamano(Number(contribution.file_size_bytes))}` : "Sin dato"}</dd></div>{contribution.first_pass_by && <div className="flex justify-between gap-4 border-b border-system-200 pb-3"><dt className="text-system-600">Revisor</dt><dd className="text-right">{contribution.first_pass_by}</dd></div>}{contribution.rejection_reason && <div className="flex justify-between gap-4"><dt className="text-system-600">Motivo de rechazo</dt><dd className="text-right font-medium text-error-700">{contribution.rejection_reason}</dd></div>}</dl></section>
    </div>
  );
}
