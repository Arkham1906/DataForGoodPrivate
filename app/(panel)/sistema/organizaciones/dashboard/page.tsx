// Pantalla /sistema/organizaciones/dashboard (2026-11-29, a pedido del usuario): tablero de las organizaciones.
// Acceso: sesión raíz. Server Component. Datos: obtenerDashboardDeOrganizaciones() de
// lib/usuarios/dashboard-de-organizaciones.ts (nombres juntados por claveDeCatalogo) y obtenerDetallesDeOrganizaciones()
// de lib/usuarios/dashboard-de-organizaciones-detalle.ts. Periodo en ui/SelectorDePeriodo (?periodo=, ?desde=&hasta=;
// "Este mes" por defecto).
// Desde el 2026-11-30 (a pedido del usuario) va de lo general a lo específico y cada sección dice si es del periodo o
// de hoy (el orden de las secciones cambió el 2026-12-14, ver abajo).
// Piezas de components/sistema/SeccionesDeTablero. Solo lectura: el catálogo se administra en /sistema/organizaciones.
// Ajuste del 2026-12-14 (a pedido del usuario: dos columnas, textos y datos corregidos, más gráficas y menos relleno; y
// luego «de lo más general a lo más específico, que no muestre información que ya muestra el listado»): 1. cifras,
// 2. alcance en la plataforma (donas de campañas y personas con y sin organización), 3. aportes a campañas con
// organización (gráfica, dona de cómo están y cifras del periodo), 4. temáticas y revisión del catálogo, 5. las
// organizaciones con más actividad (solo las que recibieron aportes; sin miembros ni campañas totales, que están en el
// listado). Tarjetas de dos en dos desde xl. Se quitaron, por repetir el listado o las cifras: la dona por origen del
// catálogo con «Revisar N propuestas» y la etiqueta de aprobadas sin uso, y «Con más miembros».

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import GraficaCircular from "@/components/revisiones/graficas/GraficaCircular";
import GraficaDeTiempo from "@/components/ui/GraficaDeTiempo";
import SelectorDePeriodo from "@/components/ui/SelectorDePeriodo";
import MetricCard from "@/components/sistema/MetricCard";
import { ListaDeRenglones, Renglon } from "@/components/sistema/Renglones";
import PestanasDeOrganizaciones from "@/components/sistema/PestanasDeOrganizaciones";
import { Bloque, CLASE_ENLACE, Seccion, Vacio, porcentaje } from "@/components/sistema/SeccionesDeTablero";
import { Encabezado, EnlaceBoton, ListaClaveValor, Reparto, formatearNumero } from "@/components/sistema/ui";
import { RUTA_POR_REVISAR, obtenerDashboardDeOrganizaciones } from "@/lib/usuarios/dashboard-de-organizaciones";
import { obtenerDetallesDeOrganizaciones } from "@/lib/usuarios/dashboard-de-organizaciones-detalle";
import { formatearCorte } from "@/lib/usuarios/dashboard";
import { duracion } from "@/lib/duracion";
import { periodoDesde, textoDelPeriodo } from "@/lib/periodo";
import { NOMBRE_DE_UNIDAD } from "@/lib/series-de-tiempo";
import { exigirSesionRoot } from "@/lib/supervision/root";

export const metadata: Metadata = { title: "Tablero de organizaciones" };
export const dynamic = "force-dynamic";

const contar = (n: number, uno: string, varios: string) => `${formatearNumero(n)} ${n === 1 ? uno : varios}`;
const conPorcentaje = (parte: number, total: number) => `${formatearNumero(parte)} · ${porcentaje(parte, total)}%`;

/** Dos tarjetas por renglón desde xl, como «Por área» del inicio (más angosto, la leyenda de la dona se encima). */
const DOS_COLUMNAS = "grid grid-cols-1 gap-4 xl:grid-cols-2";

