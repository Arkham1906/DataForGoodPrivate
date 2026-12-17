// Título de la pestaña de esta pantalla (WCAG 2.4.2). La página es cliente y no puede declararlo.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tituloDeSeccion } from "@/lib/titulo";

export const metadata: Metadata = { title: tituloDeSeccion("Mis aportes en una campaña") };

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ campanaId: string }> }) {
  const { campanaId } = await params;
  if (!/^[1-9]\d*$/.test(campanaId)) notFound();
  return children;
}
