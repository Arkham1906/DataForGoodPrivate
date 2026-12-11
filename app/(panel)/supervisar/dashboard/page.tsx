// Pantalla /supervisar/dashboard: la pestaña "Dashboard" del SuperUsuario en modo supervisor (2026-11-26, a pedido
// del usuario: "lo mismo que se ve en el supervisor de usuario común"). Es lo primero que abre "Modo supervisor" del
// menú; arriba están las pestañas de supervisión (PestanasDeModeracion) y el mismo dashboard
// de /supervision (components/supervision/DashboardDelSupervisor), armado con obtenerDashboardDelSupervisor({ tipo:
// "root" }) de lib/supervision/dashboard.ts: lo que espera su dictamen, sus dictámenes y las campañas que supervisa él.
// Si falla, un aviso con el enlace a la pestaña Campañas (/supervisar, que sigue siendo la lista).
// Acceso: sesión raíz (exigirSesionRoot, además del layout de (panel)).

import type { Metadata } from "next";
import Link from "next/link";
import PestanasDeModeracion from "@/components/moderacion/PestanasDeModeracion";
import DashboardDelSupervisor from "@/components/supervision/DashboardDelSupervisor";
import BotonDescargarTablero from "@/components/supervision/BotonDescargarTablero";
import { rutasDeModeracion } from "@/lib/moderacion/rutas";
import { obtenerDashboardDelSupervisor } from "@/lib/supervision/dashboard";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { periodoDesde } from "@/lib/periodo";

export const metadata: Metadata = { title: "Tablero de supervisión" };

// ?periodo= o ?desde=&hasta=: el periodo de la gráfica "Tus dictámenes" (lib/periodo.ts), como en /supervision.
export default async function SupervisarDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; desde?: string; hasta?: string }>;
}) {
  await exigirSesionRoot();
  const periodo = periodoDesde(await searchParams, "mes");
  const datos = await obtenerDashboardDelSupervisor({ tipo: "root" }, periodo);

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl overflow-x-clip touch-pan-y lg:mx-0 lg:max-w-none lg:touch-auto">
      <PestanasDeModeracion zona="supervisar" />
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          {/* h1 con aspecto de etiqueta, como en la pestaña Campañas (WCAG 1.3.1). */}
          <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-600">
            Supervisión · SuperUsuario
          </h1>
          <p className="mt-1 text-[13px] text-system-600">
            Tu resumen como supervisor: lo que espera tu dictamen, tus decisiones recientes y cómo van las campañas que
            supervisas.
          </p>
        </div>
        {datos && <BotonDescargarTablero datos={datos} periodo={periodo} zona="supervisar" />}
      </div>
      {datos ? (
        <DashboardDelSupervisor datos={datos} periodo={periodo} zona="supervisar" />
      ) : (
        <p className="rounded-lg border border-system-200 bg-white p-5 text-[13px] text-system-600">
          No se pudo cargar tu resumen. Las campañas siguen en la pestaña{" "}
          <Link href={rutasDeModeracion("supervisar").campanas} className="font-semibold text-brand-700 underline">
            Campañas
          </Link>
          .
        </p>
      )}
    </div>
  );
}
