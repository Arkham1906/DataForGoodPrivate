import { redirect } from "next/navigation";
import Subtabs from "@/components/sistema/subtabs";
import { contarReportesVisiblesDelSupervisor } from "@/lib/reportes/reportes";
import { exigirUsuario } from "@/lib/session";
import { contarCampanasDeSupervision } from "@/lib/supervision/conteo-de-campanas";
import { contarHistorialDeSupervision } from "@/lib/supervision/historial";
import { parametrosDeListaDeSupervision, PESTANA_POR_SUPERVISAR, VALOR_DE_PESTANA } from "@/lib/supervision/descripcion-de-pestanas";
import { PESTANA_ABANDONADAS_DE_SUPERVISION, rutasDeModeracion } from "@/lib/moderacion/rutas";

export default async function PestanasDeSupervision({ estado, totalAbandonadas }: { estado?: string | null; totalAbandonadas?: number } = {}) {
  const usuario = await exigirUsuario();
  if (!usuario.role.includes("supervisor")) redirect("/campanas");

  const usuarioId = Number(usuario.id);
  const [campanas, reportes, abandonadas] = await Promise.allSettled([
    contarCampanasDeSupervision(usuarioId),
    contarReportesVisiblesDelSupervisor(usuarioId),
    totalAbandonadas ?? contarHistorialDeSupervision(usuarioId, true),
  ]);
  const rutas = rutasDeModeracion("supervision");
  const totales = campanas.status === "fulfilled" ? campanas.value : undefined;
  const hrefCampanas = (valor: string | null) => valor === PESTANA_ABANDONADAS_DE_SUPERVISION
    ? `${rutas.campanas}?estado=${PESTANA_ABANDONADAS_DE_SUPERVISION}`
    : rutas.campanas + parametrosDeListaDeSupervision(valor, 1);
  const enCampanas = estado !== undefined;
  const pestanaCampanas = { href: rutas.campanas, etiqueta: "Campañas", cantidad: totales?.total, pendientes: { seccion: "supervision", excluirClaves: ["reportes"] } };

  return (
    <>
      <Subtabs
        etiquetaAria="Secciones de supervisión"
        apariencia="carpeta"
        seguidoDeEstados={enCampanas}
        hrefActivo={enCampanas ? rutas.campanas : undefined}
        pestanas={[
          { href: rutas.dashboard, etiqueta: "Tablero" },
          pestanaCampanas,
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
            { href: hrefCampanas(PESTANA_ABANDONADAS_DE_SUPERVISION), etiqueta: "Campañas abandonadas", cantidad: abandonadas.status === "fulfilled" ? abandonadas.value : undefined },
          ]}
        />
      )}
    </>
  );
}
