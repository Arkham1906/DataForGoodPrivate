"use client";

// Lista de la bandeja de reportes (2026-10-12): /supervision/reportes del supervisor (antes /reportes) y, desde el
// 2026-12-14, la sección de reportes de campañas y aportes de Reportes de conducta del SuperUsuario
// (/reportes-y-apelaciones; antes /supervisar/reportes), con el mismo patrón que /aportes y la lista de sanciones:
// cada caso (una campaña reportada o un aporte reportado) ocupa un renglón resumen (a quién se reporta,
// cuántos reportes, por qué motivos) aunque tenga uno solo, y al hacer clic se despliegan sus reportes.
// Con reportes pendientes, al pie va "Elegir sanción para <persona>" (.../sanciones/[usuarioId]?reportes=<clave>)
// y "Descartar". Los reportes de campaña abren la ficha de supervisión con el caso ligado para que su
// supervisor pueda sancionar al creador o pausar/finalizar la campaña desde la misma ficha. En escritorio, renglones
// como la vista de lista de Mis aportes (components/sistema/Renglones, 2026-11-25): uno por caso y, al desplegar, uno
// por reporte; en móvil, tarjetas.

import Link from "next/link";
import TarjetaDeAmonestacion from "./TarjetaDeAmonestacion";
import ListaPaginada from "@/components/ui/ListaPaginada";
import { estadoDeCaso } from "@/lib/reportes/presentacion";

import Tag from "@/components/sistema/Tag";
import { ETIQUETA_DE_ESTADO_DE_REPORTE, type EstadoDeReporte, type TipoDeReporte } from "@/lib/reportes/motivos";
import { nombreDeReporte, rutasDeModeracion, type ZonaDeModeracion } from "@/lib/moderacion/rutas";
import BotonDescartar from "./BotonDescartar";

/** Lo que llega del servidor: fechas ya formateadas en hora de Tepic. */
export type ReporteParaLista = {
  id: string;
  quien: string;
  motivo: string | null;
  descripcion: string | null;
  fechaTexto: string;
  fechaISO?: string;
  actualizacionISO?: string;
  actualizacionTexto?: string;
  dias?: number | null;
  estado: EstadoDeReporte;
  resueltoTexto: string | null;
  nota: string | null;
  /** "Aviso" o "Baneo", si se confirmó. */
  sancion: string | null;
};

export type GrupoParaLista = {
  /** "campana-116", "aporte-55" o "reporte-9" (aporte borrado: no se resuelve junto). */
  clave: string;
  tipo: TipoDeReporte;
  campana: { id: string; nombre: string };
  aporteId: string | null;
  reportado: { id: string; nombre: string } | null;
  reportes: ReporteParaLista[];
  /** Esperan un ticket de sanción del SuperUsuario (2026-11-24): sin acciones aquí. */
  enTicket?: boolean;
};

const SIN_MOTIVO = "Otro (descrito)";

const TONO: Record<EstadoDeReporte, "warn" | "default" | "danger"> = {
  pendiente: "warn",
  descartado: "default",
  sancionado: "danger",
};

const cuantos = (n: number) => `${n} ${n === 1 ? "reporte recibido" : "reportes recibidos"}`;

/** "Campaña «X»" o "Aporte #55 en «X»". */
function titulo(g: GrupoParaLista): string {
  if (g.tipo === "campana") return g.campana.nombre;
  return g.aporteId ? `Aporte #${g.aporteId}` : "Aporte borrado";
}

/** Contra quién va: el creador de la campaña o quien envió el aporte. */
const rolDelReportado = (g: GrupoParaLista) => (g.tipo === "campana" ? "Creador" : "Quien aportó");

/** Motivos con su cantidad, del más repetido al menos: "2 Spam o publicidad". */
function Motivos({ g }: { g: GrupoParaLista }) {
  const conteo = new Map<string, number>();
  for (const r of g.reportes) conteo.set(r.motivo ?? SIN_MOTIVO, (conteo.get(r.motivo ?? SIN_MOTIVO) ?? 0) + 1);
  return (
    <span className="flex flex-wrap gap-1.5">
      {[...conteo.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([motivo, n]) => (
          <Tag key={motivo} tone="warn">
            {n} {motivo}
          </Tag>
        ))}
    </span>
  );
}

