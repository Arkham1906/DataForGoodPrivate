// Contenido de la bandeja de reportes (2026-10-12) de la moderación: /supervision/reportes (usuario con rol de
// supervisor, «Amonestaciones»). El SuperUsuario la tuvo en /supervisar/reportes (modo supervisor) hasta el
// 2026-12-14; desde entonces sus reportes salen en Usuarios › Reportes de conducta (/reportes-y-apelaciones), que usa
// casosDeReportes() y ListaDeReportes de aquí. Reportes de campañas (contra su creador) y de aportes (contra quien los envió).
// Server Component; la página de cada zona comprueba antes la sesión (exigirModerador).
// Datos: listarReportes() y contarReportesPendientes() (lib/reportes/reportes.ts), sin los reportes contra el
// supervisor que modera; los reportes de aportes solo se muestran a quien supervisa esa campaña.
// ?estado=resueltos muestra los ya resueltos. La lista agrupada por caso está en
// ListaDeReportes (cliente). Acciones: "Elegir sanción para <persona>" lleva a .../sanciones/[usuarioId]?reportes=<clave>
// (aviso, suspensión o baneo, y resuelve los reportes); "Descartar" en BotonDescartar.

import { Aviso, Encabezado, formatearNumero } from "@/components/sistema/ui";
import { contarReportesPendientes, listarReportes, type FiltroDeReportes } from "@/lib/reportes/reportes";
import { cuentaDelModerador, type Moderador } from "@/lib/moderacion/moderador";
import { nombreDeReporte, type ZonaDeModeracion } from "@/lib/moderacion/rutas";
import { formatearFechaYHora } from "@/lib/usuarios/directorio";
import ListaDeReportes, { type GrupoParaLista } from "./ListaDeReportes";
import PestanasDeSupervision from "@/components/supervision/PestanasDeSupervision";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import { busquedaDeLaUrl, coincideConLaBusqueda, cuantosDeCuantos, opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import { MOTIVOS_DE_REPORTE_DE_APORTE, MOTIVOS_DE_REPORTE_DE_CAMPANA } from "@/lib/reportes/motivos";

const NOMBRE_DE_SANCION: Record<string, string> = {
  STRIKE: "Aviso",
  SUSPENSION_TEMPORAL: "Suspensión",
  BANEO_DE_CAMPANA: "Baneo",
};

const MOTIVOS_DE_AMONESTACION = [...new Set([...MOTIVOS_DE_REPORTE_DE_CAMPANA, ...MOTIVOS_DE_REPORTE_DE_APORTE])];
const SIN_MOTIVO_DE_LISTA = "sin-motivo";

export type FiltrosDeLaBandeja = { q?: string; tipo?: string; motivo?: string };

/**
 * Los casos de reportes (campañas y aportes) de una zona, ya filtrados y listos para ListaDeReportes, y cuántos hay
 * pendientes. `total` son los casos antes de los filtros.
 */
export async function casosDeReportes(
  zona: ZonaDeModeracion,
  moderador: Moderador,
  estado: string | undefined,
  filtros: FiltrosDeLaBandeja = {},
): Promise<{ filtro: FiltroDeReportes; total: number; casos: GrupoParaLista[]; pendientes: { reportes: number; casos: number } }> {
  const filtro: FiltroDeReportes = estado === "resueltos" ? "resueltos" : "pendientes";
  const esAmonestacion = zona === "supervision";
  const propia = cuentaDelModerador(moderador);
  const supervisorId = zona === "supervision" && moderador.tipo === "usuario" ? moderador.usuarioId : null;

  const [grupos, pendientes] = await Promise.all([
    listarReportes(filtro, propia, supervisorId),
    contarReportesPendientes(propia, supervisorId),
  ]);

  const q = busquedaDeLaUrl(filtros.q);
  const tipo = opcionDeLaUrl(filtros.tipo, ["campana", "aporte"] as const);
  const motivo = esAmonestacion ? opcionDeLaUrl(filtros.motivo, [...MOTIVOS_DE_AMONESTACION, SIN_MOTIVO_DE_LISTA]) : "";
  const filtrados = grupos.filter(
    (g) =>
      (!tipo || g.tipo === tipo) &&
      (!motivo || g.reportes.some((reporte) => {
        const categoria = reporte.motivo && MOTIVOS_DE_AMONESTACION.includes(reporte.motivo) ? reporte.motivo : SIN_MOTIVO_DE_LISTA;
        return categoria === motivo;
      })) &&
      coincideConLaBusqueda(
        q,
        g.campana.nombre,
        g.reportado?.nombre,
        g.aporteId,
        ...g.reportes.flatMap((r) => [r.motivo, r.descripcion, r.quien]),
      ),
  );

  const casos: GrupoParaLista[] = filtrados.map((g) => ({
    clave: g.clave,
    tipo: g.tipo,
    campana: g.campana,
    aporteId: g.aporteId,
    reportado: g.reportado,
    enTicket: g.enTicket ?? false,
    reportes: g.reportes.map((r) => ({
      id: r.id,
      quien: r.quien,
      motivo: r.motivo,
      descripcion: r.descripcion,
      fechaTexto: formatearFechaYHora(r.fecha),
      fechaISO: r.fecha.toISOString(),
      actualizacionISO: r.actualizacion.toISOString(),
      actualizacionTexto: formatearFechaYHora(r.actualizacion),
      estado: r.estado,
      resueltoTexto: r.resueltoEn ? formatearFechaYHora(r.resueltoEn) : null,
      nota: r.nota,
      sancion: r.sancion ? (NOMBRE_DE_SANCION[r.sancion.tipo] ?? r.sancion.tipo) : null,
      dias: r.sancion?.dias ?? null,
    })),
  }));
  return { filtro, total: grupos.length, casos, pendientes };
}

export default async function PantallaDeReportes({
  zona,
  moderador,
  estado,
  filtros = {},
}: {
  zona: ZonaDeModeracion;
  moderador: Moderador;
  /** ?estado= de la URL: "resueltos" o nada (pendientes). */
  estado?: string;
  filtros?: FiltrosDeLaBandeja;
}) {
  const singular = nombreDeReporte(zona, 1);
  const plural = nombreDeReporte(zona, 2);
  const esAmonestacion = zona === "supervision";
  const propia = cuentaDelModerador(moderador);
  const { filtro, total, casos: paraLista, pendientes } = await casosDeReportes(zona, moderador, estado, filtros);

  return (
    <div>
      {/* Las pestañas del Modo supervisor (PestanasDeModeracion) se quitaron con él el 2026-12-14. */}
      {esAmonestacion && <PestanasDeSupervision />}

      <Encabezado
        titulo={zona === "supervision" ? "Amonestaciones" : "Reportes"}
        descripcion={`Lo que reportaron las personas sobre campañas y aportes, agrupado por caso. Elige una sanción para la persona reportada o descarta ${esAmonestacion ? "la" : "el"} ${singular}.`}
        subtitulo={
          pendientes.reportes === 0
            ? `Sin ${plural} pendientes`
            : `${formatearNumero(pendientes.reportes)} ${nombreDeReporte(zona, pendientes.reportes)} ${pendientes.reportes === 1 ? "pendiente" : "pendientes"} en ${formatearNumero(pendientes.casos)} ${pendientes.casos === 1 ? "caso" : "casos"}`
        }
      />

      <FiltrosEnLaUrl
        // El acomodo en dos filas es del panel del SuperUsuario (2026-11-29); el supervisor con cuenta sigue con el de antes.
        tituloPanelMovil={`Filtros de ${plural}`}
        busqueda={{ etiqueta: `Buscar ${plural}`, placeholder: "Buscar por campaña, persona o motivo" }}
        listas={[
          {
            clave: "estado",
            etiqueta: `Estado ${esAmonestacion ? "de la" : "del"} ${singular}`,
            todas: "Estado: pendientes",
            opciones: [{ valor: "resueltos", etiqueta: esAmonestacion ? "Resueltas" : "Resueltos" }],
          },
          {
            clave: "tipo",
            etiqueta: "Filtrar por qué se reportó",
            todas: "Campañas y aportes",
            opciones: [
              { valor: "campana", etiqueta: "Solo campañas" },
              { valor: "aporte", etiqueta: "Solo aportes" },
            ],
          },
          ...(esAmonestacion ? [{
            clave: "motivo",
            etiqueta: "Filtrar por motivo del reporte",
            todas: "Cualquier motivo",
            opciones: [
              ...MOTIVOS_DE_AMONESTACION.map((motivo) => ({ valor: motivo, etiqueta: motivo })),
              { valor: SIN_MOTIVO_DE_LISTA, etiqueta: "Sin motivo de lista" },
            ],
          }] : []),
        ]}
        className="mb-4"
      />

      {total === 0 ? (
        <p className="py-7 text-13 text-system-600">
          {filtro === "pendientes" ? `No hay ${plural} por revisar.` : `Todavía no se ha resuelto ${esAmonestacion ? "ninguna" : "ningún"} ${singular}.`}
        </p>
      ) : paraLista.length === 0 ? (
        <p className="py-7 text-13 text-system-600">{esAmonestacion ? "Ninguna" : "Ningún"} {singular} coincide con los filtros.</p>
      ) : (
        <>
          {paraLista.length < total && (
            <p className="mb-3 text-12 text-system-500">{cuantosDeCuantos(paraLista.length, total)} casos</p>
          )}
          <ListaDeReportes zona={zona} grupos={paraLista} />
        </>
      )}

      {!esAmonestacion && <Aviso tono="neutro" className="mt-5">
        Una campaña la reporta cualquier persona con cuenta que no la creó (va contra su creador); un aporte, quien
        creó la campaña o un revisor (va contra quien lo envió). La persona reportada no se entera ni sabe quién
        la reportó: si das el aviso, recibe solo el aviso, que queda en el registro de sanciones. Escala de
        avisos: 1.º mensaje, 2.º suspensión de 2 días, 3.º de 7 días, 4.º baneo y correo a la lista negra.
        El historial conserva los reportes agrupados por caso.{propia ? ` ${esAmonestacion ? "Las" : "Los"} ${plural} contra ti no aparecen aquí: los atiende el SuperUsuario.` : ""}
      </Aviso>}
    </div>
  );
}
