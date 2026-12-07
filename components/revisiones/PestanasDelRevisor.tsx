// Pestañas del tablero, las campañas y las bandejas de aportes del revisor.

import Subtabs from "@/components/sistema/subtabs";
import { BANDEJAS_DE_REVISION, RUTA_DE_AMONESTACIONES, rutaDeBandejaDeRevision, type BandejaDeRevision } from "@/lib/revisiones/bandejas";

export const RUTA_DE_CAMPANAS_DEL_REVISOR = "/revisiones/campanas";

export default function PestanasDelRevisor() {
  return (
    <Subtabs
      pestanas={[
        { href: "/revisiones", etiqueta: "Tablero" },
        { href: RUTA_DE_CAMPANAS_DEL_REVISOR, etiqueta: "Campañas", tambienEn: ["/revisiones/finalizadas"] },
        ...(["todos", "por-revisar", "revisados", "rechazados"] as const satisfies readonly BandejaDeRevision[]).map((bandeja) => ({
          href: rutaDeBandejaDeRevision(bandeja),
          etiqueta: BANDEJAS_DE_REVISION[bandeja].titulo,
          pendientes: bandeja === "por-revisar" ? { seccion: "revision" } : undefined,
        })),
        { href: RUTA_DE_AMONESTACIONES, etiqueta: "Amonestaciones" },
      ]}
      etiquetaAria="Secciones del revisor de aportes"
      distribuidasEnMovil
    />
  );
}
