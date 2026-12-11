import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PestanaDelHistorialSinRol from "@/components/supervision/PestanaDelHistorialSinRol";
import RegistroDeSupervision from "@/components/supervision/RegistroDeSupervision";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { rutaDeCampanaDelHistorial, rutaDelHistorialDeSupervision } from "@/lib/moderacion/rutas";
import { exigirUsuario } from "@/lib/session";
import { obtenerRegistroHistoricoDeSupervision } from "@/lib/supervision/historial";
import { filtrosDelHistorial, type ConsultaDelHistorial } from "@/lib/supervision/filtros-de-historial";

export const metadata: Metadata = { title: "Campaña · Historial de supervisión" };

export default async function CampanaDelHistorialPage({ params, searchParams }: {
  params: Promise<{ campaignId: string }>;
  searchParams: Promise<ConsultaDelHistorial & { pagina?: string | string[] }>;
}) {
  const [{ campaignId }, consulta, usuario] = await Promise.all([params, searchParams, exigirUsuario()]);
  if (!/^\d{1,10}$/.test(campaignId)) notFound();
  const registro = await obtenerRegistroHistoricoDeSupervision(usuario.id, campaignId);
  if (!registro) notFound();

  const pagina = paginaDeLaUrl(consulta.pagina);
  const filtros = filtrosDelHistorial(consulta);
  if (usuario.role.includes("supervisor")) redirect(rutaDeCampanaDelHistorial(campaignId, pagina, true, filtros));

  return (
    <div className="mx-auto max-w-4xl lg:mx-0 lg:max-w-none">
      <PestanaDelHistorialSinRol />
      <Link href={rutaDelHistorialDeSupervision(pagina, false, filtros)} className="mb-5 inline-block text-sm font-semibold text-brand-700 hover:underline">← Volver al historial</Link>
      <RegistroDeSupervision registro={registro} />
      {registro.publica && <Link href={`/campanas/${campaignId}`} className="text-sm font-semibold text-brand-700 hover:underline">Ver campaña</Link>}
    </div>
  );
}
