import type { Metadata } from "next";
import HistorialDelSuperUsuario, { type FiltrosDelHistorialRoot } from "@/components/supervision/HistorialDelSuperUsuario";

export const metadata: Metadata = { title: "Historial de supervisión" };

export default async function HistorialRootPage({ searchParams }: { searchParams: Promise<FiltrosDelHistorialRoot> }) {
  return <HistorialDelSuperUsuario filtros={await searchParams} />;
}
