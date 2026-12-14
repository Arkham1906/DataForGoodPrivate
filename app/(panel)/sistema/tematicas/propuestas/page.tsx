// Pantalla /sistema/tematicas/propuestas: pestaña «Usuarios» de Temáticas (2026-12-13, a pedido del usuario).
// La dibuja PantallaDeTematicas (las tres pestañas); usa el loading.tsx de /sistema/tematicas.

import type { Metadata } from "next";

import PantallaDeTematicas from "../PantallaDeTematicas";

export const metadata: Metadata = { title: "Temáticas propuestas" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  return <PantallaDeTematicas vista="propuestas" q={q} />;
}
