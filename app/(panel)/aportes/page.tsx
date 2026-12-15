import CantidadPorPagina from "@/components/ui/CantidadPorPagina";
import { cantidadDeAportes } from "@/lib/campanas/paginacion";
// Pantalla /aportes (SCR-WEB-14): bandeja de aportes de toda la plataforma vista por el SuperUsuario.
// Acceso: sesión raíz (layout de (panel) + exigirSesionRoot()). Server Component.
// Datos: lib/aportes/bandeja.ts. Filtros en la URL (?q=, ?campana=, ?etapa=, ?pagina=).
// Más filtros (2026-12-06, a pedido del usuario: "filtrar por fecha, tipo de dato, etc."): ?tipo= (tipo de dato),
// ?tematica= (de la campaña), ?origen=cuenta|anonimo y ?desde= / ?hasta= (día de envío en hora de Tepic, AAAA-MM-DD).
// Todos cuentan también en el número de cada pestaña de estado.
// Por estado (2026-11-29, a pedido del usuario): pestañas Todos · En revisión · Aprobados · Rechazados con su número
// (pestanas.tsx, contarPorEtapa); escriben ?etapa= y reemplazan el select "Estado" de la barra.
// Solo consulta: origen, etapa y miniaturas de cada aporte, sin la descripción completa.
// Agrupada por persona (2026-10-08): la lista desplegable está en lista.tsx (cliente).
// «Eliminados» (2026-12-06, a pedido del usuario): ?etapa=eliminados lista los aportes que borró quien los envió
// (eliminados.tsx, tabla aportes_eliminados), con los mismos filtros. No cuentan en «Todos»: ya no son aportes.
// «Borrar» (2026-12-14, a pedido del usuario): cada aporte del listado lleva el botón, con motivo y aviso a la persona
// (components/aportes/BotonBorrarAporte).
// "Volver a la campaña" (2026-11-23) solo si se llegó desde la ficha de una campaña (components/sistema/Volver).

import type { Metadata } from "next";

import Subtabs from "@/components/sistema/subtabs";
import { Aviso, Encabezado, Paginacion, Volver, formatearNumero } from "@/components/sistema/ui";
import {
  PESTANAS_APORTES,
  buscarAportesPorParticipante,
  contarAportesEliminados,
  listarAportesEliminados,
  ORIGENES_DE_APORTE,
  campanaTieneRevisor,
  contarPorEtapa,
  esFiltroDeEtapa,
  listarCampanasConAportes,
  listarTematicasConAportes,
} from "@/lib/aportes/bandeja";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { exigirSesionRoot } from "@/lib/supervision/root";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import AportesEliminados from "./eliminados";
import ListaDeAportes from "./lista";
import PestanasDeEtapa from "./pestanas";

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
};

const BASE = "/aportes";

