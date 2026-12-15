// Pantalla de Temáticas del panel en tres pestañas (2026-12-13, a pedido del usuario: «temáticas del sistema, propuestas
// por el usuario y creadas por el superusuario», como las de Especialidades): «Sistema» (/sistema/tematicas, origen
// base), «Usuarios» (/sistema/tematicas/propuestas, origen usuario, con las pendientes arriba) y «Creadas»
// (/sistema/tematicas/creadas, origen panel, con el formulario «Nueva temática»). Cada pestaña lleva su número con la
// búsqueda aplicada y la marca roja si alguna de sus temáticas o subtemáticas espera revisión. Antes era una sola
// lista con el rótulo del origen en cada renglón. Server Component: exige la sesión raíz (cada página la pasa por aquí).
//
// Historia de la pantalla (antes en page.tsx):
// Pantalla /sistema/tematicas: catálogo de temáticas (2026-10-07). Las base y las que salen de lo
// que escriben los usuarios sobre sus gustos (lib/tematicas/analizar.ts). El SuperUsuario oculta las
// que no deben ofrecerse (groserías que pasaron el filtro, palabras sin sentido) o las vuelve a mostrar.
// Desde el 2026-10-19 las nuevas de usuarios entran pendientes (arriba de todo): Aprobar o Rechazar
// en BotonesDeRevision (revisarTematica); desde el 2026-10-22 rechazar la borra del catálogo
// (antes quedaba "Rechazada" con "Aprobar"). El menú lleva el número de pendientes. Desde el
// 2026-10-20 el texto ya no crea temáticas: solo quedan por revisar las que se crearon antes.
// Server Component. Acceso: sesión raíz. Datos: lib/tematicas/catalogo.ts. Búsqueda con ?q=.
// Acción: cambiarVisibilidadDeTematica (lib/tematicas/acciones-tematicas.ts), en BotonDeVisibilidad.
// Desde el 2026-10-26 el SuperUsuario crea temáticas (NuevaTematica, origen "panel") y edita o borra
// las que no son base desde "Más" (EditarOBorrar): renombrar las cambia en perfiles y campañas; no se
// borra una que usan campañas. Las base solo se ocultan.
// Desde el 2026-10-27 cada temática despliega sus etiquetas (subtemáticas; EtiquetasDeTematica): el
// SuperUsuario las crea, edita, borra, oculta, y aprueba o rechaza las que propusieron los creadores.
// Desde el 2026-10-29 los usuarios proponen temáticas desde su perfil y al crear o editar una campaña
// (pendientes, con quién la propuso). Si se rechaza una que usan campañas, BotonesDeRevision pide a qué
// temática aprobada pasan (tematicasVisibles).

import Subtabs from "@/components/sistema/subtabs";
import Tag from "@/components/sistema/Tag";
import { MarcaDelUsuario } from "@/components/pendientes/PendientesDelUsuario";
import { ListaDeRenglones, Renglon } from "@/components/sistema/Renglones";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import { Encabezado, formatearNumero } from "@/components/sistema/ui";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { listarTematicasDelPanel, tematicasVisibles, type OrigenDeTematica } from "@/lib/tematicas/catalogo";
import { listarEtiquetasDelPanel } from "@/lib/etiquetas/catalogo";
import LetreroPorRevisar from "./LetreroPorRevisar";
import EtiquetasDeTematica from "./EtiquetasDeTematica";
import { ZONA_DE_CAMPANAS } from "@/lib/campaign-date";
import BotonDeVisibilidad from "./BotonDeVisibilidad";
import BotonesDeRevision from "./BotonesDeRevision";
import EditarOBorrar from "./EditarOBorrar";
import NuevaTematica from "./NuevaTematica";

export type VistaDeTematicas = "sistema" | "propuestas" | "creadas";

const COMUN =
  "Cada temática tiene sus subtemáticas (como Perros o Gatos en Protección animal): las creas aquí o las proponen los usuarios (al hacer su campaña o en sus intereses), y quedan por revisar; si rechazas una, se borra y se quita de las campañas y los perfiles que la tenían. Una oculta deja de ofrecerse, pero no se quita de los perfiles ni de las campañas que ya la tienen.";

