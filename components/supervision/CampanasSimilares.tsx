// "Campañas similares" (2026-11-04): las que se parecen a la campaña en revisión, para decidir si se acepta
// o se rechaza. Desde el 2026-11-28, con el índice de similitud de lib/supervision/parecido.ts: cada tarjeta
// lleva su porcentaje, su nivel con el mensaje de ese nivel y el porcentaje de temática, título y descripción;
// arriba, cuántas hay de cada nivel y, si alguna pasa del 80 %, el aviso. Compartido por /supervision/[campaignId] y /supervisar/[campaignId] (`rutaBase`). Cada una abre
// su detalle en otra pestaña, para no perder la revisión; un supervisor no puede abrir una programada ajena
// (lib/campanas/visibilidad.ts) y ahí solo sale el nombre. Datos: lib/supervision/similares.ts.

import Link from "next/link";
import type { ReactNode } from "react";
import Tag from "@/components/ui/Tag";
import { quienOrganiza } from "@/lib/campanas/organizacion";
import { ETIQUETA_DE_CAMPANA } from "@/lib/campanas/sistema-opciones";
import { textoDeUbicacion } from "@/lib/campanas/ubicacion";
import { fechaDDMMAAAA } from "@/lib/fecha-de-tepic";
import { PLURALES_DE_TIPO } from "@/lib/campanas/reparto-sugerido";
import {
  NIVELES_DE_SIMILITUD,
  NOMBRE_DE_ASPECTO,
  PESOS_DEL_INDICE,
  nivelDeSimilitud,
  type Aspecto,
  type Similitud,
} from "@/lib/supervision/parecido";
import type { CampanasSimilares as Similares } from "@/lib/supervision/similares";
import type { DataType } from "@/types";

