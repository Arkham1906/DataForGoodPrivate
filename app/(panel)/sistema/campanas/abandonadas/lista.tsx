"use client";

import SelectorDeVistaCampanas from "@/components/campanas/SelectorDeVistaCampanas";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import OrdenEnLaUrl from "@/components/sistema/OrdenEnLaUrl";
import TarjetaDeCampanaDeSupervision from "@/components/supervision/TarjetaDeCampanaDeSupervision";
import CantidadPorPagina from "@/components/ui/CantidadPorPagina";
import PaginacionEnLaUrl from "@/components/ui/PaginacionEnLaUrl";
import Tag from "@/components/ui/Tag";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { consultaDeHistorialRoot, rutaDeCampanaRoot } from "@/lib/moderacion/rutas";
import { ORDENES_DEL_HISTORIAL, type FiltrosDelHistorial } from "@/lib/supervision/filtros-de-historial";
import type { PaginaDeAbandonadasRoot } from "@/lib/supervision/historial-root";

const formatoFecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA_DE_CAMPANAS });

export default function ListaDeAbandonadas({ listado, filtros, porPagina }: {
  listado: PaginaDeAbandonadasRoot;
  filtros: FiltrosDelHistorial;
  porPagina: number;
}) {
  const { q, tematica, orden, cantidad } = filtros;
  const consultaDeDetalle = consultaDeHistorialRoot({
    q, tematica, orden, cantidad,
    pagina: listado.pagina > 1 ? String(listado.pagina) : undefined,
  });
  consultaDeDetalle.set("origen", "abandonadas");

  return (
    <>
      <SelectorDeVistaCampanas
        vistaInicial="lista"
        persistKey="dfg:root:campanas:abandonadas:vista"
        uniformListRows
        toolbar={null}
        enBarra
        orden={<>
          <CantidadPorPagina servidor nombre="Campañas" presentacion="barra" />
          <OrdenEnLaUrl opciones={[...ORDENES_DEL_HISTORIAL]} className="w-36 sm:w-40" compacto />
        </>}
        afterToolbar={<FiltrosEnLaUrl
          tituloPanelMovil="Filtros de campañas abandonadas"
          busqueda={{ etiqueta: "Buscar campaña abandonada", placeholder: "Buscar por campaña, supervisor o ID" }}
          listas={[{
            clave: "tematica",
            etiqueta: "Filtrar por temática",
            todas: "Cualquier temática",
            opciones: listado.tematicas.map((tema) => ({ valor: tema, etiqueta: tema })),
          }]}
        />}
        renderChildren={(vistaCuadricula) => listado.campanas.length === 0 ? (
          <p className="col-span-full rounded-lg border border-system-200 bg-white p-5 text-13 text-system-600">
            {q || tematica ? "No hay campañas abandonadas que coincidan con los filtros." : "Todavía no hay campañas con salidas voluntarias de supervisión."}
          </p>
        ) : listado.campanas.map(({ campana, existe, fecha, actor, actual, motivo }) => (
          <TarjetaDeCampanaDeSupervision
            key={campana.id}
            campana={campana}
            href={existe ? `${rutaDeCampanaRoot(campana.id)}?${consultaDeDetalle}` : undefined}
            vistaCuadricula={vistaCuadricula}
            mostrarDatos={existe}
            etiquetas={<Tag tone="warn">Salida voluntaria</Tag>}
            detalle={(
              <div className="mt-1 space-y-1 break-words text-12 text-system-600">
                <p>Fin de la supervisión el <time dateTime={fecha}>{formatoFecha.format(new Date(fecha))}</time></p>
                <p><span className="font-semibold">Dejó la supervisión:</span> {actor}</p>
                {actual && <p><span className="font-semibold">Supervisión actual:</span> {actual}</p>}
                {motivo && <p>{motivo}</p>}
              </div>
            )}
          />
        ))}
      />
      <PaginacionEnLaUrl
        pagina={listado.pagina}
        paginas={Math.ceil(listado.total / porPagina)}
        total={listado.total}
        nombre="campañas abandonadas"
      />
    </>
  );
}
