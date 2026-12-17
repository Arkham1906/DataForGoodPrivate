// Dashboard del revisor (2026-11-13, a pedido del usuario), arriba de la lista de /revisiones ("En curso").
// Server Component: recibe lo que arma obtenerDashboardDelRevisor() (lib/revisiones/dashboard.ts).
// - Cuenta las campañas donde eres revisor y los aportes por revisar (con la espera más larga), revisados (los que aceptaste, en total y en el periodo
//   elegido, con enlace a la pestaña del mismo nombre, que cuenta lo mismo; 2026-12-08, a pedido del usuario),
//   revisados hoy (aceptados y rechazados, y en 7 días), tasa de aceptación y mediana del tiempo de respuesta en 30 días.
// - Actividad: tus decisiones por día, semana, mes o año (ui/GraficaDeTiempo, con detalle al pasar el cursor) del
//   periodo que eliges arriba de la gráfica (ui/SelectorDePeriodo, este mes por defecto; 2026-11-22).
// - Calificación de aportes: cuántos aceptados calificaste con cada número de estrellas.
// Se actualiza solo: ActualizacionEnVivo refresca la página del servidor cuando cambia algo.

import MetricCard from "@/components/ui/MetricCard";
import { Suspense } from "react";
import GraficaDeTiempo from "@/components/ui/GraficaDeTiempo";
import SelectorDePeriodo from "@/components/ui/SelectorDePeriodo";
import Panel from "@/components/ui/PanelDeDashboard";
import { duracion, esperaDesde } from "@/lib/duracion";
import { rutaDeBandejaDeRevision } from "@/lib/revisiones/bandejas";
import type { DashboardDelRevisor as Datos } from "@/lib/revisiones/dashboard";
import { NOMBRE_DE_UNIDAD, textoDelPeriodo, type Periodo } from "@/lib/periodo";
import BarrasHorizontales from "@/components/revisiones/graficas/BarrasHorizontales";
import GraficaCircular from "@/components/revisiones/graficas/GraficaCircular";
import GraficaDeLinea from "@/components/revisiones/graficas/GraficaDeLinea";
import MapaDeCalor from "@/components/revisiones/graficas/MapaDeCalor";
import type { TipoDeDato } from "@/lib/campanas/sistema-opciones";

