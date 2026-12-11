// Pestañas principales de las dos zonas de supervisión.
// Rutas en lib/moderacion/rutas.ts; las pestañas son components/sistema/subtabs.

import Subtabs from "@/components/sistema/subtabs";
import { pestanasDeModeracion, RUTA_CAMPANAS_ABANDONADAS_ROOT, RUTA_HISTORIAL_ROOT, rutasDeModeracion, type ZonaDeModeracion } from "@/lib/moderacion/rutas";
import { contarCampanasParaPestanasRoot } from "@/lib/supervision/root";
import { contarCampanasAbandonadasRoot } from "@/lib/supervision/historial-root";
import { parametrosDeListaRoot, type PestanaDeListaDeSupervision } from "@/lib/supervision/descripcion-de-pestanas";

export default async function PestanasDeModeracion({ zona, totales, vista, conteosDeCampanas }: {
  zona: ZonaDeModeracion;
  totales?: { campanas?: number; reportes?: number };
  vista?: PestanaDeListaDeSupervision | "abandonadas";
  conteosDeCampanas?: Record<PestanaDeListaDeSupervision, number>;
}) {
  const pestanas = pestanasDeModeracion(zona);
  const rutas = rutasDeModeracion(zona);
  if (zona === "supervisar") {
    const [conteos, abandonadas] = await Promise.all([
      conteosDeCampanas ?? contarCampanasParaPestanasRoot().catch(() => undefined),
      contarCampanasAbandonadasRoot().catch(() => undefined),
    ]);
    const hrefDeCampanas = (seccion: PestanaDeListaDeSupervision) => rutas.campanas + parametrosDeListaRoot(seccion);
    const pestanaCampanas = { href: rutas.campanas, etiqueta: "Campañas", cantidad: conteos?.todas, pendientes: { seccion: "supervision", excluirClaves: ["reportes", "sin-supervisores"] } };
    return (
      <>
        <Subtabs
          etiquetaAria="Secciones de supervisión"
          estiloSupervision="principal"
          seguidoDeEstados={Boolean(vista)}
          hrefActivo={vista ? rutas.campanas : undefined}
          pestanas={[
            { href: rutas.dashboard, etiqueta: "Tablero" },
            pestanaCampanas,
            { href: RUTA_HISTORIAL_ROOT, etiqueta: "Historial" },
            { href: rutas.reportes, etiqueta: "Reportes", cantidad: totales?.reportes, pendientes: { claves: ["reportes"] } },
          ]}
        />
        {vista && (
          <Subtabs
            etiquetaAria="Estados de campañas"
            estiloSupervision="estados"
            hrefActivo={vista === "abandonadas" ? RUTA_CAMPANAS_ABANDONADAS_ROOT : hrefDeCampanas(vista)}
            pestanas={[
              { ...pestanaCampanas, etiqueta: "Todas" },
              { href: hrefDeCampanas("pending"), etiqueta: "Por supervisar", cantidad: conteos?.pending, pendientes: { seccion: "supervision", prefijosDeClave: ["supervisar-"] } },
              { href: hrefDeCampanas("supervised"), etiqueta: "Supervisadas", cantidad: conteos?.supervised, pendientes: { seccion: "supervision", prefijosDeClave: ["reasignar-"] } },
              { href: hrefDeCampanas("flagged"), etiqueta: "Reportadas o rechazadas", cantidad: conteos?.flagged },
              { href: hrefDeCampanas("finished"), etiqueta: "Finalizadas", cantidad: conteos?.finished, pendientes: { seccion: "supervision", prefijosDeClave: ["datos-"] } },
              { href: RUTA_CAMPANAS_ABANDONADAS_ROOT, etiqueta: "Abandonadas", cantidad: abandonadas, pendientes: { seccion: "supervision", prefijosDeClave: ["reasignar-"] } },
            ]}
          />
        )}
      </>
    );
  }
  // Marcas rojas con los pendientes del proveedor de cada zona: los de la persona en /supervision y, desde el
  // 2026-12-06, los del SuperUsuario en /supervisar (layout del panel; ahí «reportes» cuenta cada reporte).
  const pestanasConMarcas = pestanas.map((pestana) => ({
    ...pestana,
    cantidad: pestana.href === rutas.campanas ? totales?.campanas : pestana.href === rutas.reportes ? totales?.reportes : undefined,
    pendientes: pestana.href === "/supervision/campanas" ? { seccion: "supervision", excluirClaves: ["reportes"] }
      : pestana.href === "/supervision/reportes" ? { claves: ["reportes"] }
      : undefined,
  }));
  // Tres caben en una fila del teléfono (Subtabs la arma con 3 columnas).
  return <Subtabs pestanas={pestanasConMarcas} etiquetaAria="Secciones de supervisión" unaFilaEnMovil />;
}
