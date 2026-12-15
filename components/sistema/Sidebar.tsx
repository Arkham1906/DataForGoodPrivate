"use client";

// Menú lateral del panel del SuperUsuario (/sistema, /usuarios, /supervisar).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, type ComponentType, type SVGProps } from "react";

import { claseDeOpcionMarcada, useIndicadorDeMenu } from "@/components/ui/useIndicadorDeMenu";
import MarcaDePendientes from "@/components/pendientes/MarcaDePendientes";
import { useTareasDePendientes } from "@/components/pendientes/PendientesDelUsuario";
import type { CategoriaDelPanel, TareasDelPanel } from "@/lib/sistema/aviso-del-menu";

import {
  IconoAportes,
  IconoBirrete,
  IconoCampanas,
  IconoEdificio,
  IconoEscudo,
  IconoEtiqueta,
  IconoInicio,
  IconoRevisar,
  IconoUsuarios,
} from "./icons";

type Entrada = {
  href: string;
  etiqueta: string;
  Icono: ComponentType<SVGProps<SVGSVGElement>>;
  /** Rutas que también deben marcar esta entrada como activa. */
  seccion: string[];
  /** Separado del resto: no es una sección más, es un cambio de modo. */
  apartado?: boolean;
  /** Activa solo en la ruta exacta (Inicio, para no marcarse en /sistema/campanas). */
  exacto?: boolean;
};

// Desde el 2026-12-13 (a pedido del usuario) las opciones que tienen tablero lo abren primero (Usuarios, Campañas,
// Aportes y Organizaciones), como Modo supervisor; antes abrían el directorio, el listado, la bandeja o el catálogo,
// que siguen en sus pestañas. Supervisores, Especialidades y Temáticas no tienen tablero.
// Orden desde el 2026-12-13 (a pedido del usuario): Temáticas, Especialidades, Organizaciones, Usuarios, Supervisores,
// Campañas y Aportes, después de Inicio y antes de Modo supervisor, que va aparte.
const MENU: Entrada[] = [
  { href: "/sistema", etiqueta: "Inicio", Icono: IconoInicio, seccion: ["/sistema"], exacto: true },
  // "Pendientes" (2026-11-24) pasó el mismo día a la barra superior (components/layout/BotonDePendientes en sistema/Topbar).
  // Lleva el número de temáticas nuevas por revisar (2026-10-19).
  { href: "/sistema/tematicas", etiqueta: "Temáticas", Icono: IconoEtiqueta, seccion: ["/sistema/tematicas"] },
  // El grupo de temáticas de cada especialidad decide qué supervisa cada supervisor (2026-11-28).
  { href: "/sistema/especialidades", etiqueta: "Especialidades", Icono: IconoBirrete, seccion: ["/sistema/especialidades"] },
  // Organizaciones del perfil (2026-10-26).
  { href: "/sistema/organizaciones/dashboard", etiqueta: "Organizaciones", Icono: IconoEdificio, seccion: ["/sistema/organizaciones"] },
  {
    href: "/usuarios/dashboard",
    etiqueta: "Usuarios",
    Icono: IconoUsuarios,
    // Sanciones (con Tickets y Apelaciones) volvió a Usuarios el 2026-11-28 por orden del PM.
    // Supervisores y Especialidades dejaron de ser pestañas de Usuarios el 2026-12-05 (a pedido del usuario): son
    // opciones propias del menú.
    seccion: ["/usuarios", "/sanciones", "/reportes-y-apelaciones", "/tickets", "/apelaciones"],
  },
  // Con sus pestañas Supervisores · Dictámenes; marca también la actividad de cada uno (/usuarios/supervisores/[id]).
  { href: "/usuarios/supervisores", etiqueta: "Supervisores", Icono: IconoRevisar, seccion: ["/usuarios/supervisores"] },
  {
    // Bajo /sistema: /campanas es la pantalla del usuario común.
    href: "/sistema/campanas/dashboard",
    etiqueta: "Campañas",
    Icono: IconoCampanas,
    seccion: ["/sistema/campanas"],
  },
  { href: "/aportes/dashboard", etiqueta: "Aportes", Icono: IconoAportes, seccion: ["/aportes"] },
  {
    // Reportes y sanciones están dentro (2026-10-13): lleva el número de reportes pendientes.
    // Abre el Dashboard (2026-11-26), como /supervision del supervisor con cuenta; la lista sigue en /supervisar.
    href: "/supervisar/dashboard",
    etiqueta: "Modo supervisor",
    Icono: IconoEscudo,
    seccion: ["/supervisar"],
    apartado: true,
  },
];

type Tarea = TareasDelPanel[number];

/**
 * Qué pendientes cuenta cada opción del menú (2026-12-06): los mismos de /sistema/pendientes (ProveedorDePendientes del
 * layout), así que cada número suma las marcas rojas que hay dentro de esa opción. Antes, cada número tenía su consulta
 * y «Modo supervisor» contaba solo los reportes, no las campañas por supervisar.
 */
