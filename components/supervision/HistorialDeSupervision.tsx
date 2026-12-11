"use client";

import { useRouter } from "next/navigation";
import SelectorDeVistaCampanas from "@/components/campanas/SelectorDeVistaCampanas";
import Tag from "@/components/ui/Tag";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { rutaDeCampanaDelHistorial, rutaDelHistorialDeSupervision } from "@/lib/moderacion/rutas";
import type { PaginaDelHistorialDeSupervision } from "@/lib/supervision/historial";
import { ESTADOS_DEL_HISTORIAL, filtroDelHistorial, type FiltroDelHistorial } from "@/lib/supervision/filtros-de-historial";
import PaginacionDelHistorial from "./PaginacionDelHistorial";
import TarjetaDeCampanaDeSupervision, { VISTA_DE_CAMPANAS_DE_SUPERVISION } from "./TarjetaDeCampanaDeSupervision";

const formatoFecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: ZONA_DE_CAMPANAS });

export default function HistorialDeSupervision({ historial, filtro, enCampanas = false }: {
  historial: PaginaDelHistorialDeSupervision | null;
  filtro: FiltroDelHistorial;
  enCampanas?: boolean;
}) {
  const router = useRouter();

  return (
    <>
      <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl">Historial de supervisión</h1>
      <p className="mb-5 mt-1 text-[13px] text-system-600">Consulta tus campañas y los movimientos registrados en cada una.</p>
      {historial === null ? (
        <p role="alert" className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">
          No se pudo cargar tu historial de supervisión.
        </p>
      ) : historial.total === 0 ? (
        <p className="rounded-lg border border-dashed border-system-300 p-6 text-[13px] text-system-600">Aún no tienes campañas en tu historial de supervisión.</p>
      ) : (
        <>
          <SelectorDeVistaCampanas
            toolbar={(
              <label className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-system-700">
                Estado del historial
                <select value={filtro} onChange={(evento) => router.push(rutaDelHistorialDeSupervision(1, enCampanas, filtroDelHistorial(evento.target.value)), { scroll: false })} className="min-h-10 max-w-full rounded-lg border border-system-300 bg-white px-3 text-system-900">
                  <option value="">Todos los estados</option>
                  {Object.entries(ESTADOS_DEL_HISTORIAL).map(([clave, { titulo }]) => <option key={clave} value={clave}>{titulo}</option>)}
                </select>
              </label>
            )}
            persistKey={VISTA_DE_CAMPANAS_DE_SUPERVISION}
            uniformListRows
            renderChildren={(vistaCuadricula) => historial.totalFiltrado === 0 ? (
              <p className="col-span-full rounded-lg border border-system-200 bg-white p-5 text-[13px] text-system-600">No hay campañas en esta categoría.</p>
            ) : historial.campanas.map((campana) => (
              <TarjetaDeCampanaDeSupervision
                key={campana.id}
                campana={campana.ficha ?? campana}
                href={rutaDeCampanaDelHistorial(campana.id, historial.pagina, enCampanas, filtro)}
                vistaCuadricula={vistaCuadricula}
                mostrarDatos={campana.ficha !== null}
                etiquetas={campana.estados.length > 0 && campana.estados.map((estado) => (
                  <Tag key={estado} tone={ESTADOS_DEL_HISTORIAL[estado].tono}>{ESTADOS_DEL_HISTORIAL[estado].etiqueta}</Tag>
                ))}
                detalle={[
                  { texto: "Aceptada el", fecha: campana.aceptadaEn },
                  { texto: "Rechazada el", fecha: campana.rechazadaEn },
                  { texto: "Fin de tu supervisión el", fecha: campana.salidaEn },
                ].map(({ texto, fecha }) => fecha && (
                  <p key={texto} className="mt-1 text-[12.5px] text-system-600">
                    {texto} <time dateTime={fecha}>{formatoFecha.format(new Date(fecha))}</time>
                  </p>
                ))}
              />
            ))}
          />
          <PaginacionDelHistorial pagina={historial.pagina} total={historial.totalFiltrado} enCampanas={enCampanas} filtro={filtro} />
        </>
      )}
    </>
  );
}
