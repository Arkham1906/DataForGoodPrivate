// /tickets: desde el 2026-12-05 los reportes de supervisores están junto con las apelaciones en
// /reportes-y-apelaciones (a pedido del usuario). Redirige ahí conservando la búsqueda, el tipo y la vista.
// Server Component; sin cookie, proxy.ts manda a /root y la pantalla de destino exige la sesión raíz.

import { redirect } from "next/navigation";

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; q?: string; tipo?: string }>;
}) {
  const { vista, q, tipo } = await searchParams;
  const params = new URLSearchParams();
  if (vista === "resueltos") params.set("vista", "resueltos");
  if (q) params.set("q", q);
  if (tipo === "sancion" || tipo === "datos_abiertos") params.set("tipo", tipo);
  const consulta = params.toString();
  redirect(consulta ? `/reportes-y-apelaciones?${consulta}` : "/reportes-y-apelaciones");
}
