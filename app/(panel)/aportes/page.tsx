// Pantalla /aportes (SCR-WEB-14): bandeja de aportes de toda la plataforma vista por el SuperUsuario.
// Acceso: sesión raíz (layout de (panel) + exigirSesionRoot()). Server Component.
// Datos: lib/aportes/bandeja.ts. Filtros en la URL (?q=, ?campana=, ?etapa=, ?pagina=).
// Más filtros (2026-12-06, a pedido del usuario: "filtrar por fecha, tipo de dato, etc."): ?tipo= (tipo de dato),
// ?tematica= (de la campaña), ?origen=cuenta|anonimo y ?desde= / ?hasta= (día de envío en hora de Tepic, AAAA-MM-DD).
// Todos cuentan también en el número de cada pestaña de estado.
// Como Mis aportes (2026-12-15, a pedido del usuario): pestañas Todos los aportes · En revisión · Aceptados ·
// Rechazados con los aportes uno por uno (tarjetas.tsx: lista o cuadrícula, ?orden=, ?cantidad=) y «Por usuario»
// (?etapa=por-usuario), la lista agrupada por persona de antes (2026-10-08, lista.tsx). Cada pestaña lleva su número
// (pestanas.tsx, contarPorEtapa) y escribe ?etapa=.
// En la lista, solo origen, etapa y miniatura; el contenido completo y la campaña, al abrir el aporte (2026-12-15).
// «Eliminados» (2026-12-06, a pedido del usuario): ?etapa=eliminados lista los aportes que borró quien los envió
// (eliminados.tsx, tabla aportes_eliminados), con los mismos filtros. No cuentan en «Todos»: ya no son aportes.
// «Borrar» (2026-12-14, a pedido del usuario): cada aporte del listado lleva el botón, con motivo y aviso a la persona
// (components/aportes/BotonBorrarAporte).
// "Volver a la campaña" (2026-11-23) solo si se llegó desde la ficha de una campaña (components/sistema/Volver).

import type { Metadata } from "next";

import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import OrdenEnLaUrl from "@/components/sistema/OrdenEnLaUrl";
import Subtabs from "@/components/sistema/subtabs";
import { Aviso, Encabezado, Volver, formatearNumero } from "@/components/sistema/ui";
import CantidadPorPagina from "@/components/ui/CantidadPorPagina";
import PaginacionEnLaUrl from "@/components/ui/PaginacionEnLaUrl";
import {
  PESTANAS_APORTES,
  buscarAportes,
  buscarAportesPorParticipante,
  contarAportesEliminados,
  listarAportesEliminados,
  ORDENES_DE_LA_BANDEJA,
  ORIGENES_DE_APORTE,
  campanaTieneRevisor,
  contarPorEtapa,
  esFiltroDeEtapa,
  listarCampanasConAportes,
  listarTematicasConAportes,
} from "@/lib/aportes/bandeja";
import { cantidadDeAportes } from "@/lib/campanas/paginacion";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { exigirSesionRoot } from "@/lib/supervision/root";
import AportesEliminados from "./eliminados";
import ListaPorUsuario from "./lista";
import PestanasDeEtapa from "./pestanas";
import TarjetasDeAportes, { SelectorDeVistaDelPanel } from "./tarjetas";

export const metadata: Metadata = { title: "Listado de aportes" };
export const dynamic = "force-dynamic";

type Busqueda = {
  q?: string;
  campana?: string;
  etapa?: string;
  pagina?: string;
  cantidad?: string;
  tipo?: string;
  tematica?: string;
  origen?: string;
  desde?: string;
  hasta?: string;
  orden?: string;
};

