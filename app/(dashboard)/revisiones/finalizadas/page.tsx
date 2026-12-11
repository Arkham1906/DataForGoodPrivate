// Pantalla /revisiones/finalizadas: campañas finalizadas donde fuiste revisor.
// Solo monta CampaignList.tsx con completed = true.

import CampaignList from "../CampaignList";
import { redirect } from "next/navigation";
import PestanasDelRevisor, { RUTA_DEL_HISTORIAL_DE_REVISION } from "@/components/revisiones/PestanasDelRevisor";
import { exigirUsuario } from "@/lib/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Revisiones finalizadas" };

export default async function RevisionesFinalizadasPage() {
  // Sin el rol (2026-12-11): sus campañas pasadas están en el historial.
  if (!(await exigirUsuario()).role.includes("revisor")) redirect(RUTA_DEL_HISTORIAL_DE_REVISION);
  return <CampaignList completed pestanas={<PestanasDelRevisor />} />;
}
