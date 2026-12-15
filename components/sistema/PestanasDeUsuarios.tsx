// Pestañas de la sección Usuarios del panel (2026-11-28): Tablero · Directorio · Tickets · Apelaciones · Sanciones
// (Supervisores y Especialidades pasaron al menú lateral el 2026-12-05) (PESTANAS_USUARIOS de lib/usuarios/dashboard.ts), con el número de tickets y de
// apelaciones por resolver junto a sus pestañas. Por orden del PM todo lo de sanciones vive aquí, en una sola fila:
// el mismo día Sanciones fue una opción del menú lateral con Tickets y Apelaciones como sub-pestañas.
// Desde el 2026-12-06 el número de «Reportes de conducta» (así se llama desde el 2026-12-14; antes «Reportes y apelaciones») sale de los pendientes del panel (ProveedorDePendientes
// del layout), como el del menú lateral; antes contaba aquí con su propia consulta.

import Subtabs from "@/components/sistema/subtabs";
import { PESTANAS_USUARIOS } from "@/lib/usuarios/dashboard";

export default function PestanasDeUsuarios({
  listaEnMovil = false,
  menuInicialMovil = false,
  volverAlMenuEnMovil = true,
}: {
  /** Solo el directorio con ?movil=menu: el menú de Usuarios del teléfono. */
  listaEnMovil?: boolean;
  menuInicialMovil?: boolean;
  volverAlMenuEnMovil?: boolean;
}) {
  const pestanas = PESTANAS_USUARIOS.map((p) =>
    p.href === "/reportes-y-apelaciones"
      ? // Desde el 2026-12-14 también cuenta «reportes» (los de campañas y aportes, que antes estaban en /supervisar).
        { ...p, pendientes: { seccion: ["tickets", "moderacion"] } }
      : p,
  );

  return (
    <>
      <div className="md:hidden">
        <Subtabs
          etiquetaAria="Secciones de usuarios"
          pestanas={pestanas}
          listaEnMovil={listaEnMovil}
          menuInicialMovil={menuInicialMovil}
          volverAlMenuEnMovil={volverAlMenuEnMovil}
        />
      </div>
      <div className="hidden md:block">
        <Subtabs etiquetaAria="Secciones de usuarios" pestanas={pestanas} apariencia="carpeta" />
      </div>
    </>
  );
}
