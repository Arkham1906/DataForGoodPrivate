import type { Metadata } from "next";
import MapaDeAportes from "@/components/gamificacion/MapaDeAportes";
import { obtenerMapaDeAportes } from "@/lib/gamificacion/mapa-de-aportes";
import { exigirUsuario } from "@/lib/session";
import { tituloDeSeccion } from "@/lib/titulo";
import { PestanasEnCalificaciones } from "../PestanasDeMisAportes";

export const metadata: Metadata = { title: tituloDeSeccion("Mapa de aportes") };

export default async function CalificacionesPage({ searchParams }: { searchParams: Promise<{ tematica?: string | string[] }> }) {
  const usuario = await exigirUsuario();
  const { tematica } = await searchParams;
  const tematicaInicial = typeof tematica === "string" ? tematica : undefined;
  const mapa = await obtenerMapaDeAportes(usuario.id);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold text-system-900 max-md:mb-4 max-md:text-xl">Mis aportes</h1>
      <PestanasEnCalificaciones />
      <div className="flex flex-col gap-5 max-md:gap-4">
        {mapa && <MapaDeAportes key={tematicaInicial} datos={mapa} tematicaInicial={tematicaInicial} />}
        {!mapa && (
          <p className="rounded-lg border border-system-200 bg-white p-4 text-sm text-system-600">
            No se pudo cargar tu mapa de aportes.
          </p>
        )}
      </div>
    </div>
  );
}
