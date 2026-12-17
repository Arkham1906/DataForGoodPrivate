"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";

export default function PaginacionEnLaUrl({ pagina, paginas, total, nombre = "resultados" }: {
  pagina: number; paginas: number; total: number; nombre?: string;
}) {
  const ruta = usePathname();
  const router = useRouter();
  const parametros = useSearchParams();
  return <PaginacionDeCampanas pagina={pagina} total={total} totalPaginas={paginas} nombre={nombre} alCambiar={(numero) => {
    const consulta = new URLSearchParams(parametros.toString());
    if (numero > 1) consulta.set("pagina", String(numero));
    else consulta.delete("pagina");
    router.push(consulta.size ? `${ruta}?${consulta}` : ruta);
  }} />;
}
