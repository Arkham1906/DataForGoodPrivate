// Pantalla /supervisar: el SuperUsuario como supervisor (equivalente de /supervision con sesión raíz).
// Server Component. Datos: listarCampanasParaRoot() de lib/supervision/root.ts (exige sesión raíz).
// "Supervisadas", "Finalizadas" e incidencias muestran las de todos los supervisores, no solo las suyas (2026-10-15).
// Esta es "Campañas" y sus vistas por estado. /supervisar/dashboard es lo que abre el menú lateral.

import type { Metadata } from "next";
import { listarCampanasParaRoot } from "@/lib/supervision/root";
import PestanasDeModeracion from "@/components/moderacion/PestanasDeModeracion";
import PestanasDeSupervision from "./pestanas";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { estaTerminada } from "@/lib/campanas/terminada";
import { pestanaDeListaRoot } from "@/lib/supervision/descripcion-de-pestanas";

export const metadata: Metadata = { title: "Modo supervisor" };

// La página lee la pestaña de la URL. La lista guarda los filtros y la página de resultados.
export default async function SupervisarPage({ searchParams }: { searchParams: Promise<{ pestana?: string | string[] }> }) {
  await exigirSesionRoot();
  const [{ pendientes, supervisadas }, consulta] = await Promise.all([listarCampanasParaRoot(), searchParams]);
  const valor = Array.isArray(consulta.pestana) ? consulta.pestana[0] : consulta.pestana;
  const vista = pestanaDeListaRoot(valor ?? null);
  const listas = {
    todas: [...new Map([...pendientes, ...supervisadas].map((c) => [c.id, c])).values()].sort((a, b) => Number(b.id) - Number(a.id)),
    pending: pendientes,
    supervised: supervisadas.filter(({ status }) => status === "activa" || status === "aceptada" || status === "pausada"),
    finished: supervisadas.filter(({ status }) => estaTerminada(status)),
    flagged: supervisadas.filter((c) => c.latestSupervisionAction === "reportada" || c.status === "rechazada"),
  };
  const conteosDeCampanas = {
    todas: listas.todas.length,
    pending: listas.pending.length,
    supervised: listas.supervised.length,
    finished: listas.finished.length,
    flagged: listas.flagged.length,
  };

  return (
    <div className="mx-auto max-w-4xl lg:mx-0 lg:max-w-none">
      <PestanasDeModeracion zona="supervisar" vista={vista} conteosDeCampanas={conteosDeCampanas} />
      <PestanasDeSupervision listas={listas} vista={vista} />
    </div>
  );
}
