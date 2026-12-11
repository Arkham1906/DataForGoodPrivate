// Pestaña única «Historial» de quien dejó de ser supervisor (2026-12-11, a pedido del usuario: que tenga su historial
// igual que el revisor de aportes). Va arriba de /cuenta/historial-supervision y de cada campaña del historial, a las
// que lleva «Supervisión» del menú sin el rol. Con el rol, esas pantallas redirigen a la pestaña «Historial» de
// /supervision/campanas (PestanasDeSupervision).

import Subtabs from "@/components/sistema/subtabs";
import { RUTA_DEL_HISTORIAL_DE_SUPERVISION } from "@/lib/moderacion/rutas";

export default function PestanaDelHistorialSinRol({ total }: { total?: number }) {
  return (
    <Subtabs
      etiquetaAria="Secciones de supervisión"
      apariencia="carpeta"
      hrefActivo={RUTA_DEL_HISTORIAL_DE_SUPERVISION}
      pestanas={[{ href: RUTA_DEL_HISTORIAL_DE_SUPERVISION, etiqueta: "Historial", cantidad: total }]}
    />
  );
}
