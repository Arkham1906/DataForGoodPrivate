import type { Metadata } from "next";
import PestanasDeCampanas from "@/components/sistema/PestanasDeCampanas";
import { Encabezado } from "@/components/sistema/ui";
import { cantidadDeAportes } from "@/lib/campanas/paginacion";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { filtrosDelHistorial, type ConsultaDelHistorial } from "@/lib/supervision/filtros-de-historial";
import { listarCampanasAbandonadasRoot } from "@/lib/supervision/historial-root";
import { exigirSesionRoot } from "@/lib/supervision/root";
import ListaDeAbandonadas from "./lista";

export const metadata: Metadata = { title: "Campañas abandonadas" };

export default async function CampanasAbandonadasPage({ searchParams }: {
  searchParams: Promise<ConsultaDelHistorial & { pagina?: string | string[] }>;
}) {
  await exigirSesionRoot();
  const consulta = await searchParams;
  const filtros = filtrosDelHistorial(consulta);
  const porPagina = cantidadDeAportes(consulta.cantidad);
  const listado = await listarCampanasAbandonadasRoot(paginaDeLaUrl(consulta.pagina), porPagina, filtros).catch((error) => {
    console.error("No se pudieron cargar las campañas abandonadas del SuperUsuario", error);
    return null;
  });

  return (
    <div>
      <PestanasDeCampanas />
      <Encabezado
        titulo="Campañas abandonadas"
        descripcion="Consulta la salida voluntaria más reciente de cada campaña y quién la supervisa ahora."
      />
      {listado ? <ListaDeAbandonadas listado={listado} filtros={filtros} porPagina={porPagina} /> : (
        <p role="alert" className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">
          No se pudieron cargar las campañas abandonadas.
        </p>
      )}
    </div>
  );
}
