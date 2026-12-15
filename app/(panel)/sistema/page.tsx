// Pantalla /sistema: inicio del SuperUsuario. Desde el 2026-11-22 (a pedido del usuario: "un dashboard con resumen,
// que tenga niveles de información") es un resumen de toda la plataforma que va de lo general al detalle:
//   1. De un vistazo: cuatro cifras clave del periodo, comparadas con el periodo anterior equivalente.
//   2. Actividad: aportes recibidos en el periodo (ui/GraficaDeTiempo), en su tarjeta desde el 2026-12-13.
//   3. Por área (Usuarios, Campañas, Aportes, Moderación): desde el 2026-12-13 (a pedido del usuario: "que también
//      mostrara gráficas... en doble columna si es necesario" y "la información tiene que ser resumida; si quiere ver
//      toda, da clic en el botón") cada área es una tarjeta con DOS cifras y UNA dona
//      (components/revisiones/graficas/GraficaCircular; Campañas y Moderación tuvieron barras de Reparto ese mismo
//      día), dos por renglón desde xl (más angosto, la leyenda de la dona se encima con sus cifras); antes, cuatro
//      cifras y un "Ver detalle" desplegable. Lo demás está en el tablero de cada área, al que lleva su botón.
// Siempre con el mes en curso: el selector de periodo (con "Todo el histórico") se quitó el 2026-11-23 a pedido del
// usuario; sigue en los dashboards de cada área. Hasta el 2026-12-13 todo iba en una sola columna.
// "Requiere atención" (lo pendiente con su enlace, o "Todo al día") se quitó el 2026-12-13 a pedido del usuario: lo
// mismo ya sale en el recuadro de pendientes del menú, en las marcas de cada sección y en /sistema/pendientes.
// Antes: tres tarjetas (usuarios, campañas activas, aportes) y el aviso de que no hay supervisores.
// Server Component. Datos: lib/sistema/resumen.ts y los dashboards de cada área.

import type { Metadata } from "next";
import type { ReactNode } from "react";

import GraficaCircular, { type SegmentoCircular } from "@/components/revisiones/graficas/GraficaCircular";
import GraficaDeTiempo from "@/components/ui/GraficaDeTiempo";
import {
  Encabezado,
  EnlaceBoton,
  formatearNumero,
} from "@/components/sistema/ui";
import { obtenerDashboardDeAportes } from "@/lib/aportes/dashboard";
import { obtenerDashboardDeCampanas } from "@/lib/campanas/sistema";
import type { EstadoDeCampana } from "@/lib/campanas/sistema-opciones";
import { fechaCorta, periodoDesde, textoDelPeriodo } from "@/lib/periodo";
import { NOMBRE_DE_UNIDAD } from "@/lib/series-de-tiempo";
import { obtenerResumenDelSistema, type Comparada, type Rango } from "@/lib/sistema/resumen";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { obtenerDashboardDeUsuarios } from "@/lib/usuarios/dashboard";

export const metadata: Metadata = { title: "Panel del sistema" };
export const dynamic = "force-dynamic";

