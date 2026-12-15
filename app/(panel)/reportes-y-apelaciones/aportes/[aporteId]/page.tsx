// Pantalla /reportes-y-apelaciones/aportes/[aporteId] (2026-12-14; antes /supervisar/reportes/aportes/[aporteId], del
// Modo supervisor): un aporte reportado, en solo lectura, con «Elegir sanción» y «Descartar». Se abre desde los reportes
// de campañas y aportes de Reportes de conducta. Dibujo y acceso (sesión raíz) en DetalleDeAporteReportado.

import type { Metadata } from "next";
import DetalleDeAporteReportado from "@/components/moderacion/DetalleDeAporteReportado";

export const metadata: Metadata = { title: "Revisar aporte reportado" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ aporteId: string }> }) {
  const { aporteId } = await params;
  return <DetalleDeAporteReportado zona="supervisar" aporteId={aporteId} />;
}
