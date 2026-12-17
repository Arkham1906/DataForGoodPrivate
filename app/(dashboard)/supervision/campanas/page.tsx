// Pantalla /supervision/campanas (2026-11-13, a pedido del usuario): la pestaña "Campañas" del supervisor, con las
// listas para trabajar (Por supervisar, supervisadas, reportadas o rechazadas y finalizadas; ListaDeSupervision.tsx,
// cliente). Hasta ese día estaban en /supervision, que ahora es el dashboard, y esta ruta era una lista aparte de
// las campañas supervisadas (la misma información que la categoría "Campañas supervisadas"), que se quitó.
// Acceso: el layout de /supervision exige sesión y rol "supervisor"; las APIs que lee lo vuelven a comprobar.

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import HistorialDeSupervision from "@/components/supervision/HistorialDeSupervision";
import BotonDejarSupervision from "@/components/supervision/BotonDejarSupervision";
import PestanasDeSupervision from "@/components/supervision/PestanasDeSupervision";
import { cantidadDeAportes } from "@/lib/campanas/paginacion";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { PESTANA_ABANDONADAS_DE_SUPERVISION, PESTANA_HISTORIAL_DE_SUPERVISION, rutaDelHistorialDeSupervision } from "@/lib/moderacion/rutas";
import { exigirUsuario } from "@/lib/session";
import { listarHistorialDeSupervision } from "@/lib/supervision/historial";
import { filtrosDelHistorial, type ConsultaDelHistorial } from "@/lib/supervision/filtros-de-historial";
import ListaDeSupervision from "../ListaDeSupervision";

export const metadata: Metadata = { title: "Campañas · Supervisión" };

export default async function CampanasDeSupervisionPage({ searchParams }: {
  searchParams: Promise<ConsultaDelHistorial & { estado?: string | string[]; pagina?: string | string[] }>;
}) {
  const { estado: estadoEntrada, pagina, ...consulta } = await searchParams;
  const estado = typeof estadoEntrada === "string" ? estadoEntrada : estadoEntrada?.[0] ?? null;
  const usuario = await exigirUsuario();
  if (!usuario.role.includes("supervisor")) redirect("/campanas");

  if (estado === PESTANA_HISTORIAL_DE_SUPERVISION) {
    redirect(rutaDelHistorialDeSupervision(paginaDeLaUrl(pagina), true, filtrosDelHistorial(consulta), true));
  }

  if (estado === PESTANA_ABANDONADAS_DE_SUPERVISION) {
    const filtros = { ...filtrosDelHistorial(consulta), filtro: "dejadas" as const };
    const historial = await listarHistorialDeSupervision(usuario, paginaDeLaUrl(pagina), cantidadDeAportes(consulta.cantidad), filtros, true).catch((error) => {
      console.error("No se pudieron cargar las campañas abandonadas", error);
      return null;
    });

    return (
      <div className="mx-auto max-w-4xl lg:mx-0 lg:max-w-none">
        <PestanasDeSupervision estado={estado} totalAbandonadas={historial?.total} />
        <div className="mb-4">
          <BotonDejarSupervision />
        </div>
        <HistorialDeSupervision historial={historial} filtros={filtros} enCampanas soloAbandonadas />
      </div>
    );
  }

  return <ListaDeSupervision pestanas={<PestanasDeSupervision estado={estado} />} />;
}