/** "Aceptadas y rechazadas": los estados que van juntos en "otros" de la dona de Campañas, solo los que tienen alguna. */
function textoDeOtrosEstados(pe: Record<EstadoDeCampana, number>): string {
  const nombres = [
    pe.aceptada > 0 ? "aceptadas" : null,
    pe.rechazada > 0 ? "rechazadas" : null,
    pe.borrador > 0 ? "borradores" : null,
  ].filter((n): n is string => n !== null);
  const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}` : nombres[0];
  return lista.charAt(0).toUpperCase() + lista.slice(1);
}

/* ── presentación ───────────────────────────────────────────────────────── */

function textoDelRango(r: Rango): string {
  return r.desde === r.hasta ? `el ${fechaCorta(r.desde)}` : `del ${fechaCorta(r.desde)} al ${fechaCorta(r.hasta)}`;
}

/** Con menos que esto en el periodo anterior, el porcentaje engaña (de 1 a 60 es "5900 %"): se da la diferencia. */
const MINIMO_PARA_PORCENTAJE = 10;

/**
 * "↑ 25 %", "↑ 59 más", "↓ 3 menos", "= sin cambio"; null en el histórico. La flecha y el texto dicen el sentido, no
 * solo el color.
 */
function cambio(actual: number | null, anterior: number | null, enPuntos = false): string | null {
  if (actual === null || anterior === null) return null;
  const diferencia = actual - anterior;
  if (diferencia === 0) return "= sin cambio";
  const flecha = diferencia > 0 ? "↑" : "↓";
  const cuanto = Math.abs(diferencia);
  if (enPuntos) return `${flecha} ${cuanto} ${cuanto === 1 ? "punto" : "puntos"}`;
  if (anterior < MINIMO_PARA_PORCENTAJE) return `${flecha} ${formatearNumero(cuanto)} ${diferencia > 0 ? "más" : "menos"}`;
  return `${flecha} ${Math.round((cuanto / anterior) * 100)} %`;
}

/** Nivel 1: una cifra clave con su comparación. */
function CifraClave({
  etiqueta,
  valor,
  variacion,
  anterior,
  pie,
}: {
  etiqueta: string;
  valor: string;
  variacion: string | null;
  /** El valor del periodo anterior, ya formateado. */
  anterior: string | null;
  pie: string;
}) {
  return (
    <div className="rounded-lg border border-system-200 bg-white p-4">
      <p className="text-12 text-system-600">{etiqueta}</p>
      <p className="mt-1 text-24 font-extrabold leading-tight text-system-900">{valor}</p>
      {variacion ? (
        <p className="mt-1 text-12 font-semibold text-system-900">
          {variacion}
          {anterior !== null ? <span className="font-normal text-system-500"> · antes {anterior}</span> : null}
        </p>
      ) : null}
      <p className="mt-2 border-t border-system-200 pt-2 text-12 text-system-500">{pie}</p>
    </div>
  );
}

/** Nivel 3: un área en resumen, dos cifras y una gráfica, con el enlace a su dashboard (2026-12-13). */
function Area({
  titulo,
  descripcion,
  dashboard,
  cifras,
  children,
}: {
  titulo: string;
  descripcion: string;
  dashboard: { href: string; texto: string };
  cifras: { etiqueta: string; valor: string; nota?: string }[];
  children: ReactNode;
}) {
  return (
    <section aria-label={titulo} className="flex min-w-0 flex-col rounded-lg border border-system-200 bg-white p-5 shadow-sm max-md:p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-14 font-bold text-system-900">{titulo}</h3>
          <p className="mt-0.5 text-12 text-system-600">{descripcion}</p>
        </div>
        <EnlaceBoton href={dashboard.href}>{dashboard.texto}</EnlaceBoton>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {cifras.map((c) => (
          <div key={c.etiqueta} className="min-w-0">
            <dt className="text-11 text-system-600">{c.etiqueta}</dt>
            <dd className="mt-0.5 font-mono text-16 font-semibold tabular-nums text-system-900">{c.valor}</dd>
            {c.nota ? <dd className="text-11 text-system-500">{c.nota}</dd> : null}
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-col gap-6 border-t border-system-200 pt-4">{children}</div>
    </section>
  );
}

/** La gráfica de un área, con su subtítulo. */
function Detalle({ titulo, vacio, children }: { titulo: string; vacio?: string | false; children?: ReactNode }) {
  return (
    <div>
      <h4 className="mb-2.5 text-13 font-semibold text-system-900">{titulo}</h4>
      {vacio ? <p className="text-12 text-system-600">{vacio}</p> : children}
    </div>
  );
}

/* ── página ─────────────────────────────────────────────────────────────── */

export default async function PanelDelSistemaPage() {
  await exigirSesionRoot();
  // Siempre el mes en curso (2026-11-23): sin selector, la URL no cambia el periodo.
  const periodo = periodoDesde({}, "mes");
  const enElPeriodo = textoDelPeriodo(periodo);

  // Campañas primero: pone al día activas y finalizadas por fecha antes de contar lo demás.
  const campanas = await obtenerDashboardDeCampanas();
  const [r, usuarios, aportes] = await Promise.all([
    obtenerResumenDelSistema(periodo),
    obtenerDashboardDeUsuarios(periodo),
    obtenerDashboardDeAportes(periodo),
  ]);

  const frente = r.anterior ? textoDelRango(r.anterior) : null;
  const antes = (c: Comparada) => (c.anterior === null ? null : formatearNumero(c.anterior));
  const m = r.moderacion;
  const e = usuarios.estadoDeCuenta;
  const v = campanas.vigencia;
  // Dona de Campañas: los cuatro estados de siempre y, si hay, los demás juntos (aceptadas, rechazadas, borradores).
  const pe = campanas.porEstado;
  const otrosEstados = pe.aceptada + pe.rechazada + pe.borrador;
  const campanasPorEstado: SegmentoCircular[] = [
    { etiqueta: "En revisión", valor: pe.en_revision, color: "warning" },
    { etiqueta: "Activas", valor: pe.activa, color: "brand" },
    { etiqueta: "Pausadas", valor: pe.pausada, color: "brand-light" },
    { etiqueta: "Finalizadas", valor: pe.finalizada, color: "system" },
    ...(otrosEstados > 0
      ? [{ etiqueta: textoDeOtrosEstados(pe), valor: otrosEstados, color: "system-light" as const }]
      : []),
  ];
  // Dona de Moderación: los cuatro tipos siempre, en el mismo orden y color aunque alguno sea 0.
  const sancion = (etiqueta: string) => m.sancionesPorTipo.find((f) => f.etiqueta === etiqueta)?.valor ?? 0;
  const sancionesPorTipo: SegmentoCircular[] = [
    { etiqueta: "Avisos", valor: sancion("Avisos"), color: "warning" },
    { etiqueta: "Suspensiones", valor: sancion("Suspensiones"), color: "error" },
    { etiqueta: "Baneos de la cuenta", valor: sancion("Baneos de la cuenta"), color: "system" },
    { etiqueta: "Baneos en una campaña", valor: sancion("Baneos en una campaña"), color: "brand-light" },
  ];

  return (
    <div>
      <Encabezado
        titulo="Panel del sistema"
        subtitulo="Resumen de la plataforma, de lo general al detalle"
      />

      {/* ── 1. De un vistazo ─────────────────────────────────────────────── */}
      <section aria-labelledby="vistazo" className="mb-8">
        <h2 id="vistazo" className="mb-1 text-14 font-bold text-system-900">
          De un vistazo · {enElPeriodo}
        </h2>
        {frente ? (
          <p className="mb-3 text-12 text-system-500">
            Cada cifra se compara con el periodo anterior equivalente, {frente}.
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <CifraClave
            etiqueta="Usuarios nuevos"
            valor={formatearNumero(r.usuariosNuevos.actual)}
            variacion={cambio(r.usuariosNuevos.actual, r.usuariosNuevos.anterior)}
            anterior={antes(r.usuariosNuevos)}
            pie={`${formatearNumero(usuarios.totalRegistrados)} registrados en total`}
          />
          <CifraClave
            etiqueta="Aportes recibidos"
            valor={formatearNumero(r.aportesRecibidos.actual)}
            variacion={cambio(r.aportesRecibidos.actual, r.aportesRecibidos.anterior)}
            anterior={antes(r.aportesRecibidos)}
            pie={`${formatearNumero(aportes.total)} en total · ${formatearNumero(aportes.pendientes)} por revisar hoy`}
          />
          <CifraClave
            etiqueta="Tasa de aprobación"
            valor={r.tasaDeAprobacion.actual === null ? "—" : `${r.tasaDeAprobacion.actual}%`}
            variacion={cambio(r.tasaDeAprobacion.actual, r.tasaDeAprobacion.anterior, true)}
            anterior={r.tasaDeAprobacion.anterior === null ? null : `${r.tasaDeAprobacion.anterior}%`}
            pie="Aprobados entre los revisados que se enviaron en el periodo"
          />
          <CifraClave
            etiqueta="Campañas nuevas"
            valor={formatearNumero(r.campanasNuevas.actual)}
            variacion={cambio(r.campanasNuevas.actual, r.campanasNuevas.anterior)}
            anterior={antes(r.campanasNuevas)}
            pie={`${formatearNumero(campanas.activas)} activas ahora`}
          />
        </div>
      </section>

      {/* ── 2. Actividad ─────────────────────────────────────────────────── */}
      {/* En su tarjeta con el título dentro, como las gráficas del Modo supervisor (2026-12-13, a pedido del usuario). */}
      <section aria-labelledby="actividad" className="mb-8 min-w-0 rounded-lg border border-system-200 bg-white p-5 shadow-sm max-md:p-4">
        <h2 id="actividad" className="mb-3 break-words text-14 font-bold text-system-900">
          Aportes recibidos {aportes.serie ? NOMBRE_DE_UNIDAD[aportes.serie.unidad] : ""} · {enElPeriodo}
        </h2>
        {aportes.serie ? (
          <GraficaDeTiempo
            serie={aportes.serie}
            series={[{ nombre: "Aportes", color: "brand" }]}
            descripcion={`Aportes recibidos ${NOMBRE_DE_UNIDAD[aportes.serie.unidad]}, ${enElPeriodo}`}
            vacio="No llegaron aportes en este periodo."
          />
        ) : (
          <p className="text-12 text-system-600">Sin datos para la gráfica.</p>
        )}
      </section>

      {/* ── 3. Por área ──────────────────────────────────────────────────── */}
      <section aria-labelledby="areas">
        <h2 id="areas" className="mb-1 text-14 font-bold text-system-900">
          Por área
        </h2>
        <p className="mb-3 text-12 text-system-500">
          Un resumen de cada área; el botón lleva a su tablero con toda la información.
        </p>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Area
            titulo="Usuarios"
            descripcion="Cuentas de la plataforma"
            dashboard={{ href: "/usuarios/dashboard", texto: "Tablero de usuarios" }}
            cifras={[
              { etiqueta: "Registrados", valor: formatearNumero(usuarios.totalRegistrados) },
              { etiqueta: "Nuevos", valor: formatearNumero(r.usuariosNuevos.actual), nota: enElPeriodo },
            ]}
          >
            <Detalle titulo="Estado de las cuentas">
              <GraficaCircular
                datos={[
                  { etiqueta: "Activas", valor: e.activas, color: "brand" },
                  { etiqueta: "Con avisos acumulados", valor: e.conStrikes, color: "warning" },
                  { etiqueta: "Suspendidas", valor: e.suspendidas, color: "error" },
                  { etiqueta: "Baneadas", valor: e.baneadas, color: "system" },
                ]}
                vacio="Aún no hay cuentas registradas."
                descripcion="Cuentas por estado: activas, con avisos acumulados, suspendidas y baneadas"
              />
            </Detalle>
          </Area>

          <Area
            titulo="Campañas"
            descripcion="Estado actual de todas las campañas"
            dashboard={{ href: "/sistema/campanas/dashboard", texto: "Tablero de campañas" }}
            cifras={[
              { etiqueta: "Activas", valor: formatearNumero(campanas.porEstado.activa) },
              { etiqueta: "Vencen en menos de 7 días", valor: formatearNumero(v.menosDe7), nota: "de las activas" },
            ]}
          >
            <Detalle titulo="Por estado">
              <GraficaCircular
                datos={campanasPorEstado}
                vacio="Aún no hay campañas."
                descripcion="Campañas por estado: en revisión, activas, pausadas, finalizadas y otros estados"
              />
            </Detalle>
          </Area>

          <Area
            titulo="Aportes"
            descripcion={`Enviados ${enElPeriodo} y cola de hoy`}
            dashboard={{ href: "/aportes/dashboard", texto: "Tablero de aportes" }}
            cifras={[
              { etiqueta: "Recibidos", valor: formatearNumero(aportes.enRango), nota: enElPeriodo },
              { etiqueta: "Por revisar", valor: formatearNumero(aportes.pendientes), nota: "hoy, de todas las campañas" },
            ]}
          >
            <Detalle titulo={`Cómo van los enviados ${enElPeriodo}`}>
              <GraficaCircular
                datos={[
                  { etiqueta: "Aprobados", valor: aportes.porEstado.aprobados, color: "brand" },
                  { etiqueta: "Rechazados", valor: aportes.porEstado.rechazados, color: "error" },
                  { etiqueta: "En revisión", valor: aportes.porEstado.enRevision, color: "warning" },
                ]}
                vacio="No llegaron aportes en este periodo."
                descripcion={`Aportes enviados ${enElPeriodo} por estado: aprobados, rechazados y en revisión`}
              />
            </Detalle>
          </Area>

          <Area
            titulo="Moderación"
            descripcion={`Reportes y sanciones ${enElPeriodo}`}
            dashboard={{ href: "/reportes-y-apelaciones?tipo=contenido", texto: "Ir a reportes" }}
            cifras={[
              {
                etiqueta: "Reportes recibidos",
                valor: formatearNumero(m.reportesRecibidos.actual),
                nota: cambio(m.reportesRecibidos.actual, m.reportesRecibidos.anterior) ?? enElPeriodo,
              },
              { etiqueta: "Reportes pendientes", valor: formatearNumero(m.reportesPendientes), nota: "hoy" },
            ]}
          >
            <Detalle titulo={`Sanciones aplicadas ${enElPeriodo}`}>
              <GraficaCircular
                datos={sancionesPorTipo}
                vacio="No hubo sanciones en el periodo."
                descripcion={`Sanciones aplicadas ${enElPeriodo} por tipo: avisos, suspensiones, baneos de la cuenta y baneos en una campaña`}
              />
            </Detalle>
          </Area>
        </div>
      </section>
    </div>
  );
}