/** Pendiente, Sancionado o Descartado. Qué sanción fue lo dice PieDelGrupo (así cabe en un renglón). */
function EstadoDelReporte({ r, zona }: { r: ReporteParaLista; zona: ZonaDeModeracion }) {
  const estado = zona === "supervision"
    ? { pendiente: "Pendiente", descartado: "Descartada", sancionado: "Sancionada" }[r.estado]
    : ETIQUETA_DE_ESTADO_DE_REPORTE[r.estado];
  return <Tag tone={TONO[r.estado]}>{estado}</Tag>;
}

/** Cómo se resolvieron (una línea por resolución distinta) o las acciones si sigue pendiente. */
function PieDelGrupo({ g, zona }: { g: GrupoParaLista; zona: ZonaDeModeracion }) {
  const pendientes = g.reportes.some((r) => r.estado === "pendiente");
  if (pendientes) {
    if (g.clave.startsWith("reporte-")) {
      return <p className="text-12 text-system-500">El aporte ya se borró: {zona === "supervision" ? "estas amonestaciones" : "estos reportes"} no se pueden resolver juntos.</p>;
    }
    if (g.enTicket) {
      return (
        <p className="rounded border border-warning-300 bg-warning-50 px-3 py-2 text-12 text-warning-800">
          <span className="font-semibold">En revisión por el SuperUsuario:</span> un supervisor pidió una sanción por {zona === "supervision" ? "estas" : "estos"} {nombreDeReporte(zona, 2)}. Si la aprueba, se resuelve el caso. Si la rechaza, vuelve a quedar por atender.
        </p>
      );
    }
    return (
      <div className="flex flex-wrap items-start justify-end gap-2.5">
        {g.reportado ? (
          <Link
            href={rutasDeModeracion(zona).sancionar(g.reportado.id, g.clave)}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill border border-error-700 bg-white px-3.5 py-2 text-12 font-bold text-error-700 transition-colors hover:bg-error-50"
          >
            Elegir sanción para {g.reportado.nombre}
          </Link>
        ) : (
          <p className="text-12 text-system-500">La cuenta reportada ya no existe: solo se puede descartar.</p>
        )}
        <BotonDescartar zona={zona} clave={g.clave} caso={titulo(g)} />
      </div>
    );
  }

  const resoluciones = new Map<string, ReporteParaLista>();
  for (const r of g.reportes) resoluciones.set(`${r.estado}|${r.resueltoTexto}|${r.nota}|${r.sancion}`, r);
  const nombre = g.reportado?.nombre ?? "la cuenta";
  return (
    <ul className="space-y-1.5 text-12 text-system-600">
      {[...resoluciones.values()].map((r) => (
        <li key={r.id} className="break-words">
          <span className="font-semibold text-system-900">
            {r.estado === "descartado"
              ? "Se descartó"
              : r.sancion === "Baneo"
                ? `Se baneó a ${nombre}`
                : r.sancion === "Suspensión" ? `Se suspendió a ${nombre}${r.dias ? ` durante ${r.dias} días` : ""}` : r.sancion === "Aviso" ? `Se dio un aviso a ${nombre}` : `Se resolvió el caso de ${nombre}`}
          </span>
          {r.resueltoTexto ? <span className="font-mono text-11 text-system-500"> · {r.resueltoTexto}</span> : null}
          {r.nota ? <span> · {r.nota}</span> : null}
        </li>
      ))}
    </ul>
  );
}

/** Nombre de la persona reportada, enlazado a su pantalla de sanción (cuántos avisos lleva). */
function Reportado({ g, zona }: { g: GrupoParaLista; zona: ZonaDeModeracion }) {
  if (!g.reportado) return <span className="text-system-500">Cuenta eliminada</span>;
  return (
    <Link href={rutasDeModeracion(zona).sancionar(g.reportado.id)} className="text-system-900 hover:text-brand-600">
      {g.reportado.nombre}
    </Link>
  );
}

