// Pantalla /revisiones/campanas (2026-11-13, a pedido del usuario): la pestaña "Campañas" del revisor de aportes,
// con las campañas en curso donde es revisor aceptado (CampaignList.tsx). Hasta ese día era /revisiones, que ahora
// es el dashboard. Las finalizadas siguen en /revisiones/finalizadas, dentro de la misma pestaña.
// La ficha de cada campaña es /revisiones/campanas/[campaignId].
// Acceso: sesión de usuario (exigirUsuario); el permiso por campaña lo revisa GET /api/revisiones.

import type { Metadata } from "next";
import CampaignList from "../CampaignList";
import { redirect } from "next/navigation";
import PestanasDelRevisor, { RUTA_DEL_HISTORIAL_DE_REVISION } from "@/components/revisiones/PestanasDelRevisor";
import { exigirUsuario } from "@/lib/session";

export const metadata: Metadata = { title: "Campañas · Revisiones" };

export default async function CampanasDelRevisorPage() {
  const usuario = await exigirUsuario();
  // Sin el rol (2026-12-11) ya no revisa ninguna campaña: solo le queda su historial.
  if (!usuario.role.includes("revisor")) redirect(RUTA_DEL_HISTORIAL_DE_REVISION);
  return <CampaignList pestanas={<PestanasDelRevisor />} />;
}
