import ErrorDeAmonestaciones from "@/components/moderacion/ErrorDeAmonestaciones";
import type { Metadata } from "next";
import { exigirModerador } from "@/lib/moderacion/moderador";
import PestanasDeSupervision from "@/components/supervision/PestanasDeSupervision";
import BandejaDeAmonestaciones from "@/components/moderacion/BandejaDeAmonestaciones";
import { casosDeReportes } from "@/components/moderacion/PantallaDeReportes";
import type { GrupoParaLista } from "@/components/moderacion/ListaDeReportes";
import { enviadosDelSupervisor } from "@/lib/reportes/enviados";

export const metadata: Metadata = { title: "Amonestaciones" };
export const dynamic = "force-dynamic";

export default async function ReportesPage() {
  const moderador = await exigirModerador("supervision");
  if (moderador.tipo !== "usuario") return null;
  let datos = null;
  try {
    const [pendientes, resueltos, enviados] = await Promise.all([
      casosDeReportes("supervision", moderador, undefined),
      casosDeReportes("supervision", moderador, "resueltos"),
      enviadosDelSupervisor(moderador.usuarioId),
    ]);
    const grupos = new Map<string, GrupoParaLista>();
    for (const grupo of [...pendientes.casos, ...resueltos.casos]) {
      const previo = grupos.get(grupo.clave);
      grupos.set(grupo.clave, previo ? { ...previo, reportes: [...previo.reportes, ...grupo.reportes], enTicket: previo.enTicket || grupo.enTicket } : grupo);
    }
    datos = { recibidas: [...grupos.values()], enviados };
  } catch (error) { console.error("No se pudieron cargar las amonestaciones", error); }
  return <>
    <PestanasDeSupervision />
    {datos ? <BandejaDeAmonestaciones rol="supervisor" {...datos} /> : <ErrorDeAmonestaciones />}
  </>;
}
