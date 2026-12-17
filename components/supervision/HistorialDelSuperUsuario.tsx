import CantidadPorPagina from "@/components/ui/CantidadPorPagina";
import PaginacionEnLaUrl from "@/components/ui/PaginacionEnLaUrl";
// Historial de movimientos de supervisión del SuperUsuario.

import Link from "next/link";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import PestanasDeCampanas from "@/components/sistema/PestanasDeCampanas";
import { Encabezado } from "@/components/sistema/ui";
import Tag from "@/components/ui/Tag";
import { cantidadDeAportes } from "@/lib/campanas/paginacion";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { consultaDeHistorialRoot, rutaDeCampanaRoot } from "@/lib/moderacion/rutas";
import { ETIQUETAS_DE_MOVIMIENTO, GRUPOS_DEL_HISTORIAL_ROOT, listarHistorialRoot } from "@/lib/supervision/historial-root";
import { exigirSesionRoot } from "@/lib/supervision/root";

const fechaYHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA_DE_CAMPANAS });

export type FiltrosDelHistorialRoot = { q?: string; movimiento?: string; pagina?: string; cantidad?: string };

export default async function HistorialDelSuperUsuario({ filtros }: {
  filtros: FiltrosDelHistorialRoot;
}) {
  await exigirSesionRoot();
  const porPagina = cantidadDeAportes(filtros.cantidad);
  const consulta = { q: filtros.q, movimiento: filtros.movimiento };
  const historial = await listarHistorialRoot(paginaDeLaUrl(filtros.pagina), porPagina, consulta).catch((error) => {
    console.error("No se pudo cargar el historial del SuperUsuario", error);
    return null;
  });
  const pagina = historial?.pagina ?? 1;
  const paginas = Math.ceil((historial?.total ?? 0) / porPagina);

  const consultaDeDetalle = consultaDeHistorialRoot({ ...consulta, cantidad: filtros.cantidad, pagina: pagina > 1 ? String(pagina) : undefined });
  consultaDeDetalle.set("origen", "historial");

  return (
    <div>
      <PestanasDeCampanas />
      <Encabezado
        titulo="Historial de supervisión"
        descripcion="Quién supervisó cada campaña, cuándo cambió la asignación y quién quedó a cargo."
      />
      <div className="mb-3 flex justify-end"><CantidadPorPagina servidor nombre="Campañas" presentacion="barra" /></div>
      <FiltrosEnLaUrl
        tituloPanelMovil="Filtros del historial"
        busqueda={{ etiqueta: "Buscar en el historial", placeholder: "Buscar por campaña, supervisor o ID" }}
        listas={[{
          clave: "movimiento",
          etiqueta: "Tipo de movimiento",
          todas: "Todos los movimientos",
          opciones: Object.entries(GRUPOS_DEL_HISTORIAL_ROOT).map(([valor, etiqueta]) => ({ valor, etiqueta })),
        }]}
      />
      {!historial ? (
        <p role="alert" className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">
          No se pudo cargar el historial de supervisión.
        </p>
      ) : historial.movimientos.length === 0 ? (
        <p className="rounded-lg border border-system-200 bg-white p-5 text-13 text-system-600">
          No hay movimientos que coincidan con la búsqueda.
        </p>
      ) : (
        <>
          <p role="status" className="mb-3 text-13 text-system-600">
            {historial.total} {historial.total === 1 ? "movimiento" : "movimientos"}
          </p>
          <ul className="space-y-3">
            {historial.movimientos.map((registro) => {
              const etiqueta = ETIQUETAS_DE_MOVIMIENTO[registro.tipo];
              const salida = registro.tipo === "supervision.dejar_campana";
              const invitacion = registro.tipo === "supervision.invitar_campana";
              // Rol retirado (2026-12-11): como una salida, muestra a quién se le retiró y quién quedó a cargo.
              const nuevoSupervisor = salida || registro.tipo === "supervision.retirar_rol" || etiqueta.grupo === "reasignaciones" || etiqueta.grupo === "asignaciones";
              return (
                <li key={registro.clave} className="rounded-lg border border-system-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
                    <h2 className="min-w-0 break-words text-14 font-extrabold text-system-900">
                      {registro.existe ? (
                        <Link className="text-brand-700 hover:underline" href={`${rutaDeCampanaRoot(registro.campana_id)}?${consultaDeDetalle}`}>{registro.nombre}</Link>
                      ) : registro.nombre}
                    </h2>
                    <Tag tone={etiqueta.tono}>{etiqueta.texto}</Tag>
                  </div>
                  <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-13 text-system-700">
                    {registro.fecha && (
                      <div><dt className="inline font-semibold">Fecha </dt><dd className="inline"><time dateTime={registro.fecha.toISOString()}>{fechaYHora.format(registro.fecha)}</time></dd></div>
                    )}
                    {registro.actor && <div><dt className="inline font-semibold">{salida ? "Dejó la supervisión" : "Registró el movimiento"} </dt><dd className="inline">{registro.actor}</dd></div>}
                    {registro.anterior && <div><dt className="inline font-semibold">Supervisor anterior </dt><dd className="inline">{registro.anterior}</dd></div>}
                    {registro.siguiente && registro.tipo !== "supervision.rechazar_invitacion_campana" && (
                      <div><dt className="inline font-semibold">{nuevoSupervisor ? "Quedó a cargo" : invitacion ? "Invitación para" : "Supervisor registrado"} </dt><dd className="inline">{registro.siguiente}</dd></div>
                    )}
                    {registro.actual && <div><dt className="inline font-semibold">Supervisión actual </dt><dd className="inline">{registro.actual}</dd></div>}
                  </dl>
                  {registro.motivo && <p className="mt-2 break-words text-13 text-system-600">{registro.motivo}</p>}
                </li>
              );
            })}
          </ul>
          <PaginacionEnLaUrl pagina={pagina} paginas={paginas} total={historial.total} nombre="historial de campañas" />
        </>
      )}
    </div>
  );
}
