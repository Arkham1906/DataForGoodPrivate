import ListaPaginada from "@/components/ui/ListaPaginada";
// Pantalla /supervision/[campaignId]/usuarios/[userId]/aportes: aportes de un participante.
// Server Component con SQL directo; solo si supervisas la campaña.

import { notFound, redirect } from "next/navigation";
import TarjetaDeAporte from "@/components/aportes/TarjetaDeAporte";
import { ESTILOS_DE_APORTE as estilos } from "@/components/aportes/estilos-de-aportes";
import AccionDeSancionDirecta from "@/components/moderacion/AccionDeSancionDirecta";
import Tag from "@/components/ui/Tag";
import { BackLink } from "../../../../_ui";
import { pool } from "@/lib/db";
import { columnaDeRespuestas } from "@/lib/campanas/tabla-checklists";
import { columnasDeArchivo } from "@/lib/aportes/tabla-archivos";
import { exigirUsuario } from "@/lib/session";
import { formatearTamano } from "@/lib/aportes/archivo";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Aportes de un participante" };

export default async function UserContributionsPage({ params }: { params: Promise<{ campaignId: string; userId: string }> }) {
  const { campaignId, userId } = await params;
  const user = await exigirUsuario();
  if (!user.role.includes("supervisor")) redirect("/campanas");

  const campaignResult = await pool.query(
    `SELECT id, name FROM campanas WHERE id = $1 AND supervisor_id = $2 AND status IN ('activa', 'pausada', 'finalizada') LIMIT 1`,
    [campaignId, user.id]
  );
  if (campaignResult.rowCount === 0) notFound();

  const result = await pool.query(
    `SELECT id, participant_name, participant_email, description, file_type, ${columnasDeArchivo()},
            ${columnaDeRespuestas()}, status, submitted_at, rejection_reason, first_pass_by
     FROM aportes
     WHERE campaign_id = $1 AND user_id = $2
     ORDER BY submitted_at DESC`,
    [campaignId, userId]
  );
  if (result.rowCount === 0) notFound();

  const participant = result.rows[0];
  const statusLabel: Record<string, string> = { pendiente: "En revisión", espera_final: "Espera aprobación final", aceptado: "Aceptado", rechazado: "Rechazado" };
  const statusTone = (status: string) => status === "aceptado" ? "ok" : status === "rechazado" ? "danger" : "warn";

  return (
    <div className="mx-auto w-full max-w-5xl">
      <BackLink href={`/supervision/${campaignId}/usuarios`}>Volver a participantes</BackLink>
      <div className="mb-5">
        <p className="font-mono text-11 font-semibold uppercase tracking-[0.12em] text-brand-600">Aportes de participante</p>
        <h1 className="mt-2 break-words text-2xl font-extrabold text-system-900">{participant.participant_name}</h1>
        <p className="mt-1 text-13 text-system-600">Los aportes que esta persona envió a la campaña, con su fecha, su tipo y su estado.</p>
        <p className="mt-1 break-words text-13 text-system-500">{campaignResult.rows[0].name} · {participant.participant_email || "Sin correo"}</p>
      </div>
      <div className="mb-5 rounded-lg border border-system-200 bg-system-100 p-4 text-13 text-system-600">Vista de solo lectura. El archivo de cada aporte no puede verse ni descargarse desde supervisión.</div>
      <ListaPaginada className={estilos.filas}>
        {result.rows.map((contribution) => (
          <TarjetaDeAporte
            key={contribution.id}
            href={`/supervision/${campaignId}/usuarios/${userId}/aportes/${contribution.id}`}
            titulo={`Aporte #${contribution.id}`}
            descripcion={contribution.description || "Sin descripción"}
            estado={<Tag tone={statusTone(String(contribution.status))} className={estilos.etiqueta}>{statusLabel[String(contribution.status)] ?? contribution.status}</Tag>}
            detalles={<>
              <time dateTime={new Date(contribution.submitted_at).toISOString()}>Enviado: {new Date(contribution.submitted_at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</time>
              <span>Tipo: {contribution.file_type}</span>
              <span>Peso: {contribution.file_size_bytes ? formatearTamano(Number(contribution.file_size_bytes)) : "Sin dato"}</span>
            </>}
            accion="Ver datos"
          />
        ))}
      </ListaPaginada>
      <AccionDeSancionDirecta
        campaignId={campaignId}
        userId={userId}
        nombre={participant.participant_name}
        objetivo="participante"
      />
    </div>
  );
}
