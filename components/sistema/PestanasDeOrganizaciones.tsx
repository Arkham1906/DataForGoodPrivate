// Pestañas de la sección Organizaciones del panel (2026-11-29): Tablero · Listado (antes "Catálogo") · Por revisar
// (PESTANAS_ORGANIZACIONES de lib/usuarios/dashboard-de-organizaciones.ts), con el número de organizaciones que
// esperan revisión junto a "Por revisar". Desde el 2026-12-06 el número sale de los pendientes del panel
// (ProveedorDePendientes del layout), como el del menú lateral; antes contaba aquí con su propia consulta.

import Subtabs from "@/components/sistema/subtabs";
import { PESTANAS_ORGANIZACIONES, RUTA_POR_REVISAR } from "@/lib/usuarios/dashboard-de-organizaciones";

export default function PestanasDeOrganizaciones() {
  return (
    <Subtabs
      etiquetaAria="Secciones de organizaciones"
      pestanas={PESTANAS_ORGANIZACIONES.map((p) =>
        p.href === RUTA_POR_REVISAR ? { ...p, pendientes: { ruta: RUTA_POR_REVISAR } } : p,
      )}
      apariencia="carpeta"
    />
  );
}
