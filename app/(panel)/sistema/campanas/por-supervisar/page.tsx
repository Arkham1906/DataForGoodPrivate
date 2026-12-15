// Pantalla /sistema/campanas/por-supervisar (2026-12-14, a pedido del usuario: «quitar toda la sección de supervisor y
// que las funciones pasen directamente al SuperUsuario»; antes la pestaña «Por supervisar» de /supervisar, el Modo
// supervisor): las campañas en revisión que esperan al SuperUsuario, libres o que ya tomó él. Abrir una lleva a su
// ficha (/sistema/campanas/[id]), donde se acepta, se rechaza o se asigna a un supervisor. Las que ya tomó otro
// supervisor salen en el Listado (filtro Supervisión). Pestaña de Campañas (PestanasDeCampanas).
// Server Component. Datos: listarCampanasParaRoot() de lib/supervision/root.ts (exige sesión raíz). Lista y filtros
// (en la URL, en el cliente) en lista.tsx.

import type { Metadata } from "next";

import PestanasDeCampanas from "@/components/sistema/PestanasDeCampanas";
import { Encabezado } from "@/components/sistema/ui";
import { exigirSesionRoot, listarCampanasParaRoot } from "@/lib/supervision/root";
import ListaPorSupervisar from "./lista";

export const metadata: Metadata = { title: "Campañas por supervisar" };
export const dynamic = "force-dynamic";

export default async function PorSupervisarPage() {
  await exigirSesionRoot();
  const { pendientes } = await listarCampanasParaRoot();

  return (
    <div>
      <PestanasDeCampanas />
      <Encabezado
        titulo="Por supervisar"
        descripcion="Las campañas que sus creadores enviaron a revisión y que te esperan: las que nadie ha tomado y las que tomaste tú. Abre una para aceptarla, rechazarla o asignarla a un supervisor antes de que se publique. La decisión queda registrada como tomada por el SuperUsuario."
      />
      <ListaPorSupervisar campanas={pendientes} />
    </div>
  );
}
