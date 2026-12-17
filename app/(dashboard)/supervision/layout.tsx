// Layout de /supervision: exige sesión (exigirUsuario) y rol "supervisor"; si no, a /campanas, o a su historial
// (/cuenta/historial-supervision) si dejó de ser supervisor (2026-12-11, como el revisor de aportes).
// Cada página vuelve a comprobarlo.

import type { Metadata } from "next";
import { tituloDeSeccion } from "@/lib/titulo";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/session";
import { RUTA_DEL_HISTORIAL_DE_SUPERVISION } from "@/lib/moderacion/rutas";
import { tieneHistorialDeSupervision } from "@/lib/supervision/historial";

// Título de la pestaña (WCAG 2.4.2); las páginas de abajo con el suyo lo reemplazan.
export const metadata: Metadata = { title: tituloDeSeccion("Supervisión") };

export default async function SupervisionLayout({ children }: { children: React.ReactNode }) {
  const user = await exigirUsuario();
  if (!user.role.includes("supervisor")) {
    const fueSupervisor = await tieneHistorialDeSupervision(user.id).catch(() => false);
    redirect(fueSupervisor ? RUTA_DEL_HISTORIAL_DE_SUPERVISION : "/campanas");
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl lg:mx-0 lg:max-w-none">
      <div className="mb-4 max-md:mb-3">
        <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl">Supervisión</h1>
        <p className="mt-1 text-13 text-system-600">Tu resumen como supervisor: lo que espera tu dictamen, tus decisiones recientes y cómo van las campañas que supervisas.</p>
      </div>
      {children}
    </div>
  );
}
