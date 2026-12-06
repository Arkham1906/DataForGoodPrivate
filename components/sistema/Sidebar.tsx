"use client";

// Menú lateral del panel del SuperUsuario (/sistema, /usuarios, /supervisar).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, type ComponentType, type SVGProps } from "react";

import { claseDeOpcionMarcada, useIndicadorDeMenu } from "@/components/ui/useIndicadorDeMenu";
import AvisoDelMenu, { type AvisoDelMenu as AvisoDelMenuTipo } from "@/components/layout/AvisoDelMenu";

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

const MENU: Entrada[] = [
  { href: "/sistema", etiqueta: "Inicio", Icono: IconoInicio, seccion: ["/sistema"], exacto: true },
  // "Pendientes" (2026-11-24) pasó el mismo día a la barra superior (components/layout/BotonDePendientes en sistema/Topbar).
  {
    href: "/usuarios?movil=menu",
    etiqueta: "Usuarios",
    Icono: IconoUsuarios,
    // Sanciones (con Tickets y Apelaciones) volvió a Usuarios el 2026-11-28 por orden del PM.
    // Supervisores y Especialidades dejaron de ser pestañas de Usuarios el 2026-12-05 (a pedido del usuario): son
    // opciones propias, aquí abajo.
    seccion: ["/usuarios", "/sanciones", "/reportes-y-apelaciones", "/tickets", "/apelaciones"],
  },
  // Con sus pestañas Supervisores · Dictámenes; marca también la actividad de cada uno (/usuarios/supervisores/[id]).
  { href: "/usuarios/supervisores", etiqueta: "Supervisores", Icono: IconoRevisar, seccion: ["/usuarios/supervisores"] },
  // Junto a Supervisores: el grupo de temáticas de cada especialidad decide qué supervisa cada uno (2026-11-28).
  { href: "/sistema/especialidades", etiqueta: "Especialidades", Icono: IconoBirrete, seccion: ["/sistema/especialidades"] },
  {
    // Bajo /sistema: /campanas es la pantalla del usuario común.
    href: "/sistema/campanas",
    etiqueta: "Campañas",
    Icono: IconoCampanas,
    seccion: ["/sistema/campanas"],
  },
  { href: "/aportes", etiqueta: "Aportes", Icono: IconoAportes, seccion: ["/aportes"] },
  // Lleva el número de temáticas nuevas por revisar (2026-10-19).
  { href: "/sistema/tematicas", etiqueta: "Temáticas", Icono: IconoEtiqueta, seccion: ["/sistema/tematicas"] },
  // Catálogo de organizaciones del perfil (2026-10-26).
  { href: "/sistema/organizaciones", etiqueta: "Organizaciones", Icono: IconoEdificio, seccion: ["/sistema/organizaciones"] },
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

/**
 * reportesPendientes y tematicasPendientes los cuenta el layout de (panel) (contarReportesPendientes,
 * contarTematicasPendientes); cada uno va como número junto a su opción.
 */
export default function Sidebar({
  reportesPendientes = 0,
  tematicasPendientes = 0,
  apelacionesPendientes = 0,
  ticketsPendientes = 0,
  organizacionesPendientes = 0,
  aviso,
}: {
  reportesPendientes?: number;
  tematicasPendientes?: number;
  /** contarApelacionesPendientes() de lib/apelaciones/apelaciones.ts (2026-11-22). */
  apelacionesPendientes?: number;
  /** Tickets de supervisores por resolver (2026-11-24, contarTicketsPendientes). */
  ticketsPendientes?: number;
  /** Organizaciones que escribieron las personas y esperan revisión (2026-11-29, contarOrganizacionesPorRevisar). */
  organizacionesPendientes?: number;
  /** Recuadro azul del pie (2026-11-10): lo arma el layout con avisoDelMenuParaRoot(). */
  aviso: AvisoDelMenuTipo;
}) {
  const pendientes: Record<string, { numero: number; texto: string }> = {
    "/supervisar/dashboard": { numero: reportesPendientes, texto: "reportes pendientes" },
    // Tickets y apelaciones por resolver, en Usuarios, donde está Sanciones (2026-11-28).
    "/usuarios?movil=menu": { numero: ticketsPendientes + apelacionesPendientes, texto: "reportes de supervisores y apelaciones por resolver" },
    // Temáticas y etiquetas (subtemáticas, 2026-10-27) por revisar: se revisan en la misma pantalla.
    "/sistema/tematicas": { numero: tematicasPendientes, texto: "temáticas o subtemáticas por revisar" },
    "/sistema/organizaciones": { numero: organizacionesPendientes, texto: "organizaciones por revisar" },
  };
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
      <p className="mb-1 px-3 pt-3 text-[10px] font-semibold uppercase tracking-wider text-system-500">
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
                {(pendientes[href]?.numero ?? 0) > 0 ? (
                  <span className="ml-auto rounded-pill bg-error-700 px-2 py-0.5 font-mono text-[10.5px] font-bold text-white">
                    {pendientes[href].numero > 99 ? "99+" : pendientes[href].numero}
                    <span className="sr-only"> {pendientes[href].texto}</span>
                  </span>
                ) : null}
              </Link>
            </Fragment>
          );
        })}
      </nav>

      {/* Nota, no botón: fondo claro y franja lateral para no confundirse con la opción activa del menú. Desde el
          2026-11-10, los pendientes del panel (lib/sistema/aviso-del-menu.ts); sin pendientes, la frase de siempre. */}
      <AvisoDelMenu aviso={aviso} className="mt-5" />
    </aside>
  );
}
