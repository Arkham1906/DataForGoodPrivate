import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/session";
import ListaDeMisAportes from "./ListaDeMisAportes";

export default async function MisAportesPage({ searchParams }: { searchParams: Promise<{ tematica?: string | string[] }> }) {
  await exigirUsuario();
  const { tematica } = await searchParams;
  if (typeof tematica === "string" && tematica !== "") {
    redirect(`/mis-aportes/calificaciones?tematica=${encodeURIComponent(tematica)}#mapa-de-aportes`);
  }
  return <ListaDeMisAportes />;
}