/** Las tres pestañas (2026-12-13, a pedido del usuario): una por origen de la temática. `pestana` es corta a propósito:
 * en el teléfono cada pestaña de carpeta mide 116 px y con el número y la marca «!» «Del sistema» y «Propuestas» se
 * partían a media palabra; el título (`etiqueta`) lleva el nombre completo. */
export const VISTAS_DE_TEMATICAS: Record<
  VistaDeTematicas,
  { href: string; etiqueta: string; pestana: string; origen: OrigenDeTematica; subtitulo: string; ninguna: string }
> = {
  sistema: {
    href: "/sistema/tematicas",
    etiqueta: "Temáticas del sistema",
    pestana: "Sistema",
    origen: "base",
    subtitulo: `Las temáticas que trae DataForGood: intereses de los perfiles y temáticas de las campañas. No se editan ni se borran, solo se ocultan. ${COMUN}`,
    ninguna: "No hay temáticas del sistema.",
  },
  propuestas: {
    href: "/sistema/tematicas/propuestas",
    etiqueta: "Temáticas propuestas por usuarios",
    pestana: "Usuarios",
    origen: "usuario",
    subtitulo: `Las que proponen los usuarios desde su perfil o al crear una campaña. Quedan por revisar (arriba): solo las tiene quien las propuso hasta que las apruebas; si la rechazas, se borra y se quita de su perfil, y si alguna campaña la usa eliges a qué temática pasa. Las aprobadas se editan, borran u ocultan como las creadas aquí. ${COMUN}`,
    ninguna: "Nadie ha propuesto una temática.",
  },
  creadas: {
    href: "/sistema/tematicas/creadas",
    etiqueta: "Temáticas creadas por el SuperUsuario",
    pestana: "Creadas",
    origen: "panel",
    subtitulo: `Las que creaste en el panel. Se ofrecen desde que las creas; puedes editarlas (cambian en perfiles y campañas), ocultarlas o borrarlas si ninguna campaña las usa. ${COMUN}`,
    ninguna: "Todavía no has creado temáticas.",
  },
};

const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios);

const fecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: ZONA_DE_CAMPANAS });

