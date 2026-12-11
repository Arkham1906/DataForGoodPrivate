// Pestañas del tablero, las campañas y las bandejas de aportes del revisor.

import Subtabs from "@/components/sistema/subtabs";
import { contarAmonestacionesDelRevisor } from "@/lib/revisiones/amonestaciones";
import { contarBandejasDelRevisor, contarCampanasDelRevisor } from "@/lib/revisiones/aportes";
import { BANDEJAS_DE_REVISION, RUTA_DE_AMONESTACIONES, rutaDeBandejaDeRevision, type BandejaDeRevision } from "@/lib/revisiones/bandejas";
import { exigirUsuario } from "@/lib/session";

export const RUTA_DE_CAMPANAS_DEL_REVISOR = "/revisiones/campanas";

export default async function PestanasDelRevisor() {
  const { id } = await exigirUsuario();
  const [campanas, aportes, amonestaciones] = await Promise.allSettled([
    contarCampanasDelRevisor(id),
    contarBandejasDelRevisor(id),
    contarAmonestacionesDelRevisor(id),
  ]);

  return (
    <Subtabs
      pestanas={[
        { href: "/revisiones", etiqueta: "Tablero" },
        {
          href: RUTA_DE_CAMPANAS_DEL_REVISOR,
          etiqueta: "Campañas",
          tambienEn: ["/revisiones/finalizadas"],
          cantidad: campanas.status === "fulfilled" ? campanas.value : undefined,
          pendientes: { seccion: "revision" },
        },
        ...(["todos", "por-revisar", "revisados", "rechazados"] as const satisfies readonly BandejaDeRevision[]).map((bandeja) => ({
          href: rutaDeBandejaDeRevision(bandeja),
          etiqueta: BANDEJAS_DE_REVISION[bandeja].titulo,
          cantidad: aportes.status === "fulfilled" ? aportes.value[bandeja] : undefined,
          pendientes: BANDEJAS_DE_REVISION[bandeja].pendientes ? { seccion: "revision" } : undefined,
        })),
        { href: RUTA_DE_AMONESTACIONES, etiqueta: "Amonestaciones", cantidad: amonestaciones.status === "fulfilled" ? amonestaciones.value : undefined },
      ]}
      etiquetaAria="Secciones del revisor de aportes"
      apariencia="carpeta"
    />
  );
}
