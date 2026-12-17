"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Subtabs from "@/components/sistema/subtabs";
import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import ListaPaginada from "@/components/ui/ListaPaginada";
import ListaDeReportes, { type GrupoParaLista } from "./ListaDeReportes";
import ListaDeSanciones, { type SancionParaLista } from "./ListaDeSanciones";
import TarjetaDeAmonestacion from "./TarjetaDeAmonestacion";
import type { RegistroEnviado } from "@/lib/reportes/enviados";
import { estadoDeCaso } from "@/lib/reportes/presentacion";
import { coincideConLaBusqueda, normalizarParaBuscar } from "@/lib/filtros-en-la-url";

const fecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mazatlan" });
export default function BandejaDeAmonestaciones({ rol, recibidas = [], enviados = [], sanciones = [], cuentaPropia = null }: {
  rol: "supervisor" | "revisor"; recibidas?: GrupoParaLista[]; enviados?: RegistroEnviado[];
  sanciones?: SancionParaLista[]; cuentaPropia?: string | null;
}) {
  const parametros = useSearchParams();
  const supervisor = rol === "supervisor";
  const vista = supervisor
    ? parametros.get("vista") === "sanciones" ? "sanciones" : "recibidas"
    : "enviadas";
  const entrada = supervisor && vista === "recibidas";
  const historialDeSanciones = supervisor && vista === "sanciones";
  const q = parametros.get("q") ?? "";
  const tipo = parametros.get("tipo") ?? "";
  const motivo = parametros.get("motivo") ?? "";
  const situacion = parametros.get("situacion");
  const vigencia = parametros.get("vigencia") ?? "";
  const estado = historialDeSanciones
    ? vigencia
    : situacion === "todos"
      ? ""
      : situacion ?? (parametros.get("estado") === "resueltos" ? "resuelto" : entrada ? "pendiente" : "");
  function cambiar(cambios: Record<string, string>) {
    const url = new URL(window.location.href);
    for (const [clave, valor] of Object.entries({ ...cambios, pagina: "" })) {
      if (valor) url.searchParams.set(clave, valor); else url.searchParams.delete(clave);
    }
    window.history.replaceState(null, "", url);
  }
  const motivos = [...new Set(
    historialDeSanciones
      ? sanciones.map((s) => s.motivo)
      : entrada
        ? recibidas.flatMap((g) => g.reportes.map((r) => r.motivo).filter((m): m is string => !!m))
        : enviados.map((r) => r.motivo).filter((m): m is string => !!m),
  )].sort();
  const casos = recibidas.filter((g) => (!estado || estadoDeCaso(g) === estado) && (!tipo || g.tipo === tipo)
    && (!motivo || g.reportes.some((r) => (r.motivo || "__sin_motivo") === motivo))
    && coincideConLaBusqueda(normalizarParaBuscar(q), g.campana.nombre, g.aporteId, g.reportado?.nombre, ...g.reportes.flatMap((r) => [r.motivo, r.descripcion, r.quien])));
  const registrosFiltrados = enviados.filter((r) => (!estado || r.estado === estado) && (!motivo || (r.motivo || "__sin_motivo") === motivo)
    && coincideConLaBusqueda(normalizarParaBuscar(q), r.titulo, r.campana, r.motivo, r.descripcion));
  const sancionesFiltradas = sanciones.filter((s) =>
    (!estado || s.vigente === (estado === "vigentes")) &&
    (!tipo || s.tipo === tipo) &&
    (!motivo || s.motivo === motivo) &&
    coincideConLaBusqueda(normalizarParaBuscar(q), s.usuario, s.motivo, s.campana?.nombre, s.porReportes?.campana?.nombre, s.quien, s.aporteId),
  );
  const tarjetasEnviadas = registrosFiltrados.map((r) => (
    <TarjetaDeAmonestacion
      key={r.id}
      titulo={r.titulo}
      tipo={r.tipo === "marca" ? "Aporte anónimo" : "Reporte enviado"}
      campana={r.campana}
      estado={r.estado}
      responsable={r.responsable}
      fecha={fecha.format(new Date(r.fecha))}
      actualizacion={r.actualizacion ? fecha.format(new Date(r.actualizacion)) : null}
      motivo={r.motivo}
      descripcion={r.descripcion}
    >
      <p className="whitespace-pre-wrap break-words text-13 text-system-700">{r.descripcion || "Sin descripción adicional."}</p>
      <p className="text-13 text-system-600">
        {r.resultado || (r.tipo === "marca" ? "La marca de contenido inapropiado quedó registrada." : r.estado === "esperando" ? "La resolución espera la aprobación del SuperUsuario." : "El reporte todavía está pendiente de revisión.")}
      </p>
      {r.href
        ? <Link href={r.href} className="inline-flex min-h-11 items-center text-13 font-bold text-brand-700">{supervisor ? "Ver campaña" : "Ver aporte"}</Link>
        : <p className="text-12 text-system-500">El contenido fue eliminado o ya no tienes acceso a su detalle.</p>}
    </TarjetaDeAmonestacion>
  ));
  const claseCampo = "min-h-11 w-full rounded border border-system-300 bg-white px-3 py-2 text-sm text-system-900 focus-visible:outline-2 focus-visible:outline-brand-600";
  const hrefDeVista = vista === "recibidas"
    ? "/supervision/reportes"
    : `/supervision/reportes?vista=${vista}`;
  return <>
    {supervisor && <Subtabs
      etiquetaAria="Apartados de amonestaciones"
      estiloSupervision="estados"
      hrefActivo={hrefDeVista}
      pestanas={[
        { href: "/supervision/reportes", etiqueta: "Reportes recibidos", cantidad: recibidas.length, punto: "bg-error-600" },
        { href: "/supervision/reportes?vista=sanciones", etiqueta: "Sanciones aplicadas", cantidad: sanciones.length, punto: "bg-error-600" },
      ]}
    />}
    {supervisor && <p className="mb-4 rounded-lg bg-system-100 p-3 text-13 text-system-600">
      {entrada
        ? "Solo aparecen casos de campañas a tu cargo. Un caso puede agrupar varios reportes. Los casos sin supervisor activo los atiende el SuperUsuario."
        : "Historial de sanciones de cuenta que aplicaste como supervisor. Los baneos que solo están vinculados a campañas que supervisas no se incluyen."}
    </p>}
    <div className="mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <input aria-label="Buscar amonestaciones" type="search" className={claseCampo} placeholder={historialDeSanciones ? "Buscar por persona, campaña o motivo" : "Buscar por campaña, aporte o motivo"} value={q} onChange={(e) => cambiar({ q: e.target.value })} />
      <SelectDeFiltro aria-label={historialDeSanciones ? "Vigencia" : "Estado"} className={claseCampo} value={estado} onChange={(e) => cambiar(historialDeSanciones
        ? { vigencia: e.target.value }
        : { situacion: e.target.value || (entrada ? "todos" : ""), estado: "" })}>
        {historialDeSanciones ? <>
          <option value="">Todas las sanciones</option>
          <option value="vigentes">Vigentes</option>
          <option value="pasadas">Pasadas</option>
        </> : <>
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendiente de revisión</option>
          <option value="esperando">Esperando al SuperUsuario</option>
          <option value="resuelto">Resuelto</option>
          {!supervisor && <option value="registrado">Marca registrada</option>}
        </>}
      </SelectDeFiltro>
      {(entrada || historialDeSanciones) && <SelectDeFiltro aria-label={historialDeSanciones ? "Tipo de sanción" : "Tipo de contenido"} className={claseCampo} value={tipo} onChange={(e) => cambiar({ tipo: e.target.value })}>
        {historialDeSanciones ? <>
          <option value="">Todos los tipos</option>
          <option value="STRIKE">Avisos</option>
          <option value="SUSPENSION">Suspensiones</option>
          <option value="BANEO">Baneos</option>
        </> : <>
          <option value="">Campañas y aportes</option>
          <option value="campana">Campañas</option>
          <option value="aporte">Aportes</option>
        </>}
      </SelectDeFiltro>}
      <SelectDeFiltro aria-label="Motivo" className={claseCampo} value={motivo} onChange={(e) => cambiar({ motivo: e.target.value })}><option value="">Cualquier motivo</option><option value="__sin_motivo">Sin motivo de lista</option>{motivos.map((m) => <option key={m}>{m}</option>)}</SelectDeFiltro>
    </div>
    {entrada ? casos.length ? <ListaDeReportes key={`${vista}:${q}:${estado}:${tipo}:${motivo}`} zona="supervision" grupos={casos} paginada={false} /> : <p role="status" className="rounded-lg border border-system-200 p-5 text-13 text-system-600">No hay casos que coincidan con esta selección.</p>
      : historialDeSanciones ? sancionesFiltradas.length
        ? <ListaDeSanciones key={`${vista}:${q}:${estado}:${tipo}:${motivo}`} sanciones={sancionesFiltradas} zona="supervision" cuentaPropia={cuentaPropia} paginada />
        : <p role="status" className="rounded-lg border border-system-200 p-5 text-13 text-system-600">No hay sanciones que coincidan con esta selección.</p>
      : registrosFiltrados.length
        ? <ListaPaginada key={`${vista}:${q}:${estado}:${motivo}`} nombre="Amonestaciones" className="grid gap-4">{tarjetasEnviadas}</ListaPaginada>
      : <p role="status" className="rounded-lg border border-dashed border-system-300 p-5 text-13 text-system-600">No hay registros que coincidan con esta selección.</p>}
  </>;
}