export default async function PantallaDeTematicas({ vista, q }: { vista: VistaDeTematicas; q: string }) {
  await exigirSesionRoot();
  const [todas, etiquetas, aprobadas] = await Promise.all([
    listarTematicasDelPanel(q),
    listarEtiquetasDelPanel(),
    tematicasVisibles(),
  ]);
  const actual = VISTAS_DE_TEMATICAS[vista];
  const tematicas = todas.filter((t) => t.origen === actual.origen);
  // Cada pestaña con su número (con la búsqueda) y la marca roja si alguna de sus temáticas o subtemáticas espera revisión.
  const pestanas = (Object.values(VISTAS_DE_TEMATICAS) as (typeof VISTAS_DE_TEMATICAS)[VistaDeTematicas][]).map((v) => {
    const suyas = todas.filter((t) => t.origen === v.origen);
    return {
      href: v.href,
      etiqueta: v.pestana,
      cantidad: suyas.length,
      pendientes: {
        claves: suyas.flatMap((t) => [`tematica-${t.id}`, ...(etiquetas.get(t.id) ?? []).map((e) => `subtematica-${e.id}`)]),
      },
    };
  });
  // Solo las de las temáticas que salen con la búsqueda (2026-12-13, a pedido del usuario; antes contaba todas).
  const etiquetasPorRevisar = tematicas.flatMap((t) => etiquetas.get(t.id) ?? []).filter((e) => !e.aprobada).length;
  const ocultas = tematicas.filter((t) => t.oculta).length;
  const pendientes = tematicas.filter((t) => !t.aprobada && !t.oculta).length;

  return (
    <div>
      <Subtabs etiquetaAria="Secciones de temáticas" pestanas={pestanas} apariencia="carpeta" />
      <Encabezado titulo={actual.etiqueta} subtitulo={actual.subtitulo} />

      {/* Lo que se crea aquí es origen «panel»: el formulario va solo en su pestaña. */}
      {vista === "creadas" ? <NuevaTematica /> : null}

      {/* Búsqueda como en el resto del panel (2026-11-29, a pedido del usuario): a todo el ancho y se aplica sola al
          dejar de escribir (antes un formulario con Enter, de 320 px); las cifras van debajo. */}
      <FiltrosEnLaUrl busqueda={{ etiqueta: "Buscar temática", placeholder: "Buscar temática" }} className="mb-2" />
      <div className="mb-4">
        <p className="font-mono text-12 text-system-500">
          {/* En singular con 1 (2026-12-13, a pedido del usuario: decía «1 encontradas», «1 creadas aquí»). «Por revisar»
              solo en Propuestas: las del sistema y las creadas aquí nacen aprobadas. */}
          {[
            `${formatearNumero(tematicas.length)} ${q ? plural(tematicas.length, "encontrada", "encontradas") : "en total"}`,
            vista === "propuestas" ? `${formatearNumero(pendientes)} por revisar` : null,
            `${formatearNumero(ocultas)} ${plural(ocultas, "oculta", "ocultas")}`,
            `${formatearNumero(etiquetasPorRevisar)} ${plural(etiquetasPorRevisar, "subtemática", "subtemáticas")} por revisar`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      {tematicas.length === 0 ? (
        <p className="py-7 text-13 text-system-600">{q ? `Ninguna temática coincide con «${q}».` : actual.ninguna}</p>
      ) : (
        // Renglones como la vista de lista de Mis aportes (2026-11-26, a pedido del usuario; antes una lista dividida).
        // Las subtemáticas se despliegan en la misma tarjeta, bajo el renglón (`pie`).
        <ListaDeRenglones etiqueta={actual.etiqueta}>
          {tematicas.map((t) => (
            <Renglon
              key={t.id}
              titulo={
                <>
                  <span className={t.oculta ? "text-system-500 line-through" : undefined}>{t.nombre}</span>
                  {t.aprobada ? null : <LetreroPorRevisar />}
                </>
              }
              aviso={
                <MarcaDelUsuario
                  claves={[`tematica-${t.id}`, ...(etiquetas.get(t.id) ?? []).map((e) => `subtematica-${e.id}`)]}
                  enEsquina
                />
              }
              // Sin rótulo de origen (2026-12-13): cada pestaña ya es de un solo origen.
              detalles={[
                t.origen === "base" ? null : fecha.format(new Date(t.creadaEl)),
                `${formatearNumero(t.personas)} ${t.personas === 1 ? "persona" : "personas"}`,
                // Solo las activas (2026-11-09, decisión del usuario); el total sigue valiendo para editar o borrar.
                `${formatearNumero(t.campanasActivas)} ${t.campanasActivas === 1 ? "campaña activa" : "campañas activas"}`,
              ]}
              lateral={
                <>
                  {t.bloqueada ? <Tag tone="warn">Bloqueada por el filtro</Tag> : null}
                  {t.aprobada ? (
                    <>
                      {t.oculta ? <Tag tone="warn">Oculta</Tag> : null}
                      <BotonDeVisibilidad id={t.id} nombre={t.nombre} oculta={t.oculta} />
                    </>
                  ) : (
                    <>
                      <BotonesDeRevision
                        id={t.id}
                        nombre={t.nombre}
                        campanas={t.campanas}
                        reemplazos={aprobadas.filter((a) => a !== t.nombre)}
                      />
                    </>
                  )}
                  {t.origen !== "base" ? (
                    <EditarOBorrar id={t.id} nombre={t.nombre} personas={t.personas} campanas={t.campanas} />
                  ) : null}
                </>
              }
              pie={
                // Una pendiente solo muestra sus etiquetas si alguien propuso alguna (2026-10-29): se revisan junto con ella.
                t.aprobada || (etiquetas.get(t.id)?.length ?? 0) > 0 ? (
                  <EtiquetasDeTematica tematicaId={t.id} tematica={t.nombre} etiquetas={etiquetas.get(t.id) ?? []} />
                ) : null
              }
            />
          ))}
        </ListaDeRenglones>
      )}
    </div>
  );
}