/** Qué se ve en cada pestaña (valor de ?etapa=). */
const TEXTOS = {
  todos: { descripcion: "Abre un aporte para ver su estado y sus detalles.", vacia: "Todavía no hay aportes." },
  pendientes: { descripcion: "Esperan la decisión de quien creó la campaña o de su revisor.", vacia: "No hay aportes en revisión." },
  aceptado: { descripcion: "Ya cuentan para la meta de su campaña.", vacia: "Todavía no hay aportes aceptados." },
  rechazado: { descripcion: "No se aceptaron. Abre cada uno para ver el motivo.", vacia: "No hay aportes rechazados." },
  "por-usuario": { descripcion: "Haz clic en una persona para ver sus aportes.", vacia: "Todavía nadie ha enviado aportes." },
  eliminados: {
    descripcion: "Los borró quien los envió o tú. Solo tú ves este registro. Los archivos se borran, salvo los de aportes aceptados.",
    vacia: "Nadie ha eliminado un aporte todavía.",
  },
} as const;

export default async function BandejaDeAportesPage({ searchParams }: { searchParams: Promise<Busqueda> }) {
  await exigirSesionRoot();
  const sp = await searchParams;
  const porPagina = cantidadDeAportes(sp.cantidad);
  const etapa = esFiltroDeEtapa(sp.etapa);
  const elegida = sp.etapa === "eliminados" || sp.etapa === "por-usuario" ? sp.etapa : etapa ?? "todos";
  // Todos los filtros menos la etapa: con ellos sale el número de cada pestaña.
  const sinEtapa = {
    q: sp.q,
    campanaId: sp.campana,
    tipo: sp.tipo,
    tematica: sp.tematica,
    origen: sp.origen,
    desde: sp.desde,
    hasta: sp.hasta,
  };

  const hayFiltros = Object.values(sinEtapa).some(Boolean);

  const [campanas, tematicas, cuantos, cuantosEliminados] = await Promise.all([
    listarCampanasConAportes(),
    listarTematicasConAportes(),
    contarPorEtapa(sinEtapa),
    contarAportesEliminados(sinEtapa),
  ]);
  const total = elegida === "eliminados" ? cuantosEliminados : elegida === "por-usuario" ? cuantos.participantes : cuantos[elegida];
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  // Una página que ya no existe (se borró el último de la lista) muestra la última.
  const pagina = Math.min(paginas, Math.max(1, Math.trunc(Number(sp.pagina ?? 1)) || 1));
  const desde = (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);
  const enPagina = { ...sinEtapa, pagina, porPagina };

  const pestanas = [
    { clave: "todos", titulo: "Todos los aportes", cantidad: cuantos.todos },
    // "En revisión" junta la primera instancia y la espera del creador (pendiente y espera_final).
    { clave: "pendientes", titulo: "En revisión", cantidad: cuantos.pendientes },
    { clave: "aceptado", titulo: "Aceptados", cantidad: cuantos.aceptado },
    { clave: "rechazado", titulo: "Rechazados", cantidad: cuantos.rechazado },
    { clave: "por-usuario", titulo: "Por usuario", cantidad: cuantos.participantes },
    // Los que borró quien los envió (2026-12-06) o el SuperUsuario (2026-12-14): solo los ve el SuperUsuario.
    { clave: "eliminados", titulo: "Eliminados", cantidad: cuantosEliminados },
  ];
  const nombre = elegida === "por-usuario" ? "participantes" : "aportes";
  const unoPorUno = elegida !== "por-usuario" && elegida !== "eliminados";

  const lista = total === 0 ? null
    : elegida === "eliminados" ? <AportesEliminados eliminados={(await listarAportesEliminados(enPagina)).eliminados} />
    : elegida === "por-usuario" ? <ListaPorUsuario grupos={(await buscarAportesPorParticipante(enPagina)).grupos} />
    : <TarjetasDeAportes aportes={await buscarAportes({ ...enPagina, etapa, orden: sp.orden })} />;

  const campana = campanas.find((c) => c.id === sp.campana);
  const conRevisor = campana ? await campanaTieneRevisor(campana.id) : null;

  return (
    <div>
      {/* 2026-11-23: abierta desde "Ver aportes recibidos" de una campaña, regresa a ella. Desde el menú no sale. */}
      <Volver href={campana ? `/sistema/campanas/${campana.id}` : "/sistema/campanas"} soloSiVieneDe={"^/sistema/campanas/\\d+$"}>
        Volver a la campaña
      </Volver>
      <Subtabs pestanas={PESTANAS_APORTES} etiquetaAria="Secciones de aportes" apariencia="carpeta" />

      <Encabezado
        titulo="Aportes recibidos"
        descripcion="Consulta los aportes de toda la plataforma por estado o por persona, y filtra por campaña, tipo de dato, temática o fecha."
        subtitulo={campana ? campana.nombre : "Todas las campañas"}
      />

      <PestanasDeEtapa pestanas={pestanas} elegida={elegida}>
        <FiltrosEnLaUrl
          tituloPanelMovil="Filtros de aportes"
          busqueda={{ etiqueta: "Buscar aportes", placeholder: "Buscar por participante o campaña" }}
          listas={[
            { clave: "campana", etiqueta: "Filtrar por campaña", todas: "Campaña: todas", opciones: campanas.map((c) => ({ valor: c.id, etiqueta: c.nombre })) },
            {
              clave: "tipo",
              etiqueta: "Filtrar por tipo de dato",
              todas: "Tipo de dato: todos",
              opciones: Object.entries(NOMBRE_DE_TIPO).map(([valor, etiqueta]) => ({ valor, etiqueta })),
            },
            {
              clave: "tematica",
              etiqueta: "Filtrar por temática de la campaña",
              todas: "Temática: todas",
              opciones: tematicas.map((t) => ({ valor: t, etiqueta: t })),
            },
            {
              clave: "origen",
              etiqueta: "Filtrar por participante con o sin cuenta",
              todas: "Participantes: todos",
              opciones: ORIGENES_DE_APORTE.map((o) => ({ valor: o.valor, etiqueta: o.etiqueta })),
            },
          ]}
          fechas={{ etiqueta: "Enviado" }}
          extra={<>
            <CantidadPorPagina servidor nombre={elegida === "por-usuario" ? "Participantes" : "Aportes"} presentacion="barra" />
            {unoPorUno && <>
              <OrdenEnLaUrl opciones={ORDENES_DE_LA_BANDEJA} className="w-52" compacto />
              <SelectorDeVistaDelPanel enBarra />
            </>}
          </>}
        />

        {conRevisor === true ? (
          <Aviso tono="info" className="mb-4">
            Esta campaña tiene revisor de aportes: los marcados como &quot;Espera final&quot; ya pasaron la primera
            instancia y esperan la decisión del creador.
          </Aviso>
        ) : conRevisor === false ? (
          <Aviso tono="aviso" className="mb-4">
            Esta campaña no tiene revisor de aportes: los envíos llegan al creador sin filtro previo. Asignar uno le toca
            al creador de la campaña.
          </Aviso>
        ) : null}

        <p className="mb-3 text-12 text-system-600">{TEXTOS[elegida].descripcion}</p>
        {lista ? (
          <>
            {lista}
            <p role="status" className="mt-4 text-center text-12 text-system-600">
              Mostrando {formatearNumero(desde)}–{formatearNumero(hasta)} de {formatearNumero(total)} {nombre} · Página {pagina} de {paginas}
            </p>
            <PaginacionEnLaUrl pagina={pagina} paginas={paginas} total={total} nombre={nombre} />
          </>
        ) : (
          <p className="rounded-lg border border-dashed border-system-300 p-6 text-sm text-system-600">
            {hayFiltros ? `Ningún ${elegida === "por-usuario" ? "participante" : "aporte"} coincide con los filtros.` : TEXTOS[elegida].vacia}
          </p>
        )}
      </PestanasDeEtapa>

      <Aviso className="mt-5">
        Abre un aporte para ver su contenido y de qué trata su campaña antes de decidir si se queda. Puedes borrar
        cualquiera con un motivo.
      </Aviso>
    </div>
  );
}
