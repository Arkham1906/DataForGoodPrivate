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
      {children}
    </>
  );
}
