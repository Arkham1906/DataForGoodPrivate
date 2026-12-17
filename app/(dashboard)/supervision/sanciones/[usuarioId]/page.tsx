// Pantalla /supervision/sanciones/[usuarioId] (2026-10-13): aplicar una sanción; con ?reportes=<clave>
// resuelve los reportes, con ?campanaCreadorId=<id> valida al creador de una campaña asignada.
// Acceso: usuario con rol de supervisor (exigirModerador).
// Contenido y acción en components/moderacion/PantallaDeSancionar.tsx (compartido con la otra zona).

import type { Metadata } from "next";

import PantallaDeSancionar, { tituloDeSancionar } from "@/components/moderacion/PantallaDeSancionar";
import { exigirModerador } from "@/lib/moderacion/moderador";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ usuarioId: string }> }): Promise<Metadata> {
  const { usuarioId } = await params;
  return { title: await tituloDeSancionar(usuarioId) };
}

export default async function SancionarPage({
  params,
  searchParams,
}: {
  params: Promise<{ usuarioId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const moderador = await exigirModerador("supervision");
  const { usuarioId } = await params;
  const consulta = await searchParams;
  const reportes = typeof consulta.reportes === "string" ? consulta.reportes : undefined;
  const campanaId = typeof consulta.campanaId === "string" ? consulta.campanaId : undefined;
  const campanaCreadorId = typeof consulta.campanaCreadorId === "string" ? consulta.campanaCreadorId : undefined;
  const aporteId = typeof consulta.aporteId === "string" ? consulta.aporteId : undefined;
  return (
    <PantallaDeSancionar
      zona="supervision"
      moderador={moderador}
      usuarioId={usuarioId}
      reportes={reportes}
      campanaId={campanaId}
      campanaCreadorId={campanaCreadorId}
      aporteId={aporteId}
    />
  );
}
