// Pestañas de la sección Campañas del panel (2026-12-14, a pedido del usuario: «quitar toda la sección de supervisor y
// que las funciones pasen directamente al SuperUsuario»): Tablero · Listado · Por supervisar · Abandonadas · Historial.
// Las tres últimas eran del «Modo supervisor» (/supervisar), que ya no existe; «Supervisadas», «Reportadas o
// rechazadas» y «Finalizadas» son filtros del Listado. Cada una lleva su número y la marca roja de sus pendientes.
// Server Component: cuenta con sesión raíz (exigirSesionRoot dentro de las consultas).

import Subtabs, { type Pestana } from "@/components/sistema/subtabs";
import { RUTA_CAMPANAS_ABANDONADAS_ROOT, RUTA_HISTORIAL_ROOT, RUTA_POR_SUPERVISAR_ROOT } from "@/lib/moderacion/rutas";
import { contarCampanasAbandonadasRoot } from "@/lib/supervision/historial-root";
import { contarCampanasEnCustodiaRoot, contarCampanasParaPestanasRoot } from "@/lib/supervision/root";

export default async function PestanasDeCampanas({ hrefActivo }: { hrefActivo?: string }) {
  const [conteos, abandonadas, enCustodia] = await Promise.all([
    contarCampanasParaPestanasRoot().catch(() => undefined),
    contarCampanasAbandonadasRoot().catch(() => undefined),
    contarCampanasEnCustodiaRoot().catch(() => undefined),
  ]);
  const pestanas: Pestana[] = [
    { href: "/sistema/campanas/dashboard", etiqueta: "Tablero" },
    // Las campañas finalizadas con datos abiertos por decidir se marcan aquí (filtro «Datos por decidir»).
    { href: "/sistema/campanas", etiqueta: "Listado", pendientes: { seccion: "supervision", prefijosDeClave: ["datos-"] } },
    {
      href: RUTA_POR_SUPERVISAR_ROOT,
      etiqueta: "Por supervisar",
      cantidad: conteos?.pending,
      pendientes: { seccion: "supervision", prefijosDeClave: ["supervisar-"] },
    },
    { href: "/sistema/campanas/en-custodia", etiqueta: "En custodia", cantidad: enCustodia },
    {
      href: RUTA_CAMPANAS_ABANDONADAS_ROOT,
      etiqueta: "Abandonadas",
      cantidad: abandonadas,
      pendientes: { seccion: "supervision", prefijosDeClave: ["reasignar-"] },
    },
    { href: RUTA_HISTORIAL_ROOT, etiqueta: "Historial" },
  ];
  return <Subtabs pestanas={pestanas} etiquetaAria="Secciones de campañas" apariencia="carpeta" hrefActivo={hrefActivo} />;
}