export default async function BandejaDeAportesPage({ searchParams }: { searchParams: Promise<Busqueda> }) {
  await exigirSesionRoot();
  const sp = await searchParams;
  const porPagina = cantidadDeAportes(sp.cantidad);
  const etapa = esFiltroDeEtapa(sp.etapa);
  const verEliminados = sp.etapa === "eliminados";
  const pagina = Math.max(1, Number(sp.pagina ?? 1) || 1);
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

  const [{ grupos, totalDeGrupos }, campanas, tematicas, cuantos, cuantosEliminados, { eliminados, total: totalEliminados }] =
    await Promise.all([
      verEliminados ? Promise.resolve({ grupos: [], totalDeGrupos: 0 }) : buscarAportesPorParticipante({ ...sinEtapa, etapa, pagina, porPagina }),
      listarCampanasConAportes(),
      listarTematicasConAportes(),
      contarPorEtapa(sinEtapa),
      contarAportesEliminados(sinEtapa),
      verEliminados ? listarAportesEliminados({ ...sinEtapa, pagina, porPagina }) : Promise.resolve({ eliminados: [], total: 0 }),
    ]);
  const total = verEliminados ? totalEliminados : totalDeGrupos;
  const pestanas = [
    { clave: "todos", titulo: "Todos", cantidad: cuantos.todos },
    // "En revisión" junta la primera instancia y la espera del creador (pendiente y espera_final).
    { clave: "pendientes", titulo: "En revisión", cantidad: cuantos.pendientes, avisoPendiente: true },
    { clave: "aceptado", titulo: "Aprobados", cantidad: cuantos.aceptado, punto: "bg-success-500" },
    { clave: "rechazado", titulo: "Rechazados", cantidad: cuantos.rechazado, punto: "bg-error-500" },
    // Los que borró quien los envió (2026-12-06) o el SuperUsuario (2026-12-14): solo los ve el SuperUsuario.
    { clave: "eliminados", titulo: "Eliminados", cantidad: cuantosEliminados, punto: "bg-system-400" },
  ];
  const elegida = verEliminados ? "eliminados" : etapa ?? "todos";
  const nombreDeLaPestana = { todos: "", pendientes: " en revisión", aceptado: " aprobados", rechazado: " rechazados", eliminados: " eliminados" }[elegida];

  const campana = campanas.find((c) => c.id === sp.campana);
  const conRevisor = campana ? await campanaTieneRevisor(campana.id) : null;

  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const desde = (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);

  function enlaceDePagina(numero: number) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      if (v && k !== "pagina" && k !== "etapa") params.set(k, v);
    }
    if (verEliminados) params.set("etapa", "eliminados");
    else if (etapa) params.set("etapa", etapa);
    if (numero > 1) params.set("pagina", String(numero));
    const qs = params.toString();
    return qs ? `${BASE}?${qs}` : BASE;
  }

  return (
    <div>
      {/* 2026-11-23: abierta desde "Ver aportes recibidos" de una campaña, regresa a ella. Desde el menú no sale. */}
      <Volver href={campana ? `/sistema/campanas/${campana.id}` : "/sistema/campanas"} soloSiVieneDe={"^/sistema/campanas/\\d+$"}>
        Volver a la campaña
      </Volver>
      <Subtabs pestanas={PESTANAS_APORTES} etiquetaAria="Secciones de aportes" apariencia="carpeta" />

      <Encabezado
        titulo="Aportes recibidos"
        descripcion="Los aportes de toda la plataforma agrupados por persona, con su campaña y su etapa de revisión. Con vistas previas de fotos y videos."
        subtitulo={campana ? campana.nombre : "Todas las campañas"}
      />

      <div className="mb-3 flex justify-end"><CantidadPorPagina servidor nombre={verEliminados ? "Aportes" : "Participantes"} /></div>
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

      <PestanasDeEtapa pestanas={pestanas} elegida={elegida}>
        {verEliminados ? (
          eliminados.length === 0 ? (
            <p className="py-7 text-13 text-system-600">
              {cuantosEliminados === 0 && Object.values(sinEtapa).every((v) => !v)
                ? "Nadie ha eliminado un aporte todavía."
                : "Ningún aporte eliminado coincide con estos filtros."}
            </p>
          ) : (
            <>
              <p className="mb-3 text-12 text-system-600">
                {formatearNumero(total)} {total === 1 ? "aporte eliminado" : "aportes eliminados"}, por quien{" "}
                {total === 1 ? "lo envió" : "los envió"} o por ti, del más reciente al más viejo. Solo tú ves este
                registro. Los archivos se borran, salvo los de aportes aprobados.
              </p>
              <AportesEliminados eliminados={eliminados} />
              <Paginacion desde={desde} hasta={hasta} total={total} pagina={pagina} paginas={paginas} href={enlaceDePagina} />
            </>
          )
        ) : grupos.length === 0 ? (
          <p className="py-7 text-13 text-system-600">
            {cuantos.todos > 0 && etapa
              ? `No hay aportes${nombreDeLaPestana} con estos filtros.`
              : "Ningún aporte coincide con estos filtros. Prueba quitando alguno o buscando por otro término."}
          </p>
        ) : (
          <>
            <p className="mb-3 text-12 text-system-600">
              {formatearNumero(total)} {total === 1 ? "participante" : "participantes"}
              {etapa ? ` con aportes${nombreDeLaPestana}` : ""}: haz clic en uno para ver sus aportes.
            </p>
            <ListaDeAportes grupos={grupos} />

            <Paginacion desde={desde} hasta={hasta} total={total} pagina={pagina} paginas={paginas} href={enlaceDePagina} />
          </>
        )}
      </PestanasDeEtapa>

      <Aviso className="mt-5">
        El SuperUsuario ve el registro y las miniaturas de fotos y videos, y puede borrar cualquier aporte con un motivo.
        Los documentos se identifican por su formato.
      </Aviso>
    </div>
  );
}