export default function ListaDeReportes({ grupos, zona, paginada = true }: {
  grupos: GrupoParaLista[];
  zona: ZonaDeModeracion;
  paginada?: boolean;
}) {
  const rutas = rutasDeModeracion(zona);
  const tarjetas = grupos.map((g) => {
    const reportes = [...g.reportes].sort((a, b) => (a.fechaISO ?? "").localeCompare(b.fechaISO ?? ""));
    const primero = reportes[0];
    const ultimo = [...reportes].sort((a, b) => (b.actualizacionISO ?? b.fechaISO ?? "").localeCompare(a.actualizacionISO ?? a.fechaISO ?? ""))[0];
    return <TarjetaDeAmonestacion
      key={g.clave}
      titulo={titulo(g)}
      tipo={g.tipo === "campana" ? "Campaña reportada" : "Aporte reportado"}
      campana={g.tipo === "campana" ? `Campaña #${g.campana.id}` : g.campana.nombre}
      estado={estadoDeCaso(g)}
      responsable={g.enTicket || zona === "supervisar" ? "SuperUsuario" : "Tu supervisión"}
      fecha={primero.fechaTexto}
      actualizacion={ultimo.actualizacionTexto ?? ultimo.resueltoTexto ?? ultimo.fechaTexto}
      resumen={<><p>{rolDelReportado(g)}: {g.reportado?.nombre ?? "Cuenta eliminada"} · {cuantos(g.reportes.length)}</p><div className="mt-2"><Motivos g={g} /></div></>}
    >
        <div className="flex flex-wrap gap-4 text-13 font-semibold text-brand-700">
          <Link href={g.tipo === "campana" ? rutas.campanaReportada(g.campana.id, g.reportes.some((r) => r.estado === "pendiente") ? g.clave : undefined) : rutas.campana(g.campana.id)}>Ver campaña</Link>
          {g.tipo === "aporte" && g.aporteId && <Link href={rutas.aporteReportado(g.aporteId)}>Revisar contenido del aporte</Link>}
        </div>
        <p className="text-13 text-system-600">{rolDelReportado(g)}: <Reportado g={g} zona={zona} /></p>
        <div className="space-y-3">{g.reportes.map((r) => <TarjetaDeReporte key={r.id} r={r} zona={zona} />)}</div>
        <div className="border-t border-system-200 pt-4"><PieDelGrupo g={g} zona={zona} /></div>
      </TarjetaDeAmonestacion>;
  });
  const lista = <div className="grid min-w-0 gap-4">{tarjetas}</div>;
  return paginada ? <ListaPaginada nombre="Casos" className="grid min-w-0 gap-4">{tarjetas}</ListaPaginada> : lista;
}

/** Tarjeta de móvil de un reporte, dentro de un caso desplegado. */
function TarjetaDeReporte({ r, zona }: { r: ReporteParaLista; zona: ZonaDeModeracion }) {
  return (
    <article className="rounded-lg border border-system-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 font-mono text-11 text-system-500">{r.fechaTexto}</p>
        <EstadoDelReporte r={r} zona={zona} />
      </div>
      <dl className="mt-3 space-y-3 border-t border-system-200 pt-3">
        <div>
          <dt className="text-11 text-system-600">Motivo</dt>
          <dd className="mt-0.5 break-words text-12 text-system-900">{r.motivo ?? SIN_MOTIVO}</dd>
        </div>
        {r.descripcion && (
          <div>
            <dt className="text-11 text-system-600">Descripción</dt>
            <dd className="mt-0.5 break-words text-12 text-system-900">{r.descripcion}</dd>
          </div>
        )}
        <div className="flex items-start justify-between gap-3">
          <dt className="text-11 text-system-600">Reportó</dt>
          <dd className="text-right text-12 text-system-900">{r.quien}</dd>
        </div>
      </dl>
    </article>
  );
}
