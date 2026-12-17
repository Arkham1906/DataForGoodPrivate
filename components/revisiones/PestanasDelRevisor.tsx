// Pestañas del tablero, las campañas, las bandejas de aportes y las amonestaciones del revisor.
// Desde el 2026-12-11, quien ya no tiene el rol de revisor (renunció a su última campaña, se la quitaron o el SuperUsuario
// le retiró el rol) solo ve «Historial»: las demás pestañas dependen de las campañas que revisa ahora.

import Subtabs from "@/components/sistema/subtabs";
import { contarAmonestacionesDelRevisor } from "@/lib/revisiones/amonestaciones";
import { contarBandejasDelRevisor, contarCampanasDelRevisor } from "@/lib/revisiones/aportes";
import { BANDEJAS_DE_REVISION, RUTA_DE_AMONESTACIONES, rutaDeBandejaDeRevision, type BandejaDeRevision } from "@/lib/revisiones/bandejas";
import { exigirUsuario } from "@/lib/session";

export const RUTA_DE_CAMPANAS_DEL_REVISOR = "/revisiones/campanas";
export const RUTA_DEL_HISTORIAL_DE_REVISION = "/revisiones/historial";

export default async function PestanasDelRevisor({ totalDelHistorial, bandeja }: { totalDelHistorial?: number; bandeja?: BandejaDeRevision } = {}) {
  const usuario = await exigirUsuario();
  const historial = { href: RUTA_DEL_HISTORIAL_DE_REVISION, etiqueta: "Historial", cantidad: totalDelHistorial };

  if (!usuario.role.includes("revisor")) {
    return <Subtabs pestanas={[historial]} etiquetaAria="Secciones del revisor de aportes" apariencia="rectangular" />;
  }

  const [campanas, aportes, amonestaciones] = await Promise.allSettled([
    contarCampanasDelRevisor(usuario.id),
    contarBandejasDelRevisor(usuario.id),
    contarAmonestacionesDelRevisor(usuario.id),
  ]);
  const bandejas = ["todos", "por-revisar", "revisados", "rechazados"] as const satisfies readonly BandejaDeRevision[];
  const rutaDeRevision = rutaDeBandejaDeRevision("todos");

  return (
    <>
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
        {
          href: rutaDeRevision,
          etiqueta: "Revisión de aportes",
          unaLinea: true,
          tambienEn: bandejas.map(rutaDeBandejaDeRevision),
          cantidad: aportes.status === "fulfilled" ? aportes.value.todos : undefined,
          pendientes: { seccion: "revision" },
        },
        { href: RUTA_DE_AMONESTACIONES, etiqueta: "Amonestaciones", cantidad: amonestaciones.status === "fulfilled" ? amonestaciones.value : undefined },
      ]}
      etiquetaAria="Secciones del revisor de aportes"
      apariencia="rectangular"
      seguidoDeEstados={bandeja !== undefined}
    />
    {bandeja !== undefined && (
      <Subtabs
        etiquetaAria="Bandejas de revisión de aportes"
        estiloSupervision="estados"
        hrefActivo={rutaDeBandejaDeRevision(bandeja)}
        pestanas={bandejas.map((estado) => ({
          href: rutaDeBandejaDeRevision(estado),
          etiqueta: BANDEJAS_DE_REVISION[estado].titulo,
          cantidad: aportes.status === "fulfilled" ? aportes.value[estado] : undefined,
          pendientes: BANDEJAS_DE_REVISION[estado].pendientes ? { seccion: "revision" } : undefined,
        }))}
      />
    )}
    </>
  );
}
