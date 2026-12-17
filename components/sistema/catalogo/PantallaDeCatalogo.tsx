// Pantalla de un catálogo del perfil en el panel (2026-10-26): /sistema/especialidades y
// /sistema/organizaciones. Formulario de alta, búsqueda (?q=, la hace la página), lista con origen,
// personas (y campañas, si aplica) y "Más" para editar o borrar las que no son base. Con `soloOrigenes` (2026-12-13,
// especialidades) muestra solo los de esos orígenes: cada pestaña de Especialidades es una de esas listas.
// Con `filtros` (2026-12-14, organizaciones) agrega listas a la barra de búsqueda (?origen=, ?uso=); las aplica la
// página, que pasa `filtrando` para que las cifras digan «encontradas» y el aviso de lista vacía hable de filtros. Con
// `ordenes`, el «Ordenar por» de siempre (ui/SelectorDeOrden, por sistema/OrdenEnLaUrl: ?orden=) al final de la fila de
// las listas, con su ancho de 176 px (acomodo del 2026-12-14, a pedido del usuario); también lo aplica la página.
// Server Component: recibe las filas ya leídas y las server actions para los componentes cliente.

import type { ReactNode } from "react";
import FiltrosEnLaUrl, { type ListaDeFiltro } from "@/components/sistema/FiltrosEnLaUrl";
import OrdenEnLaUrl from "@/components/sistema/OrdenEnLaUrl";
import { Encabezado, formatearNumero } from "@/components/sistema/ui";
import { ListaDeRenglones, Renglon } from "@/components/sistema/Renglones";
import type { ElementoDelPanel, OrigenDelCatalogo } from "@/lib/catalogos/catalogo-de-perfil";
import type { ResultadoDeAccion } from "@/lib/catalogos/acciones-de-catalogo";
import { ZONA_DE_CAMPANAS } from "@/lib/campaign-date";
import EditarOBorrarDelCatalogo from "./EditarOBorrarDelCatalogo";
import NuevoDelCatalogo from "./NuevoDelCatalogo";
import AsignarTematicas from "./AsignarTematicas";
import type { TematicaParaAsignar } from "@/lib/usuarios/especialidad-tematicas";

const fecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: ZONA_DE_CAMPANAS });

// «Sistema» desde el 2026-12-14 (a pedido del usuario; antes «Base»), como la pestaña de Temáticas. El valor sigue siendo base.
const ORIGEN = { base: "Sistema", usuario: "De un usuario", panel: "Creada aquí" } as const;

