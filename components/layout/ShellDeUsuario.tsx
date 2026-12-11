// Estructura de la zona de usuario con sesión: TopBar + SidebarNav + VigilanteDeSesion +
// ActualizacionEnVivo + DetectorDeUbicacion (zona por GPS) + Celebraciones (rango, medalla y racha, 2026-11-16) + <main id="contenido">.
// Si la cuenta aún no tiene enfoque, sale la ventana para elegirlo (RF-GAM-115) en lugar de las celebraciones; si lo
// tiene, las celebraciones lo reciben para sus textos (RF-GAM-119). La usan el layout de (dashboard) y las pantallas
// públicas que, si hay sesión, deben verse igual que el resto de la app (hoy ninguna: /leaderboard pasó a /progreso/leaderboard el 2026-11-09).
// Server Component: no valida la sesión, recibe el usuario ya validado por quien lo llama.
// Calcula los conteos de pendientes, el potenciador activo (lib/gamificacion/inventario.ts) y la semana de bienvenida
// (lib/gamificacion/bienvenida.ts, 2026-12-05): se actualizan con cada router.refresh de
// ActualizacionEnVivo.

import type { ReactNode } from "react";
import type { SessionUser } from "@/lib/session";
import { contarPendientesParaUsuario } from "@/lib/usuarios/aviso-del-menu";
import { obtenerPotenciadores } from "@/lib/gamificacion/inventario";
import { obtenerSemanaDeBienvenida } from "@/lib/gamificacion/bienvenida";
import { enfoqueParaElPanel } from "@/lib/gamificacion/enfoque";
import TopBar from "@/components/layout/TopBar";
import SidebarNav from "@/components/layout/SidebarNav";
import VigilanteDeSesion from "@/components/layout/VigilanteDeSesion";
import ActualizacionEnVivo from "@/components/layout/ActualizacionEnVivo";
import DetectorDeUbicacion from "@/components/layout/DetectorDeUbicacion";
import Celebraciones from "@/components/gamificacion/celebraciones/Celebraciones";
import BurbujaDelPotenciador from "@/components/gamificacion/BurbujaDelPotenciador";
import VentanaDeEnfoque from "@/components/gamificacion/enfoque/VentanaDeEnfoque";
import ChipDelReto from "@/components/gamificacion/reto/ChipDelReto";
import PanelDePruebas from "@/components/gamificacion/PanelDePruebas";
import { medallasParaPruebas, pruebasHabilitadas } from "@/lib/gamificacion/pruebas";
import { ProveedorDePendientes } from "@/components/pendientes/PendientesDelUsuario";
import { fueRevisorDeAportes } from "@/lib/revisiones/historial";
import { tieneHistorialDeSupervision } from "@/lib/supervision/historial";

export default async function ShellDeUsuario({ usuario, children }: { usuario: SessionUser; children: ReactNode }) {
  // Ambos controles de pendientes se alimentan de la misma consulta.
  const [pendientes, potenciadores, enfoque, bienvenida, conHistorialDeRevision, conHistorialDeSupervision] = await Promise.all([
    contarPendientesParaUsuario(usuario),
    obtenerPotenciadores(usuario.id),
    enfoqueParaElPanel(usuario.id),
    obtenerSemanaDeBienvenida(usuario.id),
    // Quien dejó de ser revisor conserva «Revisor de aportes» en el menú para ver su historial (2026-12-11).
    usuario.role.includes("revisor") ? false : fueRevisorDeAportes(usuario.id).catch(() => false),
    // Lo mismo con «Supervisión» para quien dejó de ser supervisor (2026-12-11).
    usuario.role.includes("supervisor") ? false : tieneHistorialDeSupervision(usuario.id).catch(() => false),
  ]);
  // Panel de pruebas (2026-12-05): solo con PRUEBAS_DE_GAMIFICACION=1.
  const medallasDePrueba = pruebasHabilitadas() ? await medallasParaPruebas().catch(() => []) : null;
  return (
    <ProveedorDePendientes tareas={pendientes.tareas}>
      <div className="min-h-screen w-full max-w-full overflow-x-clip bg-system-50">
        <VigilanteDeSesion />
        <ActualizacionEnVivo />
        <DetectorDeUbicacion />
        {enfoque.opciones ? <VentanaDeEnfoque opciones={enfoque.opciones} /> : <Celebraciones enfoque={enfoque.clave} usuarioId={String(usuario.id)} />}
        <TopBar usuario={usuario} pendientes={pendientes.total} />
        <div className="dashboard-shell flex w-full min-w-0 max-w-full overflow-x-clip">
          <SidebarNav
            usuario={usuario}
            pendientes={pendientes.categorias}
            potenciadores={potenciadores}
            bienvenida={bienvenida}
            conHistorialDeRevision={conHistorialDeRevision}
            conHistorialDeSupervision={conHistorialDeSupervision}
          />
          <main id="contenido" className="w-full min-w-0 max-w-full flex-1 overflow-x-clip">
            <div className="dashboard-content mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
              {children}
            </div>
          </main>
          {/* En teléfono el potenciador va en una burbuja que se puede mover (2026-11-23). */}
          <BurbujaDelPotenciador potenciadores={potenciadores} />
          <ChipDelReto />
          {medallasDePrueba && <PanelDePruebas medallas={medallasDePrueba} />}
        </div>
      </div>
    </ProveedorDePendientes>
  );
}
