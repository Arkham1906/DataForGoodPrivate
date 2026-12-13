import Link from "next/link";
import Panel from "@/components/ui/PanelDeDashboard";
import { porcentajeDeMeta } from "@/lib/campanas/meta";
import { fechasDeTarjeta } from "@/lib/campanas/fechas-de-tarjeta";
import { parametrosDeListaDeSupervision, parametrosDeListaRoot, PESTANA_POR_SUPERVISAR, VALOR_DE_PESTANA } from "@/lib/supervision/descripcion-de-pestanas";
import { rutasDeModeracion, type ZonaDeModeracion } from "@/lib/moderacion/rutas";
import type { ResumenDeCampanasSupervisadas } from "@/lib/supervision/dashboard";

const nf = new Intl.NumberFormat("es-MX");
const CLASE_DE_ENLACE = "text-[12.5px] font-semibold text-brand-700 hover:underline";
const CONSULTA_DE_SUPERVISADAS = parametrosDeListaDeSupervision(VALOR_DE_PESTANA.supervised, 1);

export default function GraficasDeCampanasDelSupervisor({ esperaPorTramo, avance, pendientes, activas, zona }: {
  esperaPorTramo: ResumenDeCampanasSupervisadas["esperaPorTramo"];
  avance: ResumenDeCampanasSupervisadas["avance"];
  pendientes: number;
  activas: number;
  zona: ZonaDeModeracion;
}) {
  const maximoDeEspera = Math.max(1, ...esperaPorTramo.map(({ aMiCargo, disponibles }) => aMiCargo + disponibles));
  const root = zona === "supervisar";
  const campanas = rutasDeModeracion(zona).campanas;
  const consultaPendientes = root ? parametrosDeListaRoot("pending") : parametrosDeListaDeSupervision(PESTANA_POR_SUPERVISAR, 1);
  const consultaSupervisadas = root ? parametrosDeListaRoot("supervised") : CONSULTA_DE_SUPERVISADAS;

  return (
    <div data-reporte-bloque="graficas" className="mb-4 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
      <Panel titulo="Campañas pendientes por tiempo de espera">
        {pendientes === 0 ? (
          <p className="text-[13px] text-system-600">No hay campañas pendientes de dictamen.</p>
        ) : (
          <>
            <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-system-700" aria-label="Series de la gráfica">
              <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand-600" aria-hidden="true" />A mi cargo</li>
              <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand-300" aria-hidden="true" />Disponibles</li>
            </ul>
            <ul className="space-y-3">
              {esperaPorTramo.map(({ etiqueta, aMiCargo, disponibles }) => (
                <li key={etiqueta}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-[13px] text-system-800">
                    <span>{etiqueta}</span>
                    <span className="font-mono font-semibold">{nf.format(aMiCargo + disponibles)}</span>
                  </div>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-system-100" aria-hidden="true">
                    <span className="h-full bg-brand-600" style={{ width: `${aMiCargo / maximoDeEspera * 100}%` }} />
                    <span className="h-full bg-brand-300" style={{ width: `${disponibles / maximoDeEspera * 100}%` }} />
                  </div>
                  <p className="mt-1 text-[11.5px] text-system-600">{nf.format(aMiCargo)} a mi cargo · {nf.format(disponibles)} disponibles</p>
                </li>
              ))}
            </ul>
            <Link
              className={`mt-3 inline-block ${CLASE_DE_ENLACE}`}
              href={campanas + consultaPendientes}
            >
              Ver campañas por supervisar →
            </Link>
          </>
        )}
      </Panel>
      <Panel titulo="Avance de las campañas activas">
        {avance.length === 0 ? (
          <p className="text-[13px] text-system-600">Todavía no tienes campañas activas bajo supervisión.</p>
        ) : (
          <>
            <p className="mb-3 text-[12px] text-system-600">Primero las campañas con meta pendiente y cierre más próximo.</p>
            <ul className="space-y-3">
              {avance.map((campana) => {
                const porcentaje = campana.meta > 0 ? porcentajeDeMeta(campana.aprobados, campana.meta) : null;
                return (
                  <li key={campana.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-2">
                      <Link href={`/${zona}/${campana.id}${consultaSupervisadas}`} className={`min-w-0 break-words ${CLASE_DE_ENLACE}`}>
                        {campana.nombre}
                      </Link>
                      <span className="shrink-0 font-mono text-[13px] font-semibold text-system-800">
                        {porcentaje === null ? "Sin meta" : `${porcentaje}%`}
                      </span>
                    </div>
                    {porcentaje !== null && (
                      <div className="h-2.5 overflow-hidden rounded-full bg-system-100" aria-hidden="true">
                        <div className={campana.aprobados >= campana.meta ? "h-full bg-success-600" : "h-full bg-brand-600"} style={{ width: `${porcentaje}%` }} />
                      </div>
                    )}
                    <p className="mt-1 text-[11.5px] text-system-600">
                      {nf.format(campana.aprobados)}{campana.meta > 0 ? ` de ${nf.format(campana.meta)}` : ""} aportes aprobados · {fechasDeTarjeta({ endDate: campana.cierre }, true)}
                    </p>
                  </li>
                );
              })}
            </ul>
            {activas > avance.length && (
              <Link className={`mt-3 inline-block ${CLASE_DE_ENLACE}`} href={`${campanas}${consultaSupervisadas}&clasificacion=${root ? "mia" : "activa"}`}>
                {root ? "Ver campañas a mi cargo" : "Ver todas las campañas activas"} →
              </Link>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
