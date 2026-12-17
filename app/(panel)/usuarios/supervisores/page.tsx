// Pantalla /usuarios/supervisores: lista de supervisores y resumen de su actividad.
// Server Component. Datos: lib/usuarios/supervisores.ts. Búsqueda (?q=, nombre o correo) con FiltrosEnLaUrl bajo las
// cifras, a todo el ancho como el resto del panel (2026-11-29; antes buscador.tsx, de 200 px junto al título).
// Desde el 2026-11-29 tiene pestañas Supervisores · Dictámenes (/usuarios/supervisores/dictamenes).
// Filtros (2026-12-14, a pedido del usuario: «agrega filtros a los supervisores»), como en el listado de organizaciones:
// ?rol= (con el rol o ya sin él), ?especialidad= (la clave de la especialidad de su perfil, o «sin-especialidad») y
// ?actividad= (con o sin campañas a su cargo, con o sin acciones en 30 días, o sin temáticas para supervisar: su
// especialidad no tiene temáticas y no recibe campañas nuevas, lib/supervision/alcance-tematico.ts), y ?orden= con el
// «Ordenar por» de siempre (sistema/OrdenEnLaUrl) en una columna angosta. Se aplican aquí sobre la lista ya leída.

import type { Metadata } from "next";

import FiltrosEnLaUrl, { type ListaDeFiltro } from "@/components/sistema/FiltrosEnLaUrl";
import OrdenEnLaUrl from "@/components/sistema/OrdenEnLaUrl";
import Subtabs from "@/components/sistema/subtabs";
import { PESTANAS_SUPERVISORES } from "@/lib/usuarios/dashboard";
import { Encabezado, EnlaceBoton, formatearNumero } from "@/components/sistema/ui";
import MetricCard from "@/components/sistema/MetricCard";
import { ListaDeRenglones, Renglon } from "@/components/sistema/Renglones";
import Tag from "@/components/sistema/Tag";
import {
  type Supervisor,
  formatearFechaHoraSup,
  formatearFechaSup,
  listarSupervisores,
  obtenerResumenDeSupervisores,
  opcionesDeEspecialidad,
  tieneLaEspecialidad,
} from "@/lib/usuarios/supervisores";
import { cuantosDeCuantos, opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import { alcancesDeSupervisores } from "@/lib/supervision/alcance-tematico";
import { exigirSesionRoot } from "@/lib/supervision/root";

export const metadata: Metadata = { title: "Supervisores" };
export const dynamic = "force-dynamic";

const ROLES = ["con-rol", "sin-rol"] as const;
const ACTIVIDADES = ["con-campanas", "sin-campanas", "con-acciones", "sin-acciones", "sin-tematicas"] as const;
const ORDENES = ["nombre", "campanas", "dictamenes", "acciones", "nuevos"] as const;

const OPCIONES_DE_ORDEN = [
  { value: "", label: "Actividad reciente" },
  { value: "nombre", label: "Nombre (A-Z)" },
  { value: "campanas", label: "Más campañas" },
  { value: "dictamenes", label: "Más dictámenes" },
  { value: "acciones", label: "Más acciones (30 días)" },
  { value: "nuevos", label: "Supervisores más nuevos" },
];

const porNombre = new Intl.Collator("es", { sensitivity: "base" }).compare;
const fecha = (f: Date | null) => f?.getTime() ?? 0;

/** Sin `orden`, el de listarSupervisores(): primero quienes tienen el rol y, entre ellos, la actividad más reciente. */
const ORDEN: Record<(typeof ORDENES)[number], (a: Supervisor, b: Supervisor) => number> = {
  nombre: (a, b) => porNombre(a.nombre, b.nombre),
  campanas: (a, b) => b.campanasACargo - a.campanasACargo || porNombre(a.nombre, b.nombre),
  dictamenes: (a, b) => b.dictamenes - a.dictamenes || porNombre(a.nombre, b.nombre),
  acciones: (a, b) => b.accionesEnRango - a.accionesEnRango || porNombre(a.nombre, b.nombre),
  // Los que tienen fecha de alta primero (los «sin registrar» se asignaron antes de la bitácora: son los más viejos).
  nuevos: (a, b) => fecha(b.desde) - fecha(a.desde) || porNombre(a.nombre, b.nombre),
};

export default async function SupervisoresPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; rol?: string; especialidad?: string; actividad?: string; orden?: string }>;
}) {
  await exigirSesionRoot();
  const { q, ...sp } = await searchParams;
  const [resumen, todos, alcances] = await Promise.all([
    obtenerResumenDeSupervisores(),
    listarSupervisores(q),
    alcancesDeSupervisores(),
  ]);

  // Las especialidades que tienen hoy los supervisores de la lista, por nombre; la clave va en la URL.
  const especialidades = opcionesDeEspecialidad(todos);

  const filtros: ListaDeFiltro[] = [
    {
      clave: "rol",
      etiqueta: "Rol",
      todas: "Rol: todos",
      opciones: [
        { valor: "con-rol", etiqueta: "Con el rol" },
        { valor: "sin-rol", etiqueta: "Ya no tienen el rol" },
      ],
    },
    { clave: "especialidad", etiqueta: "Especialidad", todas: "Especialidad: todas", opciones: especialidades },
    {
      clave: "actividad",
      etiqueta: "Actividad",
      todas: "Actividad: toda",
      opciones: [
        { valor: "con-campanas", etiqueta: "Con campañas a su cargo" },
        { valor: "sin-campanas", etiqueta: "Sin campañas a su cargo" },
        { valor: "con-acciones", etiqueta: "Con acciones en 30 días" },
        { valor: "sin-acciones", etiqueta: "Sin acciones en 30 días" },
        { valor: "sin-tematicas", etiqueta: "Sin temáticas para supervisar" },
      ],
    },
  ];

  const rol = opcionDeLaUrl(sp.rol, ROLES);
  const especialidad = opcionDeLaUrl(sp.especialidad, especialidades.map((o) => o.valor));
  const actividad = opcionDeLaUrl(sp.actividad, ACTIVIDADES);
  const orden = opcionDeLaUrl(sp.orden, ORDENES);
  // Sin temáticas: puede supervisar (alcancesDeSupervisores solo trae a los activos: con el rol, correo verificado, sin
  // baja ni sanción que bloquee) y su especialidad no tiene temáticas, así que no recibe campañas nuevas.
  const sinTematicas = (s: Supervisor) => alcances.get(Number(s.id))?.tematicas.length === 0;
  const ACTIVIDAD: Record<(typeof ACTIVIDADES)[number], (s: Supervisor) => boolean> = {
    "con-campanas": (s) => s.campanasACargo > 0,
    "sin-campanas": (s) => s.campanasACargo === 0,
    "con-acciones": (s) => s.accionesEnRango > 0,
    "sin-acciones": (s) => s.accionesEnRango === 0,
    "sin-tematicas": sinTematicas,
  };

  const supervisores = todos.filter(
    (s) =>
      (!rol || s.conRol === (rol === "con-rol")) &&
      (!especialidad || tieneLaEspecialidad(s, especialidad)) &&
      (!actividad || ACTIVIDAD[actividad](s)),
  );
  if (orden) supervisores.sort(ORDEN[orden]);
  const filtrando = Boolean(rol || especialidad || actividad);

  return (
    <div>
      <Subtabs pestanas={PESTANAS_SUPERVISORES} etiquetaAria="Secciones de supervisores" apariencia="carpeta" />

      <Encabezado
        titulo="Supervisores"
        descripcion="Las personas con el rol de Supervisor y lo que han hecho: campañas que dictaminaron, reportes y sanciones."
        subtitulo={`${resumen.conRolActivo} con el rol activo · ${resumen.accionesEjecutadas} acciones en los últimos 30 días`}
      />

      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="max-md:text-center">
          <MetricCard label="Con rol activo" value={formatearNumero(resumen.conRolActivo)} />
        </div>
        <div className="max-md:text-center">
          <MetricCard label="Campañas a su cargo" value={formatearNumero(resumen.campanasACargo)} />
        </div>
        <div className="max-md:text-center">
          <MetricCard label="Acciones ejecutadas" value={formatearNumero(resumen.accionesEjecutadas)} />
        </div>
        <div className="max-md:text-center">
          <MetricCard label="Acciones revertidas" value={formatearNumero(resumen.accionesRevertidas)} />
        </div>
      </div>

      <FiltrosEnLaUrl
        busqueda={{ etiqueta: "Buscar supervisor", placeholder: "Buscar supervisor por nombre o correo" }}
        listas={filtros}
        extra={<OrdenEnLaUrl opciones={OPCIONES_DE_ORDEN} compacto />}
        tituloPanelMovil="Filtros de supervisores"
      />

      {supervisores.length === 0 ? (
        <p className="py-7 text-13 text-system-600">
          {q && filtrando
            ? "Ningún supervisor coincide con la búsqueda y los filtros elegidos."
            : filtrando
              ? "Ningún supervisor coincide con los filtros elegidos."
              : "Ningún supervisor coincide con la búsqueda."}
        </p>
      ) : (
        <>
          {supervisores.length < todos.length && (
            <p className="mb-3 text-12 text-system-500">
              {cuantosDeCuantos(supervisores.length, todos.length)} supervisores
            </p>
          )}
          <div className="space-y-3 md:hidden">
            {supervisores.map((s) => (
              <article key={s.id} className="rounded-lg border border-system-200 bg-white p-4 shadow-sm">
                <div className="min-w-0">
                  <p className="break-words text-14 font-bold leading-snug text-system-900">{s.nombre}</p>
                  <p className="mt-1 text-11 text-system-500">
                    {s.conRol ? `Supervisor desde ${formatearFechaSup(s.desde)}` : "Ya no tiene el rol"}
                    {` · ${s.especialidad ?? "Sin especialidad"}`}
                  </p>
                  {sinTematicas(s) && (
                    <div className="mt-2">
                      <Tag tone="warn">Sin temáticas para supervisar</Tag>
                    </div>
                  )}
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-system-200 pt-3">
                  <div>
                    <dt className="text-11 text-system-600">Campañas</dt>
                    <dd className="mt-0.5 font-mono text-14 font-semibold tabular-nums text-system-900">
                      {formatearNumero(s.campanasACargo)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-11 text-system-600">Dictámenes</dt>
                    <dd className="mt-0.5 font-mono text-14 font-semibold tabular-nums text-system-900">
                      {formatearNumero(s.dictamenes)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-11 text-system-600">Acciones (30 días)</dt>
                    <dd className="mt-0.5 font-mono text-14 font-semibold tabular-nums text-system-900">
                      {formatearNumero(s.accionesEnRango)}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-11 text-system-600">Última actividad</dt>
                    <dd className="mt-0.5 break-words text-12 leading-snug text-system-900">
                      {formatearFechaHoraSup(s.ultimaActividad)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 grid">
                  <EnlaceBoton href={`/usuarios/supervisores/${s.id}`}>
                    Ver actividad<span className="sr-only"> de {s.nombre}</span>
                  </EnlaceBoton>
                </div>
              </article>
            ))}
          </div>

          {/* Escritorio: renglones como la vista de lista de Mis aportes (2026-11-25); toda la tarjeta abre su actividad. */}
          <ListaDeRenglones etiqueta="Supervisores" soloEscritorio>
            {supervisores.map((s) => (
              <Renglon
                key={s.id}
                href={`/usuarios/supervisores/${s.id}`}
                titulo={s.nombre}
                detalles={[
                  // Sin fecha de alta (rol dado fuera del panel), solo "Supervisor": "desde sin registrar" no se lee bien.
                  s.conRol ? (s.desde ? `Supervisor desde ${formatearFechaSup(s.desde)}` : "Supervisor") : null,
                  // La especialidad decide qué temáticas supervisa (2026-12-14, con el filtro Especialidad).
                  s.especialidad ?? "Sin especialidad",
                  `${formatearNumero(s.campanasACargo)} ${s.campanasACargo === 1 ? "campaña" : "campañas"} a su cargo`,
                  `${formatearNumero(s.dictamenes)} ${s.dictamenes === 1 ? "dictamen" : "dictámenes"}`,
                  `${formatearNumero(s.accionesEnRango)} ${s.accionesEnRango === 1 ? "acción" : "acciones"} en 30 días`,
                  `Última actividad: ${formatearFechaHoraSup(s.ultimaActividad)}`,
                ]}
                lateral={
                  !s.conRol ? (
                    <Tag tone="warn">Ya no tiene el rol</Tag>
                  ) : sinTematicas(s) ? (
                    <Tag tone="warn">Sin temáticas para supervisar</Tag>
                  ) : null
                }
              />
            ))}
          </ListaDeRenglones>
        </>
      )}
    </div>
  );
}
