// Layout del panel del SuperUsuario: Topbar + Sidebar de components/sistema.
// ActualizacionEnVivo vuelve a leer las pantallas cuando cambia algo en la base (lib/en-vivo.ts).
// Guardia: hasRootSession() (cookie root_session_token); sin sesión raíz → /root.
// Además, cada página llama a exigirSesionRoot() (2026-10-28): no depende solo de este layout.

import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import ActualizacionEnVivo from "@/components/layout/ActualizacionEnVivo";
import RastroDelPanel from "@/components/sistema/RastroDelPanel";
import Sidebar from "@/components/sistema/Sidebar";
import Topbar from "@/components/sistema/Topbar";
import { hasRootSession } from "@/lib/rootSession";
import { ProveedorDePendientes } from "@/components/pendientes/PendientesDelUsuario";
import { tituloDeSeccion } from "@/lib/titulo";
import { pendientesDelMenuParaRoot } from "@/lib/sistema/aviso-del-menu";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: tituloDeSeccion("Panel"),
  robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const sesionValida = await hasRootSession();

  if (!sesionValida) {
    redirect("/root");
  }
  // Una sola consulta (lib/pendientes/del-panel.ts, la fuente de /sistema/pendientes) para el número del botón
  // "Pendientes" de la barra superior (2026-11-24), el recuadro azul del menú (2026-12-06) y, por ProveedorDePendientes,
  // los números del menú lateral y las marcas rojas dentro de cada sección (2026-12-06; antes cada número tenía su consulta).
  const { categorias, tareas, total: pendientes } = await pendientesDelMenuParaRoot();

  return (
    <ProveedorDePendientes tareas={tareas}>
    <div className="min-h-screen bg-system-50">
      <ActualizacionEnVivo />
      {/* Rastro de navegación para "Volver" (2026-11-23): regresa a la pantalla de donde se llegó. */}
      <Suspense fallback={null}>
        <RastroDelPanel />
      </Suspense>
      <Topbar identificador={process.env.ROOT_USER_ID ?? "raíz"} pendientes={pendientes} />
      <div className="dashboard-shell flex min-w-0">
        <Sidebar categorias={categorias} />
        <main id="contenido" className="min-w-0 flex-1">
          <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </div>
    </ProveedorDePendientes>
  );
}
