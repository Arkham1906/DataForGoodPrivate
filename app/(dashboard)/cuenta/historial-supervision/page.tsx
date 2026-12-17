import type { Metadata } from "next";
import { redirect } from "next/navigation";
import HistorialDeSupervision from "@/components/supervision/HistorialDeSupervision";
import PestanaDelHistorialSinRol from "@/components/supervision/PestanaDelHistorialSinRol";
import { cantidadDeAportes } from "@/lib/campanas/paginacion";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { rutaDelHistorialDeSupervision } from "@/lib/moderacion/rutas";
import { exigirUsuario } from "@/lib/session";
import { listarHistorialDeSupervision } from "@/lib/supervision/historial";
import { filtrosDelHistorial, type ConsultaDelHistorial } from "@/lib/supervision/filtros-de-historial";

export const metadata: Metadata = { title: "Historial de supervisión" };

export default async function HistorialDeSupervisionPage({ searchParams }: {
  searchParams: Promise<ConsultaDelHistorial & { pagina?: string | string[] }>;
}) {
  const usuario = await exigirUsuario();
  const consulta = await searchParams;
  const pagina = paginaDeLaUrl(consulta.pagina);
  const filtros = filtrosDelHistorial(consulta);
  if (usuario.role.includes("supervisor")) redirect(rutaDelHistorialDeSupervision(pagina, true, filtros));
  const historial = await listarHistorialDeSupervision(usuario, pagina, cantidadDeAportes(consulta.cantidad), filtros).catch((error) => {
    console.error("No se pudo cargar el historial de supervisión", error);
    return null;
  });

  return (
    <div className="mx-auto max-w-4xl lg:mx-0 lg:max-w-none">
      {/* Desde el 2026-12-11 se llega desde «Supervisión» del menú (antes, solo desde Cuenta): lleva su pestaña, como el revisor. */}
      <PestanaDelHistorialSinRol total={historial?.total} />
      <HistorialDeSupervision historial={historial} filtros={filtros} sinRol />
    </div>
  );
}
