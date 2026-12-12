"use client";

import SelectorDeVistaCampanas from "@/components/campanas/SelectorDeVistaCampanas";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import Tag from "@/components/ui/Tag";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { rutaDeCampanaDelHistorial } from "@/lib/moderacion/rutas";
import type { PaginaDelHistorialDeSupervision } from "@/lib/supervision/historial";
import { ESTADOS_DEL_HISTORIAL, type FiltrosDelHistorial } from "@/lib/supervision/filtros-de-historial";
import PaginacionDelHistorial from "./PaginacionDelHistorial";
import TarjetaDeCampanaDeSupervision, { VISTA_DE_CAMPANAS_DE_SUPERVISION } from "./TarjetaDeCampanaDeSupervision";

const formatoFecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: ZONA_DE_CAMPANAS });

export default function HistorialDeSupervision({ historial, filtros, enCampanas = false, sinRol = false, soloAbandonadas = false }: {
  historial: PaginaDelHistorialDeSupervision | null;
  filtros: FiltrosDelHistorial;
  enCampanas?: boolean;
  /** Ya no es supervisor (2026-12-11): el texto lo dice, como en el historial del revisor de aportes. */
  sinRol?: boolean;
  soloAbandonadas?: boolean;
}) {
  return (
    <>
      <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl">{soloAbandonadas ? "Campañas abandonadas" : "Historial de supervisión"}</h1>
      <p className="mb-5 mt-1 text-[13px] text-system-600">
        {soloAbandonadas
          ? "Campañas que dejaste de supervisar y que actualmente están fuera de tu supervisión."
          : sinRol
          ? "Ya no eres supervisor, pero aquí queda el registro de las campañas que supervisaste y los movimientos de cada una."
          : "Consulta tus campañas y los movimientos registrados en cada una."}
      </p>
      {historial === null ? (
        <p role="alert" className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">
          {soloAbandonadas ? "No se pudieron cargar las campañas abandonadas." : "No se pudo cargar tu historial de supervisión."}
        </p>
      ) : (
        <>
          <SelectorDeVistaCampanas
            toolbar={<span className="text-[12px] text-system-500">Vista</span>}
            afterToolbar={(
              <FiltrosEnLaUrl
                acomodo="fila"
                tituloPanelMovil={soloAbandonadas ? "Filtros de campañas abandonadas" : "Filtros del historial de supervisión"}
                busqueda={{ etiqueta: soloAbandonadas ? "Buscar campaña abandonada" : "Buscar campaña en el historial", placeholder: "Buscar por nombre o ID" }}
                listas={[
                  ...(!soloAbandonadas ? [{
                    clave: "filtro",
                    etiqueta: "Estado del historial",
                    todas: "Todos los estados",
                    opciones: Object.entries(ESTADOS_DEL_HISTORIAL).map(([valor, { titulo }]) => ({ valor, etiqueta: titulo })),
                  }] : []),
                  {
                    clave: "tematica",
                    etiqueta: "Filtrar por temática",
                    todas: "Cualquier temática",
                    opciones: historial.tematicas.map((tema) => ({ valor: tema, etiqueta: tema })),
                  },
                ]}
              />
            )}
            persistKey={VISTA_DE_CAMPANAS_DE_SUPERVISION}
            uniformListRows
            renderChildren={(vistaCuadricula) => historial.totalFiltrado === 0 ? (
              <p className="col-span-full rounded-lg border border-system-200 bg-white p-5 text-[13px] text-system-600">
                {historial.total === 0
                  ? soloAbandonadas ? "No tienes campañas abandonadas." : "Aún no tienes campañas en tu historial de supervisión."
                  : "No hay campañas que coincidan con los filtros."}
              </p>
            ) : historial.campanas.map((campana) => (
              <TarjetaDeCampanaDeSupervision
                key={campana.id}
                campana={campana.ficha ?? campana}
                href={rutaDeCampanaDelHistorial(campana.id, historial.pagina, enCampanas, filtros, soloAbandonadas)}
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
          <PaginacionDelHistorial pagina={historial.pagina} total={historial.totalFiltrado} enCampanas={enCampanas} filtros={filtros} soloAbandonadas={soloAbandonadas} />
        </>
      )}
    </>
  );
}