const nf = new Intl.NumberFormat("es-MX");
const decimal = new Intl.NumberFormat("es-MX", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function DashboardDelRevisor({ datos, periodo }: { datos: Datos; periodo: Periodo }) {
  // eslint-disable-next-line react-hooks/purity -- Server Component: la espera se calcula al armar la página.
  const ahora = Date.now();
  const decididos = datos.aceptados + datos.rechazados;
  const tasa = decididos > 0 ? Math.round((datos.aceptados / decididos) * 100) : null;
  const maxEstrellas = Math.max(1, ...datos.porEstrellas);
  const conEstrellas = datos.porEstrellas.reduce((suma, n) => suma + n, 0);
  const distribucionTotal = datos.distribucion.aceptados + datos.distribucion.rechazados + datos.distribucion.pendientes;
  const etiquetasDeAntiguedad = {
    "0-3": "0 a 3 días",
    "4-7": "4 a 7 días",
    "8-15": "8 a 15 días",
    "16-30": "16 a 30 días",
    "mas-30": "Más de 30 días",
  } as const;
  const coloresDeAntiguedad = {
    "0-3": "brand",
    "4-7": "brand-light",
    "8-15": "warning",
    "16-30": "orange",
    "mas-30": "error",
  } as const;
  const tipos: TipoDeDato[] = ["texto", "foto", "video", "audio", "documento"];
  const nombresDeTipo: Record<TipoDeDato, string> = {
    texto: "Texto",
    foto: "Fotografía",
    video: "Video",
    audio: "Audio",
    documento: "Archivo",
  };
  const coloresDeTipo = ["brand", "brand-light", "warning", "error", "system"] as const;
  const cantidadesPorTipo = new Map(datos.porTipo.map((dato) => [dato.tipo, dato.cantidad]));
  const [tiempoDeRespuesta, unidadDeTiempo] = datos.medianaDeRespuesta === null
    ? ["—"]
    : duracion(datos.medianaDeRespuesta).split(" ");

  return (
    <section id="tablero-del-revisor" aria-labelledby="resumen-del-revisor" className="mb-8 min-w-0">
      <h2 id="resumen-del-revisor" className="sr-only">
        Tu resumen como revisor
      </h2>

      <div data-reporte-bloque="metricas" className="mb-4 grid min-w-0 auto-rows-fr grid-cols-[repeat(2,minmax(0,1fr))] gap-3 max-[359px]:grid-cols-1 lg:grid-cols-3 2xl:grid-cols-6">
        <MetricCard
          label="Campañas donde eres revisor"
          value={nf.format(datos.campanas)}
          unidad={datos.campanas === 1 ? "campaña" : "campañas"}
          links={[{ label: "Ver campañas", href: "/revisiones/campanas" }]}
        />
        <MetricCard
          label="Aportes por revisar"
          value={nf.format(datos.porRevisar)}
          unidad={datos.porRevisar === 1 ? "aporte" : "aportes"}
          detalle={
            datos.pendienteMasAntiguo
              ? `El más antiguo espera desde hace ${esperaDesde(datos.pendienteMasAntiguo, ahora)}`
              : "Todo al día"
          }
          links={[{ label: "Ver aportes por revisar", href: rutaDeBandejaDeRevision("por-revisar") }]}
        />
        <MetricCard
          label="Aportes revisados"
          value={nf.format(datos.revisados)}
          unidad={datos.revisados === 1 ? "aporte" : "aportes"}
          detalle={
            periodo.clave === "historico"
              ? "Todos los que has aceptado"
              : `${nf.format(datos.revisadosEnPeriodo)} ${datos.revisadosEnPeriodo === 1 ? "aceptado" : "aceptados"} ${textoDelPeriodo(periodo)}`
          }
          links={[{ label: "Ver aportes revisados", href: rutaDeBandejaDeRevision("revisados") }]}
        />
        <MetricCard
          label="Aportes revisados hoy"
          value={nf.format(datos.hoy)}
          unidad={datos.hoy === 1 ? "aporte" : "aportes"}
          detalle={`${nf.format(datos.semana)} en los últimos 7 días`}
          links={[{ label: "Ver aportes revisados", href: rutaDeBandejaDeRevision("revisados") }]}
        />
        <MetricCard
          label="Aceptas"
          value={tasa === null ? "—" : `${tasa}%`}
          detalle={
            decididos > 0
              ? `${nf.format(datos.aceptados)} ${datos.aceptados === 1 ? "aceptado" : "aceptados"} · ${nf.format(datos.rechazados)} ${datos.rechazados === 1 ? "rechazado" : "rechazados"}`
              : "Aún no decides ningún aporte"
          }
        />
        <MetricCard
          label="Tiempo de respuesta"
          value={tiempoDeRespuesta}
          unidad={unidadDeTiempo}
          detalle="Mediana del envío a tu decisión, últimos 30 días"
        />
      </div>

      <div className="mb-4 flex justify-end">
        <Suspense fallback={null}>
          <SelectorDePeriodo
            periodo={periodo}
            defecto="mes"
            opciones={["7d", "30d", "90d", "mes", "historico", "personalizado"]}
          />
        </Suspense>
      </div>

      <div data-reporte-bloque="graficas" className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel titulo="Distribución de aportes" className="h-full">
          <GraficaCircular
            datos={[
              { etiqueta: "Aceptados", valor: datos.distribucion.aceptados, color: "brand" },
              { etiqueta: "Rechazados", valor: datos.distribucion.rechazados, color: "error" },
              { etiqueta: "Pendientes de revisión", valor: datos.distribucion.pendientes, color: "warning" },
            ]}
            vacio="Aún no hay aportes asociados a tu revisión."
            descripcion={`Distribución de ${nf.format(distribucionTotal)} aportes asociados a tu revisión`}
          />
          <p className="mt-3 text-11 leading-4 text-system-500">
            Las decisiones corresponden al periodo elegido; los pendientes son la cola actual.
          </p>
        </Panel>

        <Panel titulo={`Tus decisiones ${NOMBRE_DE_UNIDAD[datos.actividad.unidad]} · ${textoDelPeriodo(periodo)}`} className="min-w-0 overflow-hidden">
          <GraficaDeTiempo
            serie={datos.actividad}
            series={[
              { nombre: "Aceptados", color: "brand" },
              { nombre: "Rechazados", color: "error" },
            ]}
            descripcion={`Tus decisiones ${NOMBRE_DE_UNIDAD[datos.actividad.unidad]}, ${textoDelPeriodo(periodo)}`}
            vacio="Aún no decides aportes en este periodo."
          />
        </Panel>
      </div>

      <div data-reporte-bloque="graficas" className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel titulo={`Evolución del tiempo de respuesta · ${textoDelPeriodo(periodo)}`} className="h-full min-w-0 overflow-hidden">
          <GraficaDeLinea
            datos={datos.respuestaPorPeriodo}
            vacio="Aún no hay decisiones registradas en este periodo."
            descripcion={`Mediana del tiempo de respuesta por periodo, ${textoDelPeriodo(periodo)}`}
          />
        </Panel>

        <Panel titulo="Antigüedad de aportes pendientes" className="h-full">
          <BarrasHorizontales
            datos={datos.antiguedadPendientes.map((dato) => ({
              clave: dato.clave,
              etiqueta: etiquetasDeAntiguedad[dato.clave],
              valor: dato.cantidad,
              color: coloresDeAntiguedad[dato.clave],
            }))}
            vacio="No tienes aportes pendientes."
            descripcion="Aportes pendientes según su antigüedad"
          />
        </Panel>
      </div>

      <div data-reporte-bloque="graficas" className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel titulo={`Aportes revisados por campaña · ${textoDelPeriodo(periodo)}`} className="h-full">
          <BarrasHorizontales
            datos={datos.porCampana.map((campana) => ({
              clave: String(campana.id),
              etiqueta: campana.nombre,
              valor: campana.revisados,
            }))}
            vacio="No revisaste aportes en campañas durante este periodo."
            descripcion={`Aportes revisados por campaña, ${textoDelPeriodo(periodo)}`}
          />
        </Panel>

        <Panel titulo={`Aportes revisados por tipo de dato · ${textoDelPeriodo(periodo)}`} className="h-full">
          <GraficaCircular
            datos={tipos.map((tipo, i) => ({
              etiqueta: nombresDeTipo[tipo],
              valor: cantidadesPorTipo.get(tipo) ?? 0,
              color: coloresDeTipo[i],
            }))}
            vacio="No hay aportes revisados por tipo de dato en este periodo."
            descripcion={`Distribución de aportes revisados por tipo de dato, ${textoDelPeriodo(periodo)}`}
          />
          <p className="mt-3 text-11 leading-4 text-system-500">
            Cada aporte tiene un único tipo registrado; se cuenta una sola vez.
          </p>
        </Panel>
      </div>

      <div data-reporte-bloque="graficas" className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel titulo={`Actividad de revisión · ${textoDelPeriodo(periodo)}`} className="h-full">
          <MapaDeCalor
            desde={datos.actividadDiaria.desde}
            hasta={datos.actividadDiaria.hasta}
            dias={datos.actividadDiaria.dias}
            vacio="No hay revisiones registradas en este periodo."
            descripcion={`Actividad diaria de revisión, ${textoDelPeriodo(periodo)}`}
          />
        </Panel>

        <Panel titulo="Calificación de aportes" className="min-w-0">
          {conEstrellas === 0 ? (
            <p className="rounded-lg bg-system-100 p-4 text-center text-13 text-system-600">
              Cuando aceptes aportes, aquí verás cómo los calificas.
            </p>
          ) : (
            <>
              <p className="mb-3 text-13 text-system-600">
                Promedio{" "}
                <span className="font-semibold text-system-900">
                  {datos.promedioDeEstrellas === null ? "—" : `${decimal.format(datos.promedioDeEstrellas)} ★`}
                </span>{" "}
                en {nf.format(conEstrellas)} {conEstrellas === 1 ? "aporte que aceptaste y calificaste" : "aportes que aceptaste y calificaste"}
              </p>
              <ul aria-label="Cantidad de aportes por calificación" className="space-y-2">
                {[5, 4, 3, 2, 1].map((estrellas) => {
                  const n = datos.porEstrellas[estrellas - 1];
                  return (
                    <li key={estrellas} className="grid grid-cols-[2.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-12">
                      <span className="font-mono text-system-600">{estrellas} ★</span>
                      <span className="h-2.5 overflow-hidden rounded-full bg-system-100" aria-hidden="true">
                        <span
                          className="block h-full rounded-full bg-brand-600"
                          style={{ width: `${n === 0 ? 0 : Math.max(4, (n / maxEstrellas) * 100)}%` }}
                        />
                      </span>
                      <span className="text-right font-mono text-system-700">
                        {nf.format(n)}
                        <span className="sr-only"> {n === 1 ? "aporte" : "aportes"} con {estrellas} {estrellas === 1 ? "estrella" : "estrellas"}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>
      </div>

    </section>
  );
}
