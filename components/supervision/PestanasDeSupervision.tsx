import { redirect } from "next/navigation";
import Subtabs from "@/components/sistema/subtabs";
import { contarReportesVisiblesDelSupervisor } from "@/lib/reportes/reportes";
import { exigirUsuario } from "@/lib/session";
import { contarCampanasDeSupervision } from "@/lib/supervision/conteo-de-campanas";
import { contarHistorialDeSupervision } from "@/lib/supervision/historial";
import { parametrosDeListaDeSupervision, PESTANA_POR_SUPERVISAR, VALOR_DE_PESTANA } from "@/lib/supervision/descripcion-de-pestanas";
import { PESTANA_HISTORIAL_DE_SUPERVISION, rutaDelHistorialDeSupervision, rutasDeModeracion } from "@/lib/moderacion/rutas";

export default async function PestanasDeSupervision({ estado, totalDelHistorial }: { estado?: string | null; totalDelHistorial?: number } = {}) {
  const usuario = await exigirUsuario();
  if (!usuario.role.includes("supervisor")) redirect("/campanas");

  const usuarioId = Number(usuario.id);
  const [campanas, reportes, historial] = await Promise.allSettled([
    contarCampanasDeSupervision(usuarioId),
    contarReportesVisiblesDelSupervisor(usuarioId),
    totalDelHistorial ?? contarHistorialDeSupervision(usuarioId),
  ]);
  const rutas = rutasDeModeracion("supervision");
  const totales = campanas.status === "fulfilled" ? campanas.value : undefined;
  const hrefCampanas = (valor: string | null) => rutas.campanas + parametrosDeListaDeSupervision(valor, 1);
  const hrefHistorial = rutaDelHistorialDeSupervision(1, true);
  const enCampanas = estado !== undefined && estado !== PESTANA_HISTORIAL_DE_SUPERVISION;
  const pestanaCampanas = { href: rutas.campanas, etiqueta: "Campañas", cantidad: totales?.total, pendientes: { seccion: "supervision", excluirClaves: ["reportes"] } };

  return (
    <>
      <Subtabs
        etiquetaAria="Secciones de supervisión"
        estiloSupervision="principal"
        seguidoDeEstados={enCampanas}
        hrefActivo={enCampanas ? rutas.campanas : estado === PESTANA_HISTORIAL_DE_SUPERVISION ? hrefHistorial : undefined}
        pestanas={[
          { href: rutas.dashboard, etiqueta: "Tablero" },
          pestanaCampanas,
          { href: hrefHistorial, etiqueta: "Historial", cantidad: historial.status === "fulfilled" ? historial.value : undefined },
          { href: rutas.reportes, etiqueta: "Amonestaciones", cantidad: reportes.status === "fulfilled" ? reportes.value : undefined, pendientes: { claves: ["reportes"] } },
        ]}
      />
      {enCampanas && (
        <Subtabs
          etiquetaAria="Estados de campañas"
          estiloSupervision="estados"
          hrefActivo={hrefCampanas(estado)}
          pestanas={[
            { ...pestanaCampanas, etiqueta: "Todas" },
            { href: hrefCampanas(PESTANA_POR_SUPERVISAR), etiqueta: "Por supervisar", cantidad: totales?.pendientes, pendientes: { seccion: "supervision", prefijosDeClave: ["dictaminar-"] } },
            { href: hrefCampanas(VALOR_DE_PESTANA.supervised), etiqueta: "Supervisadas", cantidad: totales?.supervisadas, pendientes: { seccion: "supervision", prefijosDeClave: ["reanudar-"] } },
            { href: hrefCampanas(VALOR_DE_PESTANA.flagged), etiqueta: "Reportadas o rechazadas", cantidad: totales?.reportadas },
            { href: hrefCampanas(VALOR_DE_PESTANA.finished), etiqueta: "Finalizadas", cantidad: totales?.finalizadas, pendientes: { seccion: "supervision", prefijosDeClave: ["datos-"] } },
          ]}
        />
      )}
    </>
  );
}
