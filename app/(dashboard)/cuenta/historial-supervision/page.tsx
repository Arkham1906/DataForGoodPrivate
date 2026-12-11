import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import HistorialDeSupervision from "@/components/supervision/HistorialDeSupervision";
import { CAMPANAS_POR_PAGINA } from "@/lib/campanas/paginacion";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { rutaDelHistorialDeSupervision } from "@/lib/moderacion/rutas";
import { exigirUsuario } from "@/lib/session";
import { listarHistorialDeSupervision } from "@/lib/supervision/historial";
import { filtroDelHistorial } from "@/lib/supervision/filtros-de-historial";

export const metadata: Metadata = { title: "Historial de supervisión" };

export default async function HistorialDeSupervisionPage({ searchParams }: {
  searchParams: Promise<{ pagina?: string | string[]; filtro?: string | string[] }>;
}) {
  const usuario = await exigirUsuario();
  const consulta = await searchParams;
  const pagina = paginaDeLaUrl(consulta.pagina);
  const filtro = filtroDelHistorial(consulta.filtro);
  if (usuario.role.includes("supervisor")) redirect(rutaDelHistorialDeSupervision(pagina, true, filtro));
  const historial = await listarHistorialDeSupervision(usuario, pagina, CAMPANAS_POR_PAGINA, filtro).catch((error) => {
    console.error("No se pudo cargar el historial de supervisión", error);
    return null;
  });

  return (
    <div className="mx-auto max-w-4xl lg:mx-0 lg:max-w-none">
      <Link href="/cuenta" className="mb-5 inline-block text-sm font-semibold text-brand-700 hover:underline">← Volver a Cuenta</Link>
      <HistorialDeSupervision historial={historial} filtro={filtro} />
    </div>
  );
}