export default function PantallaDeCatalogo({
  cabecera,
  tematicas,
  titulo,
  subtitulo,
  q,
  elementos,
  conCampanas,
  textos,
  maximo,
  acciones,
  soloOrigenes,
  conAlta = true,
  filtros,
  filtrando,
  ordenes,
  anchoDeOrden,
}: {
  /** Arriba del título, p. ej. las pestañas de Usuarios en /sistema/especialidades (2026-11-28). */
  cabecera?: ReactNode;
  /**
   * Grupo de temáticas de cada elemento (2026-11-28, solo especialidades): se ve bajo el renglón y se cambia con el
   * botón "Temáticas" (también en las base).
   */
  tematicas?: {
    porElemento: Record<number, TematicaParaAsignar[]>;
    catalogo: TematicaParaAsignar[];
    asignar: (id: number, tematicaIds: number[]) => Promise<ResultadoDeAccion>;
  };
  titulo: string;
  subtitulo: string;
  q: string;
  elementos: ElementoDelPanel[];
  /** Mostrar cuántas campañas usan cada uno (organizaciones). */
  conCampanas: boolean;
  textos: { nuevo: string; placeholder: string; ayuda: string; buscar: string; sustantivo: string; sinElDato: string; ninguna: string };
  maximo: number;
  acciones: {
    crear: (nombre: string) => Promise<ResultadoDeAccion>;
    editar: (id: number, nombre: string) => Promise<ResultadoDeAccion>;
    borrar: (id: number) => Promise<ResultadoDeAccion>;
  };
  /**
   * Solo los de estos orígenes (2026-12-13, pestañas de Especialidades: «del sistema» = base y panel, «propuestas» =
   * usuario). Sin esto, todos (organizaciones). Con un solo origen no se repite el rótulo en cada renglón.
   */
  soloOrigenes?: OrigenDelCatalogo[];
  /** Formulario «Nueva …» arriba (por defecto sí; la pestaña de propuestas no lo lleva: lo creado aquí es del sistema). */
  conAlta?: boolean;
  /** Listas de la barra, junto a la búsqueda (organizaciones, 2026-12-14). Las aplica la página. */
  filtros?: ListaDeFiltro[];
  /** Hay alguna lista elegida además de la búsqueda (la página lo sabe porque es quien filtra). */
  filtrando?: boolean;
  /** Opciones del «Ordenar por» (?orden=); la de valor "" es la de por defecto. Las aplica la página. */
  ordenes?: { value: string; label: string }[];
  /** Ancho del «Ordenar por» (OrdenEnLaUrl, «w-44» por defecto); especialidades lo ensancha para «Más supervisores». */
  anchoDeOrden?: string;
}) {
  const lista = soloOrigenes ? elementos.filter((e) => soloOrigenes.includes(e.origen)) : elementos;
  const muestra = (o: OrigenDelCatalogo) => !soloOrigenes || (soloOrigenes.length > 1 && soloOrigenes.includes(o));
  const conRotulo = !soloOrigenes || soloOrigenes.length > 1;
  const deUsuarios = lista.filter((e) => e.origen === "usuario").length;
  const delPanel = lista.filter((e) => e.origen === "panel").length;
  const sinTematicas = tematicas ? lista.filter((e) => !(tematicas.porElemento[e.id]?.length)).length : 0;
  const buscando = Boolean(q) || Boolean(filtrando);
  const cifras = [
    // En singular con 1 (2026-12-13, a pedido del usuario: decía «1 creadas aquí»).
    `${formatearNumero(lista.length)} ${buscando ? (lista.length === 1 ? "encontrada" : "encontradas") : "en total"}`,
    muestra("usuario") ? `${formatearNumero(deUsuarios)} de usuarios` : null,
    muestra("panel") ? `${formatearNumero(delPanel)} ${delPanel === 1 ? "creada" : "creadas"} aquí` : null,
    tematicas ? `${formatearNumero(sinTematicas)} sin temáticas` : null,
  ].filter(Boolean);

  return (
    <div>
      {cabecera}
      <Encabezado titulo={titulo} subtitulo={subtitulo} />

      {conAlta ? (
        <NuevoDelCatalogo titulo={textos.nuevo} placeholder={textos.placeholder} ayuda={textos.ayuda} maximo={maximo} crear={acciones.crear} />
      ) : null}

      {/* Búsqueda como en el resto del panel (2026-11-29, a pedido del usuario): a todo el ancho y se aplica sola al
          dejar de escribir (antes un formulario con Enter, de 320 px); las cifras van debajo. */}
      <FiltrosEnLaUrl
        busqueda={{ etiqueta: textos.buscar, placeholder: textos.buscar }}
        listas={filtros}
        extra={ordenes ? <OrdenEnLaUrl opciones={ordenes} className={anchoDeOrden} compacto /> : undefined}
        tituloPanelMovil={filtros ? `Filtros de ${titulo.toLowerCase()}` : undefined}
        className="mb-2"
      />
      <div className="mb-4">
        <p className="font-mono text-12 text-system-500">{cifras.join(" · ")}</p>
      </div>

      {lista.length === 0 ? (
        <p className="py-7 text-13 text-system-600">
          {q && filtrando
            ? `Ninguna coincide con «${q}» y los filtros elegidos.`
            : q
              ? `Ninguna coincide con «${q}».`
              : filtrando
                ? "Ninguna coincide con los filtros elegidos."
                : textos.ninguna}
        </p>
      ) : (
        // Renglones como la vista de lista de Mis aportes (2026-11-26, a pedido del usuario; antes una lista dividida).
        <ListaDeRenglones etiqueta={titulo}>
          {lista.map((e) => (
            <Renglon
              key={e.id}
              titulo={e.nombre}
              rotulo={conRotulo ? ORIGEN[e.origen] : undefined}
              detalles={[
                e.origen === "base" ? null : fecha.format(new Date(e.creadaEl)),
                soloOrigenes && e.origen === "usuario" && e.propuestaPor ? `Propuesta por ${e.propuestaPor.nombre}` : null,
                `${formatearNumero(e.personas)} ${e.personas === 1 ? "persona" : "personas"}`,
                conCampanas ? `${formatearNumero(e.campanas)} ${e.campanas === 1 ? "campaña" : "campañas"}` : null,
              ]}
              debajo={
                tematicas ? (
                  <p className="text-12 text-system-600">
                    {tematicas.porElemento[e.id]?.length ? (
                      <>
                        <span className="text-system-500">Supervisa: </span>
                        {tematicas.porElemento[e.id].map((t) => t.nombre).join(", ")}
                      </>
                    ) : (
                      <span className="text-warning-800">Sin temáticas: sus supervisores no reciben campañas nuevas</span>
                    )}
                  </p>
                ) : undefined
              }
              lateral={
                <>
                {tematicas ? (
                  <AsignarTematicas
                    especialidadId={e.id}
                    especialidad={e.nombre}
                    elegidas={(tematicas.porElemento[e.id] ?? []).map((t) => t.id)}
                    catalogo={tematicas.catalogo}
                    asignar={tematicas.asignar}
                  />
                ) : null}
                {e.origen !== "base" ? (
                  <EditarOBorrarDelCatalogo
                    id={e.id}
                    nombre={e.nombre}
                    personas={e.personas}
                    campanas={conCampanas ? e.campanas : null}
                    sustantivo={textos.sustantivo}
                    sinElDato={textos.sinElDato}
                    maximo={maximo}
                    editar={acciones.editar}
                    borrar={acciones.borrar}
                  />
                ) : null}
                </>
              }
            />
          ))}
        </ListaDeRenglones>
      )}
    </div>
  );
}