export default function CampanasSimilares({
  similares,
  rutaBase,
}: {
  similares: Similares;
  rutaBase: "/supervision" | "/supervisar";
}) {
  const { total, campanas } = similares;
  const aspectos = Object.keys(NOMBRE_DE_ASPECTO) as Aspecto[];
  const pesos = aspectos.map((a) => `${NOMBRE_DE_ASPECTO[a].toLowerCase()} ${PESOS_DEL_INDICE[a]} %`).join(", ");
  // Vienen de la más parecida a la menos: la primera es la que decide el aviso de arriba.
  const masParecida = campanas[0];
  const nivelMaximo = masParecida ? nivelDeSimilitud(masParecida.similitud.indice) : null;
  const porNivel = NIVELES_DE_SIMILITUD.map((n) => ({
    ...n,
    cantidad: campanas.filter((c) => nivelDeSimilitud(c.similitud.indice)?.nivel === n.nivel).length,
  })).filter((n) => n.cantidad > 0);

  return (
    <section aria-labelledby="campanas-similares" className="mt-5 rounded-lg border border-system-200 bg-white p-5 shadow-sm">
      <h2 id="campanas-similares" className="text-[14px] font-bold text-system-900">
        Campañas similares <span className="font-mono text-system-600">({total})</span>
      </h2>
      <p className="mt-0.5 text-[12.5px] text-system-600">
        {total === 0
          ? "No hay otras campañas parecidas en el sistema."
          : `Índice de similitud por temática, título y descripción (${pesos}), de la más parecida a la menos. Revísalas para decidir si esta campaña se acepta o se rechaza; si la rechazas por esto, explica el motivo.`}
      </p>
      {total > campanas.length && (
        <p className="mt-1 text-[12px] text-system-600">Se muestran {campanas.length} de {total}: primero las más parecidas.</p>
      )}

      {porNivel.length > 0 && (
        <ul aria-label="Cuántas hay de cada nivel" className="mt-3 flex flex-wrap gap-2">
          {porNivel.map((n) => (
            <li key={n.nivel}>
              <Tag tone={n.tono}>
                {n.nombre} ({n.desde} % o más): {n.cantidad}
              </Tag>
            </li>
          ))}
        </ul>
      )}

      {masParecida && nivelMaximo?.nivel === "muy_alta" && (
        <div className="mt-3 rounded-lg border border-error-700/30 border-l-4 border-l-error-700 bg-error-50 p-3 text-[13px] text-error-700">
          <p className="font-semibold">
            «{masParecida.name}» tiene una similitud de {masParecida.similitud.indice} % con esta campaña.
          </p>
          <p className="mt-0.5">{nivelMaximo.mensaje}</p>
        </div>
      )}

      {campanas.length > 0 && (
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {campanas.map((campana) => {
            const etiqueta = ETIQUETA_DE_CAMPANA[campana.status as keyof typeof ETIQUETA_DE_CAMPANA];
            // En este card, una aceptada se llama por lo que es: aún no empieza (a pedido del usuario).
            const estado = campana.status === "aceptada" ? "Programada" : etiqueta?.texto ?? campana.status;
            const puedeAbrirse = rutaBase === "/supervisar" || campana.status !== "aceptada";
            const lugar = textoDeUbicacion(
              { todoElPais: campana.todoElPais, municipio: campana.locationCity, estado: campana.locationState },
              "Sin ubicación",
            );
            const tipos = campana.dataTypes.map((t) => PLURALES_DE_TIPO[t as DataType]?.[1] ?? t).join(", ");
            return (
              <li key={campana.id} className="min-w-0 rounded-lg border border-system-200 p-3">
                <IndiceDeSimilitud
                  similitud={campana.similitud}
                  estado={<Tag tone={etiqueta?.tono ?? "default"}>{estado}</Tag>}
                />
                <dl className="mt-2 space-y-1 border-b border-system-100 pb-2 text-[12.5px] text-system-600">
                  <div>
                    <dt className="inline">Temática principal: </dt>
                    <dd className="inline text-system-900">{campana.tematica || "Sin temática"}</dd>
                  </div>
                  <div>
                    <dt className="inline">Subtemática: </dt>
                    <dd className="inline text-system-900">{campana.etiquetas.join(", ") || "Sin subtemática"}</dd>
                  </div>
                  <div>
                    <dt className="inline">Título: </dt>
                    <dd className="inline break-words">
                      {puedeAbrirse ? (
                        <Link href={`${rutaBase}/${campana.id}`} target="_blank" className="font-semibold text-brand-600 hover:underline">
                          {campana.name}
                        </Link>
                      ) : (
                        <span className="font-semibold text-system-900">{campana.name}</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">Descripción: </dt>
                    <dd className="inline break-words text-system-900">{campana.description || "Sin descripción"}</dd>
                  </div>
                  <div>
                    <dt className="inline">Tipo de dato: </dt>
                    <dd className="inline text-system-900">{tipos || "Sin tipos de dato"}</dd>
                  </div>
                </dl>
                <dl className="mt-2 space-y-0.5 text-[12px] text-system-600">
                  <div>
                    <dt className="inline">Organiza: </dt>
                    <dd className="inline text-system-900">{quienOrganiza(campana)}</dd>
                  </div>
                  <div>
                    <dt className="inline">Lugar: </dt>
                    <dd className="inline text-system-900">{lugar}</dd>
                  </div>
                  <div>
                    <dt className="inline">Periodo: </dt>
                    <dd className="inline font-mono text-system-900">
                      {campana.startDate ? fechaDDMMAAAA(campana.startDate) : "sin fecha"} al {campana.endDate ? fechaDDMMAAAA(campana.endDate) : "sin fecha"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">Avance: </dt>
                    <dd className="inline font-mono text-system-900">{campana.approvedContributions} / {campana.goalContributions} aprobados</dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** El porcentaje de la campaña, su nivel con el mensaje y el porcentaje de cada aspecto. */
function IndiceDeSimilitud({ similitud, estado }: { similitud: Similitud; estado: ReactNode }) {
  const nivel = nivelDeSimilitud(similitud.indice);
  const aspectos = Object.keys(NOMBRE_DE_ASPECTO) as Aspecto[];
  return (
    <div className="border-b border-system-100 pb-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="font-mono text-[22px] font-bold leading-none text-system-900">
            {similitud.indice} %<span className="sr-only"> de similitud</span>
          </p>
          {nivel && <Tag tone={nivel.tono}>{nivel.nombre}</Tag>}
        </div>
        <span className="shrink-0">{estado}</span>
      </div>
      {nivel && <p className="mt-1.5 text-[12.5px] text-system-700">{nivel.mensaje}</p>}
      <dl className="mt-2 space-y-1.5">
        {aspectos.map((aspecto) => (
          <div key={aspecto} className="grid grid-cols-[6.5rem_1fr_2.75rem] items-center gap-2 text-[12px]">
            <dt className="text-system-600">{NOMBRE_DE_ASPECTO[aspecto]}</dt>
            <dd className="h-1.5 overflow-hidden rounded-pill bg-system-100" aria-hidden="true">
              <div className="h-full rounded-pill bg-brand-600" style={{ width: `${similitud.porAspecto[aspecto]}%` }} />
            </dd>
            <dd className="text-right font-mono text-system-900">{similitud.porAspecto[aspecto]} %</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
