import { redirect } from "next/navigation";

import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { parametrosDeListaRoot, pestanaDeListaRoot } from "@/lib/supervision/descripcion-de-pestanas";

export default async function CampanasSupervisadasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const consulta = await searchParams;
  const filtros = new URLSearchParams();
  for (const [clave, valor] of Object.entries(consulta)) {
    if (typeof valor === "string") filtros.set(clave, valor);
  }
  redirect(`/supervisar${parametrosDeListaRoot(pestanaDeListaRoot(filtros.get("pestana")), paginaDeLaUrl(filtros.get("pagina")), filtros)}`);
}
