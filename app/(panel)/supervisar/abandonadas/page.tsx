import type { Metadata } from "next";
import HistorialDelSuperUsuario, { type FiltrosDelHistorialRoot } from "@/components/supervision/HistorialDelSuperUsuario";

export const metadata: Metadata = { title: "Campañas abandonadas" };

export default async function CampanasAbandonadasPage({ searchParams }: { searchParams: Promise<FiltrosDelHistorialRoot> }) {
  return <HistorialDelSuperUsuario filtros={await searchParams} soloAbandonadas />;
}
