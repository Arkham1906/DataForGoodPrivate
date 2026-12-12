import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PestanasDelRevisor, { RUTA_DEL_HISTORIAL_DE_REVISION } from "@/components/revisiones/PestanasDelRevisor";
import { listarAportesDelRevisor } from "@/lib/revisiones/aportes";
import { BANDEJAS_DE_REVISION, esBandejaDeRevision } from "@/lib/revisiones/bandejas";
import { exigirUsuario } from "@/lib/session";
import { tituloDeSeccion } from "@/lib/titulo";
import BandejaDeAportes from "./BandejaDeAportes";

type Props = { params: Promise<{ estado: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { estado } = await params;
  if (!esBandejaDeRevision(estado)) notFound();
  return { title: tituloDeSeccion(BANDEJAS_DE_REVISION[estado].titulo) };
}

export default async function AportesDelRevisorPage({ params }: Props) {
  const { estado } = await params;
  if (!esBandejaDeRevision(estado)) notFound();
  const usuario = await exigirUsuario();
  if (!usuario.role.includes("revisor")) redirect(RUTA_DEL_HISTORIAL_DE_REVISION);

  const aportes = await listarAportesDelRevisor(usuario.id, estado).catch((error) => {
    console.error("No se pudieron listar los aportes del revisor", error);
    return null;
  });

  return (
    <>
      <PestanasDelRevisor bandeja={estado} />
      <h1 className="mb-4 text-2xl font-extrabold text-system-900 max-md:text-xl">Revisión de aportes</h1>
      {aportes ? <BandejaDeAportes key={estado} bandeja={estado} aportes={aportes} /> : (
        <p role="alert" className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">No se pudieron cargar los aportes.</p>
      )}
    </>
  );
}
