"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import ListaPaginada from "@/components/ui/ListaPaginada";
import ListaDeReportes, { type GrupoParaLista } from "./ListaDeReportes";
import TarjetaDeAmonestacion from "./TarjetaDeAmonestacion";
import type { RegistroEnviado } from "@/lib/reportes/enviados";
import { estadoDeCaso } from "@/lib/reportes/presentacion";
import { coincideConLaBusqueda, normalizarParaBuscar } from "@/lib/filtros-en-la-url";

const fecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mazatlan" });
export default function BandejaDeAmonestaciones({ rol, recibidas = [], enviados }: {
  rol: "supervisor" | "revisor"; recibidas?: GrupoParaLista[]; enviados: RegistroEnviado[];
}) {
  const parametros = useSearchParams();
  const supervisor = rol === "supervisor";
  const entrada = supervisor && parametros.get("vista") !== "enviadas";
  const vista = entrada ? "recibidas" : "enviadas";
  const q = parametros.get("q") ?? "";
  const tipo = parametros.get("tipo") ?? "";
  const motivo = parametros.get("motivo") ?? "";
  const situacion = parametros.get("situacion");
  const estado = situacion === "todos" ? "" : situacion ?? (parametros.get("estado") === "resueltos" ? "resuelto" : entrada ? "pendiente" : "");
  function cambiar(cambios: Record<string, string>) {
    const url = new URL(window.location.href);
    for (const [clave, valor] of Object.entries({ ...cambios, pagina: "" })) {
      if (valor) url.searchParams.set(clave, valor); else url.searchParams.delete(clave);
    }
    window.history.replaceState(null, "", url);
  }
  const motivos = [...new Set(entrada ? recibidas.flatMap((g) => g.reportes.map((r) => r.motivo).filter((m): m is string => !!m)) : enviados.map((r) => r.motivo).filter((m): m is string => !!m))].sort();
  const casos = recibidas.filter((g) => (!estado || estadoDeCaso(g) === estado) && (!tipo || g.tipo === tipo)
    && (!motivo || g.reportes.some((r) => (r.motivo || "__sin_motivo") === motivo))
    && coincideConLaBusqueda(normalizarParaBuscar(q), g.campana.nombre, g.aporteId, g.reportado?.nombre, ...g.reportes.flatMap((r) => [r.motivo, r.descripcion, r.quien])));
  const registrosFiltrados = enviados.filter((r) => (!estado || r.estado === estado) && (!motivo || (r.motivo || "__sin_motivo") === motivo)
    && coincideConLaBusqueda(normalizarParaBuscar(q), r.titulo, r.campana, r.motivo, r.descripcion));
  const claseCampo = "min-h-11 w-full rounded border border-system-300 bg-white px-3 py-2 text-sm text-system-900 focus-visible:outline-2 focus-visible:outline-brand-600";
  return <>
    <h1 className="text-2xl font-extrabold text-system-900">Amonestaciones</h1>
    <p className="mb-5 mt-1 text-13 text-system-600">{supervisor ? "Atiende los reportes recibidos de tus campañas y consulta los que enviaste al SuperUsuario." : "Consulta tus reportes enviados y los aportes anónimos que marcaste como inapropiados."}</p>
    {supervisor && <>
      <div role="group" aria-label="Secciones de amonestaciones" className="mb-4 flex flex-wrap gap-2">
        {[
          { id: "recibidas", texto: "Recibidas", cantidad: recibidas.length },
          { id: "enviadas", texto: "Enviadas al SuperUsuario", cantidad: enviados.length },
        ].map((tab) => <Button key={tab.id} type="button" size="sm" variant={vista === tab.id ? "primary" : "secondary"} aria-pressed={vista === tab.id} onClick={() => cambiar({ vista: tab.id, situacion: "", estado: "", q: "", tipo: "", motivo: "" })}>{tab.texto} ({tab.cantidad})</Button>)}
      </div>
      <p className="mb-4 rounded-lg bg-system-100 p-3 text-13 text-system-600">{entrada
        ? "Solo aparecen casos de campañas a tu cargo. Un caso puede agrupar varios reportes. Los casos sin supervisor activo los atiende el SuperUsuario."
        : "Solo se muestran tus propios reportes. El SuperUsuario los atiende y aquí puedes consultar su seguimiento."}</p>
    </>}
    <div className="mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <input aria-label="Buscar amonestaciones" type="search" className={claseCampo} placeholder="Buscar por campaña, aporte o motivo" value={q} onChange={(e) => cambiar({ q: e.target.value })} />
      <SelectDeFiltro aria-label="Estado" className={claseCampo} value={estado} onChange={(e) => cambiar({ situacion: e.target.value || (entrada ? "todos" : ""), estado: "" })}>
        <option value="">Todos los estados</option>
        <option value="pendiente">Pendiente de revisión</option>
        <option value="esperando">Esperando al SuperUsuario</option>
        <option value="resuelto">Resuelto</option>
        {!supervisor && <option value="registrado">Marca registrada</option>}
      </SelectDeFiltro>
      {entrada && <SelectDeFiltro aria-label="Tipo de contenido" className={claseCampo} value={tipo} onChange={(e) => cambiar({ tipo: e.target.value })}><option value="">Campañas y aportes</option><option value="campana">Campañas</option><option value="aporte">Aportes</option></SelectDeFiltro>}
      <SelectDeFiltro aria-label="Motivo" className={claseCampo} value={motivo} onChange={(e) => cambiar({ motivo: e.target.value })}><option value="">Cualquier motivo</option><option value="__sin_motivo">Sin motivo de lista</option>{motivos.map((m) => <option key={m}>{m}</option>)}</SelectDeFiltro>
    </div>
    {entrada ? casos.length ? <ListaDeReportes key={`${vista}:${q}:${estado}:${tipo}:${motivo}`} zona="supervision" grupos={casos} /> : <p role="status" className="rounded-lg border border-system-200 p-5 text-13 text-system-600">No hay casos que coincidan con esta selección.</p>
      : registrosFiltrados.length ? <ListaPaginada key={`${vista}:${q}:${estado}:${motivo}`} nombre={supervisor ? "Reportes" : "Amonestaciones"} className="grid gap-4">
        {registrosFiltrados.map((r) => <TarjetaDeAmonestacion key={r.id} titulo={r.titulo} tipo={r.tipo === "marca" ? "Aporte anónimo" : "Reporte enviado"} campana={r.campana} estado={r.estado} responsable={r.responsable} fecha={fecha.format(new Date(r.fecha))} actualizacion={r.actualizacion ? fecha.format(new Date(r.actualizacion)) : null} motivo={r.motivo} descripcion={r.descripcion}>
          <p className="whitespace-pre-wrap break-words text-13 text-system-700">{r.descripcion || "Sin descripción adicional."}</p>
          <p className="text-13 text-system-600">{r.resultado || (r.tipo === "marca" ? "La marca de contenido inapropiado quedó registrada." : r.estado === "esperando" ? "La resolución espera la aprobación del SuperUsuario." : "El reporte todavía está pendiente de revisión.")}</p>
          {r.href ? <Link href={r.href} className="inline-flex min-h-11 items-center text-13 font-bold text-brand-700">{supervisor ? "Ver campaña" : "Ver aporte"}</Link> : <p className="text-12 text-system-500">El contenido fue eliminado o ya no tienes acceso a su detalle.</p>}
        </TarjetaDeAmonestacion>)}
      </ListaPaginada> : <p role="status" className="rounded-lg border border-dashed border-system-300 p-5 text-13 text-system-600">No hay registros que coincidan con esta selección.</p>}
  </>;
}