export default async function DashboardDeOrganizacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; desde?: string; hasta?: string }>;
}) {
  await exigirSesionRoot();
  const periodo = periodoDesde(await searchParams, "mes");
  const [d, x] = await Promise.all([obtenerDashboardDeOrganizaciones(periodo), obtenerDetallesDeOrganizaciones(periodo)]);
  const enElPeriodo = textoDelPeriodo(periodo);
  const fueraDelCatalogo = d.total - d.enCatalogo;
  const c = x.campanas;
  const m = x.miembros;
  const p = x.participacion;
  const sinRevision = x.revision.propuestasNuevas === 0 && x.revision.aprobadas === 0 && x.revision.rechazadas === 0;

  return (
    <div>
      <PestanasDeOrganizaciones />

      <Encabezado
        titulo="Organizaciones"
        descripcion="De lo general a lo específico: cuántas organizaciones hay, qué parte de las campañas y de las personas de la plataforma tiene una, cuántos aportes reciben en el periodo elegido, en qué temáticas trabajan, cómo va su revisión y cuáles tienen más actividad. Los datos de cada organización están en el listado."
        subtitulo={formatearCorte(d.cortadoEn)}
        subtituloMono
        acciones={
          <>
            <Suspense fallback={null}>
              <SelectorDePeriodo periodo={periodo} defecto="mes" variante="botones" />
            </Suspense>
            <EnlaceBoton href="/sistema/organizaciones">Ver listado</EnlaceBoton>
          </>
        }
      />

      {/* 1. Cifras generales */}
      <div className="mb-2 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="max-md:text-center">
          <MetricCard label="Aprobadas" value={formatearNumero(d.aprobadas)} />
        </div>
        <div className="max-md:text-center">
          <MetricCard label="Por revisar" value={formatearNumero(d.porRevisar)} />
        </div>
        <div className="max-md:text-center">
          <MetricCard label="Con campañas activas" value={formatearNumero(d.conCampanasActivas)} />
        </div>
        <div className="max-md:text-center">
          <MetricCard label="Aportes a sus campañas" value={formatearNumero(d.aportesConOrganizacion)} />
        </div>
      </div>
      <p className="mb-8 text-12 text-system-500">
        Aprobadas, por revisar y con campañas activas son de hoy; los aportes, de {enElPeriodo}. Una organización es cada
        nombre distinto del catálogo, de los perfiles y de las campañas (sin contar borradores), sin importar acentos ni
        mayúsculas: hay {contar(d.total, "en total", "en total")}
        {fueraDelCatalogo > 0 ? `, ${contar(fueraDelCatalogo, "fuera del catálogo", "fuera del catálogo")}` : ""}.
      </p>

      {/* 2. Alcance: qué parte de la plataforma tiene organización */}
      <Seccion titulo="Alcance en la plataforma" cuando="hoy">
        <div className={DOS_COLUMNAS}>
          <Bloque titulo="Campañas con y sin organización" nota="Sin contar borradores.">
            <GraficaCircular
              datos={[
                { etiqueta: "Con organización", valor: c.conOrganizacion, color: "brand" },
                { etiqueta: "Sin organización", valor: c.total - c.conOrganizacion, color: "system-light" },
              ]}
              vacio="Todavía no hay campañas."
              descripcion="Campañas con y sin organización"
            />
            <div className="mt-3 border-t border-system-100">
              <ListaClaveValor
                filas={[
                  { clave: "Activas con organización", valor: formatearNumero(c.activasConOrganizacion) },
                  {
                    clave: "Su creador pertenece a esa organización",
                    valor: conPorcentaje(c.coincidenConSuCreador, c.conOrganizacion),
                  },
                  { clave: "Organizaciones con bases publicadas", valor: formatearNumero(d.conBasesPublicadas) },
                ]}
              />
            </div>
          </Bloque>

          <Bloque
            titulo="Personas con y sin organización"
            nota="Las que eligieron una en «¿Perteneces a alguna organización?» (sin cuentas dadas de baja)."
          >
            <GraficaCircular
              datos={[
                { etiqueta: "Con organización", valor: d.personasConOrganizacion, color: "brand" },
                { etiqueta: "Sin organización", valor: d.cuentas - d.personasConOrganizacion, color: "system-light" },
              ]}
              vacio="Todavía no hay cuentas."
              descripcion="Cuentas con y sin organización"
            />
            {m.total > 0 && (
              <div className="mt-3 border-t border-system-100">
                <ListaClaveValor
                  filas={[
                    { clave: "De ellas, crearon alguna campaña", valor: conPorcentaje(m.crearonCampana, m.total) },
                    { clave: "De ellas, aportaron alguna vez", valor: conPorcentaje(m.aportaron, m.total) },
                    { clave: "De ellas, son supervisoras", valor: formatearNumero(m.supervisores) },
                  ]}
                />
              </div>
            )}
          </Bloque>
        </div>
      </Seccion>

      {/* 3. Aportes a campañas con organización, todas juntas */}
      <Seccion
        titulo={`Aportes a campañas con organización ${d.aportes ? NOMBRE_DE_UNIDAD[d.aportes.unidad] : ""}`}
        cuando={enElPeriodo}
      >
        <Bloque>
          {d.aportes ? (
            <GraficaDeTiempo
              serie={d.aportes}
              series={[{ nombre: "Aportes recibidos", color: "brand" }]}
              descripcion={`Aportes recibidos por campañas con organización ${NOMBRE_DE_UNIDAD[d.aportes.unidad]}, ${enElPeriodo}`}
              vacio="No llegaron aportes a campañas con organización en este periodo."
            />
          ) : (
            <Vacio>Sin datos para la gráfica.</Vacio>
          )}
        </Bloque>

        {d.aportesConOrganizacion > 0 && (
          <div className={DOS_COLUMNAS}>
            <Bloque titulo="Cómo están hoy">
              <GraficaCircular
                datos={[
                  { etiqueta: "Aprobados", valor: p.aprobados, color: "brand" },
                  { etiqueta: "Rechazados", valor: p.rechazados, color: "error" },
                  { etiqueta: "En revisión", valor: p.enRevision, color: "warning" },
                ]}
                vacio="Sin aportes en el periodo."
                descripcion="Aportes del periodo a campañas con organización: aprobados, rechazados y en revisión"
              />
            </Bloque>
            <Bloque titulo="En el periodo">
              <ListaClaveValor
                filas={[
                  {
                    clave: `De los ${formatearNumero(d.aportesTotales)} aportes de la plataforma`,
                    valor: conPorcentaje(d.aportesConOrganizacion, d.aportesTotales),
                  },
                  { clave: "Participantes distintos", valor: formatearNumero(p.participantes) },
                  { clave: "Organizaciones que recibieron aportes", valor: formatearNumero(d.conAportes) },
                ]}
              />
            </Bloque>
          </div>
        )}
      </Seccion>

      {/* 4. Temáticas y revisión del catálogo: lo que no está en el listado, por tema y por decisión */}
      <Seccion titulo="Temáticas y revisión del catálogo">
        <div className={DOS_COLUMNAS}>
          <Bloque titulo="Temáticas en las que más trabajan · hoy" nota="Las cinco temáticas con más campañas con organización.">
            {c.tematicas.length === 0 ? (
              <Vacio>Ninguna campaña tiene organización.</Vacio>
            ) : (
              <Reparto anchoEtiqueta={150} anchoValor={30} filas={c.tematicas} />
            )}
          </Bloque>

          <Bloque
            titulo={`Revisión del catálogo · ${enElPeriodo}`}
            nota={
              sinRevision
                ? undefined
                : "Propuestas nuevas: las que escribieron las personas en el periodo y siguen en el catálogo (las que rechazaste ya no están)."
            }
          >
            {sinRevision ? (
              <Vacio>{`Nadie propuso organizaciones y no decidiste ninguna ${enElPeriodo}.`}</Vacio>
            ) : (
              <ListaClaveValor
                filas={[
                  { clave: "Propuestas nuevas", valor: formatearNumero(x.revision.propuestasNuevas) },
                  { clave: "Aprobadas por ti", valor: formatearNumero(x.revision.aprobadas) },
                  { clave: "Rechazadas por ti", valor: formatearNumero(x.revision.rechazadas) },
                ]}
              />
            )}
            {x.revision.laQueMasEspera && (
              <p className="mt-3 border-t border-system-100 pt-3 text-13 text-system-700">
                La que más espera hoy: «{x.revision.laQueMasEspera.nombre}», desde hace{" "}
                {duracion(x.revision.laQueMasEspera.esperaEnSegundos)}.{" "}
                <Link href={RUTA_POR_REVISAR} className={CLASE_ENLACE}>
                  Ir a «Por revisar»
                </Link>
              </p>
            )}
          </Bloque>
        </div>
      </Seccion>

      {/* 5. Lo más específico: cada organización, solo con lo que el listado no muestra */}
      <Seccion titulo="Organizaciones con más actividad" cuando={enElPeriodo}>
        {d.masActivas.length === 0 ? (
          <Bloque>
            <Vacio>{`Ninguna organización recibió aportes ${enElPeriodo}.`}</Vacio>
          </Bloque>
        ) : (
          <Bloque
            nota={`${
              d.conAportes > d.masActivas.length
                ? `Las ${d.masActivas.length} con más aportes aprobados (y después recibidos) de las ${formatearNumero(d.conAportes)} que recibieron aportes ${enElPeriodo}.`
                : `${d.masActivas.length === 1 ? "La única que recibió" : `Las ${d.masActivas.length} que recibieron`} aportes ${enElPeriodo}, primero las de más aprobados y después las de más recibidos.`
            } Campañas activas y bases publicadas son las de hoy; participantes y aportes, los del periodo. Sus miembros y campañas están en el listado.`}
          >
            <ListaDeRenglones etiqueta="Organizaciones con más actividad">
              {d.masActivas.map((o) => (
                <Renglon
                  key={o.nombre}
                  titulo={o.nombre}
                  rotulo={o.enRevision ? "En revisión" : o.origen ? null : "Fuera del catálogo"}
                  detalles={[
                    contar(o.activas, "campaña activa", "campañas activas"),
                    o.publicadas > 0 ? contar(o.publicadas, "base publicada", "bases publicadas") : null,
                    contar(o.participantes, "participante", "participantes"),
                  ]}
                  lateral={
                    <span className="text-right">
                      <span className="block font-mono text-13 font-semibold text-system-900">
                        {contar(o.aprobados, "aprobado", "aprobados")}
                      </span>
                      <span className="block font-mono text-11 text-system-500">
                        de {contar(o.recibidos, "recibido", "recibidos")}
                        {o.rechazados > 0 ? ` · ${contar(o.rechazados, "rechazado", "rechazados")}` : ""}
                      </span>
                    </span>
                  }
                />
              ))}
            </ListaDeRenglones>
          </Bloque>
        )}
      </Seccion>
    </div>
  );
}
