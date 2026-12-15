// Historial de supervisión y campañas abandonadas del SuperUsuario. Desde el 2026-12-14 son pestañas de Campañas
// (/sistema/campanas/historial y /sistema/campanas/abandonadas, con PestanasDeCampanas); antes, del Modo supervisor.

import Link from "next/link";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import PestanasDeCampanas from "@/components/sistema/PestanasDeCampanas";
import { Encabezado } from "@/components/sistema/ui";
import Tag from "@/components/ui/Tag";
import { CAMPANAS_POR_PAGINA } from "@/lib/campanas/paginacion";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { paginaDeLaUrl } from "@/lib/filtros-en-la-url";
import { consultaDeHistorialRoot, RUTA_CAMPANAS_ABANDONADAS_ROOT, RUTA_HISTORIAL_ROOT, rutaDeCampanaRoot } from "@/lib/moderacion/rutas";
import { ETIQUETAS_DE_MOVIMIENTO, GRUPOS_DEL_HISTORIAL_ROOT, listarHistorialRoot } from "@/lib/supervision/historial-root";
import { exigirSesionRoot } from "@/lib/supervision/root";

const fechaYHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA_DE_CAMPANAS });
const CLASE_PAGINA = "rounded-lg border border-system-300 bg-white px-3 py-2 text-13 font-semibold text-brand-700 hover:border-brand-600";

export type FiltrosDelHistorialRoot = { q?: string; movimiento?: string; pagina?: string };

export default async function HistorialDelSuperUsuario({ filtros, soloAbandonadas = false }: {
  filtros: FiltrosDelHistorialRoot;
  soloAbandonadas?: boolean;
}) {
  await exigirSesionRoot();
  const ruta = soloAbandonadas ? RUTA_CAMPANAS_ABANDONADAS_ROOT : RUTA_HISTORIAL_ROOT;
  const consulta = { q: filtros.q, movimiento: soloAbandonadas ? undefined : filtros.movimiento };
  const historial = await listarHistorialRoot(paginaDeLaUrl(filtros.pagina), CAMPANAS_POR_PAGINA, consulta, soloAbandonadas).catch((error) => {
    console.error("No se pudo cargar el historial del SuperUsuario", error);
    return null;
  });
  const pagina = historial?.pagina ?? 1;
  const paginas = Math.ceil((historial?.total ?? 0) / CAMPANAS_POR_PAGINA);

  function rutaDePagina(numero: number) {
    const params = consultaDeHistorialRoot({ ...consulta, pagina: numero > 1 ? String(numero) : undefined });
    return params.size ? `${ruta}?${params}` : ruta;
  }

  const consultaDeDetalle = consultaDeHistorialRoot({ ...consulta, pagina: pagina > 1 ? String(pagina) : undefined });
  consultaDeDetalle.set("origen", soloAbandonadas ? "abandonadas" : "historial");

  return (
    <div>
      <PestanasDeCampanas />
      <Encabezado
        titulo={soloAbandonadas ? "Campañas abandonadas" : "Historial de supervisión"}
        descripcion={
          soloAbandonadas
            ? "La salida voluntaria más reciente de cada campaña y quién la supervisa ahora. Incluye las que ya se reasignaron."
            : "Quién supervisó cada campaña, cuándo cambió la asignación y quién quedó a cargo."
        }
      />
      <FiltrosEnLaUrl
        acomodo="fila"
        tituloPanelMovil={soloAbandonadas ? undefined : "Filtros del historial"}
        busqueda={{ etiqueta: soloAbandonadas ? "Buscar campañas abandonadas" : "Buscar en el historial", placeholder: "Buscar por campaña, supervisor o ID" }}
        listas={soloAbandonadas ? undefined : [{
          clave: "movimiento",
          etiqueta: "Tipo de movimiento",
          todas: "Todos los movimientos",
          opciones: Object.entries(GRUPOS_DEL_HISTORIAL_ROOT).map(([valor, etiqueta]) => ({ valor, etiqueta })),
        }]}
      />
      {!historial ? (
        <p role="alert" className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">
          {soloAbandonadas ? "No se pudieron cargar las campañas abandonadas." : "No se pudo cargar el historial de supervisión."}
        </p>
      ) : historial.movimientos.length === 0 ? (
        <p className="rounded-lg border border-system-200 bg-white p-5 text-13 text-system-600">
          {soloAbandonadas
            ? typeof filtros.q === "string" && filtros.q.trim() ? "No hay campañas abandonadas que coincidan con la búsqueda." : "Todavía no hay campañas con salidas voluntarias de supervisión."
            : "No hay movimientos que coincidan con la búsqueda."}
        </p>
      ) : (
        <>
          <p role="status" className="mb-3 text-13 text-system-600">
            {historial.total} {soloAbandonadas ? (historial.total === 1 ? "campaña" : "campañas") : (historial.total === 1 ? "movimiento" : "movimientos")}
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
                    {!soloAbandonadas && registro.siguiente && registro.tipo !== "supervision.rechazar_invitacion_campana" && (
                      <div><dt className="inline font-semibold">{nuevoSupervisor ? "Quedó a cargo" : invitacion ? "Invitación para" : "Supervisor registrado"} </dt><dd className="inline">{registro.siguiente}</dd></div>
                    )}
                    {registro.actual && <div><dt className="inline font-semibold">Supervisión actual </dt><dd className="inline">{registro.actual}</dd></div>}
                  </dl>
                  {registro.motivo && <p className="mt-2 break-words text-13 text-system-600">{registro.motivo}</p>}
                </li>
              );
            })}
          </ul>
          {paginas > 1 && (
            <nav aria-label={soloAbandonadas ? "Páginas de campañas abandonadas" : "Páginas del historial"} className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {pagina > 1 && <Link href={rutaDePagina(pagina - 1)} className={CLASE_PAGINA}>Anterior</Link>}
              <span aria-current="page" className="px-2 text-13 text-system-700">Página {pagina} de {paginas}</span>
              {pagina < paginas && <Link href={rutaDePagina(pagina + 1)} className={CLASE_PAGINA}>Siguiente</Link>}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
