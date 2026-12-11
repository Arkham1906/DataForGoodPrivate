// Pestañas del tablero, las campañas, las bandejas de aportes y el historial del revisor.
// Desde el 2026-12-11, quien ya no tiene el rol de revisor (renunció a su última campaña, se la quitaron o el SuperUsuario
// le retiró el rol) solo ve «Historial»: las demás pestañas dependen de las campañas que revisa ahora.

import Subtabs from "@/components/sistema/subtabs";
import { contarAmonestacionesDelRevisor } from "@/lib/revisiones/amonestaciones";
import { contarBandejasDelRevisor, contarCampanasDelRevisor } from "@/lib/revisiones/aportes";
import { BANDEJAS_DE_REVISION, RUTA_DE_AMONESTACIONES, rutaDeBandejaDeRevision, type BandejaDeRevision } from "@/lib/revisiones/bandejas";
import { exigirUsuario } from "@/lib/session";

export const RUTA_DE_CAMPANAS_DEL_REVISOR = "/revisiones/campanas";
export const RUTA_DEL_HISTORIAL_DE_REVISION = "/revisiones/historial";

export default async function PestanasDelRevisor({ totalDelHistorial }: { totalDelHistorial?: number } = {}) {
  const usuario = await exigirUsuario();
  const historial = { href: RUTA_DEL_HISTORIAL_DE_REVISION, etiqueta: "Historial", cantidad: totalDelHistorial };

  if (!usuario.role.includes("revisor")) {
    return <Subtabs pestanas={[historial]} etiquetaAria="Secciones del revisor de aportes" apariencia="carpeta" />;
  }

  const [campanas, aportes, amonestaciones] = await Promise.allSettled([
    contarCampanasDelRevisor(usuario.id),
    contarBandejasDelRevisor(usuario.id),
    contarAmonestacionesDelRevisor(usuario.id),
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
        historial,
      ]}
      etiquetaAria="Secciones del revisor de aportes"
      apariencia="carpeta"
    />
  );
}
