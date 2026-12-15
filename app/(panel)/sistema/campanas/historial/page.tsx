// Pantalla /sistema/campanas/historial (2026-12-14; antes /supervisar/historial, del Modo supervisor): movimientos de
// supervisión de todas las campañas. Pestaña de Campañas. Dibujo en components/supervision/HistorialDelSuperUsuario.

import type { Metadata } from "next";

import HistorialDelSuperUsuario, { type FiltrosDelHistorialRoot } from "@/components/supervision/HistorialDelSuperUsuario";

export const metadata: Metadata = { title: "Historial de supervisión" };

export default async function HistorialRootPage({ searchParams }: { searchParams: Promise<FiltrosDelHistorialRoot> }) {
  return <HistorialDelSuperUsuario filtros={await searchParams} />;
}
