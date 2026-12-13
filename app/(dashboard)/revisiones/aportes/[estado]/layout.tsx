import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import PestanasDelRevisor, { RUTA_DEL_HISTORIAL_DE_REVISION } from "@/components/revisiones/PestanasDelRevisor";
import { esBandejaDeRevision } from "@/lib/revisiones/bandejas";
import { exigirUsuario } from "@/lib/session";

export default async function Layout({ children, params }: {
  children: ReactNode;
  params: Promise<{ estado: string }>;
}) {
  const { estado } = await params;
  if (!esBandejaDeRevision(estado)) notFound();
  const usuario = await exigirUsuario();
  if (!usuario.role.includes("revisor")) redirect(RUTA_DEL_HISTORIAL_DE_REVISION);

  return (
    <>
      <PestanasDelRevisor bandeja={estado} />
      <h1 className="mb-4 text-2xl font-extrabold text-system-900 max-md:text-xl">Revisión de aportes</h1>
      {children}
    </>
  );
}
