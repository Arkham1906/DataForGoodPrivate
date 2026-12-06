// /apelaciones: desde el 2026-12-05 las apelaciones están junto con los reportes de supervisores en
// /reportes-y-apelaciones (a pedido del usuario). Redirige ahí con el filtro de apelaciones y conservando la búsqueda y
// la vista (aquí era ?vista=resueltas). Server Component; sin cookie, proxy.ts manda a /root y la pantalla de destino
// exige la sesión raíz.

import { redirect } from "next/navigation";

export default async function ApelacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; q?: string }>;
}) {
  const { vista, q } = await searchParams;
  const params = new URLSearchParams({ tipo: "apelacion" });
  if (vista === "resueltas") params.set("vista", "resueltos");
  if (q) params.set("q", q);
  redirect(`/reportes-y-apelaciones?${params.toString()}`);
}