const PENDIENTES_DEL_MENU: Record<string, { cuenta: (t: Tarea) => boolean; texto: string }> = {
  // Reportes de supervisores y apelaciones, en Usuarios, donde está «Reportes de conducta» (2026-11-28; ese nombre, desde el 2026-12-14).
  "/usuarios/dashboard": {
    cuenta: (t) => t.seccion === "tickets" || t.clave.startsWith("apelacion-"),
    texto: "reportes de supervisores y apelaciones por resolver",
  },
  "/usuarios/supervisores": { cuenta: (t) => t.clave === "sin-supervisores", texto: "falta asignar un supervisor" },
  // Campañas por supervisar, datos abiertos por decidir y reportes (la tarea «reportes» cuenta cada reporte).
  "/supervisar/dashboard": {
    cuenta: (t) => (t.seccion === "supervision" && t.clave !== "sin-supervisores") || t.clave === "reportes",
    texto: "campañas, datos abiertos o reportes por atender",
  },
  // Temáticas y etiquetas (subtemáticas, 2026-10-27) por revisar: se revisan en la misma pantalla.
  // Desde el 2026-12-13 cada una lleva a su pestaña (Del sistema, Propuestas, Creadas aquí): se cuentan por su clave.
  "/sistema/tematicas": { cuenta: (t) => t.clave.startsWith("tematica-") || t.clave.startsWith("subtematica-"), texto: "temáticas o subtemáticas por revisar" },
  "/sistema/organizaciones/dashboard": { cuenta: (t) => t.clave.startsWith("organizacion-"), texto: "organizaciones por revisar" },
};

export default function Sidebar({
  categorias,
}: {
  /** Recuadro azul del pie: secciones de /sistema/pendientes con algo pendiente (pendientesDelMenuParaRoot()). */
  categorias: CategoriaDelPanel[];
}) {
  const tareas = useTareasDePendientes();
  const numeroDe = (href: string) =>
    tareas.filter((t) => PENDIENTES_DEL_MENU[href]?.cuenta(t)).reduce((total, t) => total + (t.cantidad ?? 1), 0);
  const pathname = usePathname();
  // Gana la ruta más larga que coincide: /usuarios/supervisores/3 es Supervisores, no Usuarios (2026-12-05).
  let activo: string | null = null;
  let largo = -1;
  for (const { href, seccion, exacto } of MENU) {
    for (const base of seccion) {
      if ((pathname === base || (!exacto && pathname.startsWith(`${base}/`))) && base.length > largo) {
        activo = href;
        largo = base.length;
      }
    }
  }
  // La opción activa la marca una pastilla que se desliza (components/ui/useIndicadorDeMenu.tsx).
  const { navRef, visual, indicador, alElegir } = useIndicadorDeMenu(activo);

  return (
    <aside className="dashboard-root-sidebar dashboard-sidebar w-64 shrink-0 border-r border-system-200 bg-white p-3 lg:sticky lg:top-0 lg:h-[calc(100vh-61px)]">
      <p className="mb-1 px-3 pt-3 text-11 font-semibold uppercase tracking-wider text-system-500">
        Sistema
      </p>

      <nav ref={navRef} aria-label="Secciones del panel" className="dashboard-nav relative flex flex-col gap-1">
        {indicador}
        {MENU.map(({ href, etiqueta, Icono, apartado }) => {
          const marcada = visual === href;

          return (
            <Fragment key={href}>
              {/* Separador aparte, no en el enlace: así no queda dentro de la pastilla. */}
              {apartado ? <span aria-hidden="true" className="my-1.5 border-t border-system-200" /> : null}
              <Link
                href={href}
                data-menu-clave={href}
                aria-current={activo === href ? "page" : undefined}
                onClick={alElegir(href)}
                className={`group relative flex items-center gap-2.5 rounded-pill px-3.5 py-2.5 text-sm font-medium transition-colors duration-300 ${
                  marcada ? claseDeOpcionMarcada() : "text-system-600 hover:bg-system-100 hover:text-system-900"
                }`}
              >
                <Icono className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                {etiqueta}
                <MarcaDePendientes enMenuLateral cantidad={numeroDe(href)} texto={PENDIENTES_DEL_MENU[href]?.texto} className="ml-auto" />
              </Link>
            </Fragment>
          );
        })}
      </nav>

      {/* Nota, no botón: fondo claro y franja lateral para no confundirse con la opción activa del menú. Desde el
          2026-12-06 con el mismo estilo que el de la zona de usuario (components/layout/SidebarNav): «N pendientes en
          moderación» por sección, o «Sin pendientes» (lib/sistema/aviso-del-menu.ts). En móvil no se ve. */}
      <div className="dashboard-sidebar-callout mt-6 rounded-r-lg border-l-4 border-brand-600 bg-brand-50 px-4 py-3 text-13 font-semibold text-brand-800">
        {categorias.length > 0 ? (
          <ul aria-label="Pendientes por categoría" className="space-y-1.5">
            {categorias.map(({ clave, titulo, cantidad }) => (
              <li key={clave}>
                <Link href={`/sistema/pendientes#pendientes-${clave}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                  {cantidad} {cantidad === 1 ? "pendiente" : "pendientes"} en {titulo.toLocaleLowerCase("es-MX")}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Link href="/sistema/pendientes" aria-current={pathname === "/sistema/pendientes" ? "page" : undefined} className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
            Sin pendientes
          </Link>
        )}
      </div>
    </aside>
  );
}
