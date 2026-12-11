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

  return children;
}
