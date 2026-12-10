import { redirect } from "next/navigation";
import PestanasDeModeracion from "@/components/moderacion/PestanasDeModeracion";
import { contarReportesVisiblesDelSupervisor } from "@/lib/reportes/reportes";
import { exigirUsuario } from "@/lib/session";
import { contarCampanasDeSupervision } from "@/lib/supervision/conteo-de-campanas";

export default async function PestanasDeSupervision() {
  const usuario = await exigirUsuario();
  if (!usuario.role.includes("supervisor")) redirect("/campanas");

  const usuarioId = Number(usuario.id);
  const [campanas, reportes] = await Promise.allSettled([
    contarCampanasDeSupervision(usuarioId),
    contarReportesVisiblesDelSupervisor(usuarioId),
  ]);

  return (
    <PestanasDeModeracion
      zona="supervision"
      totales={{
        campanas: campanas.status === "fulfilled" ? campanas.value : undefined,
        reportes: reportes.status === "fulfilled" ? reportes.value : undefined,
      }}
    />
  );
}
