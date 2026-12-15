// Pantalla /sistema/campanas/abandonadas (2026-12-14; antes /supervisar/abandonadas, del Modo supervisor): la salida
// voluntaria más reciente de cada campaña. Pestaña de Campañas. Dibujo en components/supervision/HistorialDelSuperUsuario.

import type { Metadata } from "next";

import HistorialDelSuperUsuario, { type FiltrosDelHistorialRoot } from "@/components/supervision/HistorialDelSuperUsuario";

export const metadata: Metadata = { title: "Campañas abandonadas" };

export default async function CampanasAbandonadasPage({ searchParams }: { searchParams: Promise<FiltrosDelHistorialRoot> }) {
  return <HistorialDelSuperUsuario filtros={await searchParams} soloAbandonadas />;
}
