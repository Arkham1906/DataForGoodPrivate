import ErrorDeAmonestaciones from "@/components/moderacion/ErrorDeAmonestaciones";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PestanasDelRevisor, { RUTA_DEL_HISTORIAL_DE_REVISION } from "@/components/revisiones/PestanasDelRevisor";
import BandejaDeAmonestaciones from "@/components/moderacion/BandejaDeAmonestaciones";
import { listarAmonestacionesDelRevisor } from "@/lib/revisiones/amonestaciones";
import { resultadoComunicable } from "@/lib/reportes/presentacion";
import type { RegistroEnviado } from "@/lib/reportes/enviados";
import { exigirUsuario } from "@/lib/session";

export const metadata: Metadata = { title: "Amonestaciones" };
export default async function AmonestacionesPage() {
  const usuario = await exigirUsuario();
  if (!usuario.role.includes("revisor")) redirect(RUTA_DEL_HISTORIAL_DE_REVISION);
  const historial = await listarAmonestacionesDelRevisor(usuario.id).catch((error) => {
    console.error("No se pudo cargar el historial de amonestaciones", error);
    return null;
  });
  const enviados: RegistroEnviado[] = (historial ?? []).map((r) => ({
    id: `${r.tipo}-${r.id}`, tipo: r.tipo, titulo: r.aporte_id === null ? "Aporte eliminado" : `Aporte #${r.aporte_id}`,
    campana: r.campana ?? "Campaña no disponible", motivo: r.motivo, descripcion: r.descripcion,
    fecha: r.fecha.toISOString(), actualizacion: r.resuelto_en?.toISOString() ?? null,
    estado: r.tipo === "marca" ? "registrado" : r.estado !== "pendiente" ? "resuelto" : r.en_ticket ? "esperando" : "pendiente",
    responsable: r.tipo === "marca" ? "Registrada por ti" : r.responsable,
    resultado: resultadoComunicable(r.estado), href: r.puede_abrir ? `/revisiones/${r.aporte_id}?bandeja=amonestaciones` : null,
  }));
  return <><PestanasDelRevisor />{historial ? <BandejaDeAmonestaciones rol="revisor" enviados={enviados} /> : <ErrorDeAmonestaciones />}</>;
}
