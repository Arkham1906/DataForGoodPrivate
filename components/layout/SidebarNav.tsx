"use client";

// Menú lateral de la zona de usuario. Agrega "Supervisión" (bajo el título "Supervisar") si el usuario tiene rol supervisor
// y "Revisor de aportes" (bajo "Revisar") si tiene rol revisor o, desde el 2026-12-11, si lo fue (para su historial;
// lib/revisiones/historial.ts); igual "Supervisión", que sin el rol lleva a /cuenta/historial-supervision. La opción activa la marca una pastilla que
// se desliza entre opciones (components/ui/useIndicadorDeMenu.tsx). Cada opción lleva su ícono, como el
// menú del SuperUsuario (2026-10-27; mismos íconos de components/sistema/icons.tsx).
// El recuadro de pendientes enlaza a las categorías de /pendientes con actividad.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, type ComponentType, type SVGProps } from "react";
import {
  IconoAportes,
  IconoBuscar,
  IconoCampanas,
  IconoEscudo,
  IconoInicio,
  IconoRevisar,
  IconoProgreso
} from "@/components/sistema/icons";
import { claseDeOpcionMarcada, useIndicadorDeMenu } from "@/components/ui/useIndicadorDeMenu";
import type { SessionUser } from "@/lib/session";
import { RUTA_DEL_HISTORIAL_DE_SUPERVISION } from "@/lib/moderacion/rutas";
import PotenciadorDelMenu from "@/components/gamificacion/PotenciadorDelMenu";
import BienvenidaDelMenu from "@/components/gamificacion/bienvenida/BienvenidaDelMenu";
import RetoDelMenu from "@/components/gamificacion/reto/RetoDelMenu";
import type { SemanaDeBienvenida } from "@/lib/gamificacion/bienvenida-tipos";
import type { ResumenDePotenciadores } from "@/lib/gamificacion/progreso-tipos";
import type { ResumenDePendientes } from "@/lib/usuarios/aviso-del-menu";
import MarcaDePendientes from "@/components/pendientes/MarcaDePendientes";

type Opcion = {
  href: string;
  label: string;
  Icono: ComponentType<SVGProps<SVGSVGElement>>;
  /** Abre una sección aparte: línea y título como "Participar" (2026-11-12, a pedido del usuario). */
  seccion?: string;
  categoriaPendiente?: string;
};

// Mismo estilo que el título "Participar".
const CLASE_DE_TITULO = "px-2 text-11 font-semibold uppercase tracking-wider text-system-500";

// Todas las opciones se marcan en azul (accent), el color principal del sistema.
const NAV_ITEMS: Opcion[] = [
  // Inicio (2026-10-24): la primera pantalla al iniciar sesión.
  { href: "/inicio", label: "Inicio", Icono: IconoInicio },
  { href: "/progreso", label: "Mi progreso", Icono: IconoProgreso },
  // "Explorar campañas" desde el 2026-10-27 (antes "Explorar"), a pedido del usuario.
  { href: "/campanas", label: "Explorar campañas", Icono: IconoBuscar },
  { href: "/mis-aportes", label: "Mis aportes", Icono: IconoAportes },
  { href: "/mis-campanas", label: "Mis campañas", Icono: IconoCampanas, categoriaPendiente: "campanas" },
];

export default function SidebarNav({
  usuario,
  pendientes,
  potenciadores,
  bienvenida = null,
  conHistorialDeRevision = false,
  conHistorialDeSupervision = false,
}: {
  usuario: SessionUser;
  pendientes: ResumenDePendientes["categorias"];
  /** Potenciador activo, debajo de los pendientes; null si no hay datos de progreso. */
  potenciadores: ResumenDePotenciadores | null;
  /** Semana de bienvenida en curso (2026-12-05), debajo del potenciador; null fuera de ella. */
  bienvenida?: SemanaDeBienvenida | null;
  /** Sin el rol, pero fue revisor (2026-12-11): conserva la opción para consultar su historial. */
  conHistorialDeRevision?: boolean;
  /** Sin el rol, pero fue supervisor (2026-12-11): «Supervisión» lleva a su historial. */
  conHistorialDeSupervision?: boolean;
}) {
  const pathname = usePathname();
  const roles = Array.isArray(usuario.role) ? usuario.role : [];

  const opciones: Opcion[] = [
    ...NAV_ITEMS,
    ...(roles.includes("revisor") || conHistorialDeRevision
      ? [{
          href: "/revisiones",
          label: "Revisor de aportes",
          Icono: IconoRevisar,
          seccion: "Revisar",
          categoriaPendiente: "revision",
        }]
      : []),
    ...(roles.includes("supervisor")
      ? [{ href: "/supervision", label: "Supervisión", Icono: IconoEscudo, seccion: "Supervisar", categoriaPendiente: "supervision" }]
      : conHistorialDeSupervision
        ? [{ href: RUTA_DEL_HISTORIAL_DE_SUPERVISION, label: "Supervisión", Icono: IconoEscudo, seccion: "Supervisar" }]
        : []),
  ];

  // /progreso tiene su propia opción desde b30fa597 (Andrey, 2026-12-06); antes se marcaba "Inicio".
  const activo = opciones.find((o) => pathname.startsWith(o.href))?.href ?? null;
  const { navRef, visual, indicador, alElegir } = useIndicadorDeMenu(activo);

  return (
    <aside aria-label="Menú de la cuenta" className="dashboard-user-nav dashboard-sidebar w-64 shrink-0 border-r border-system-200 bg-white p-4 lg:sticky lg:top-0 lg:h-[calc(100vh-61px)]">
      <p className={`mb-3 ${CLASE_DE_TITULO}`}>Participar</p>
      <nav ref={navRef} aria-label="Secciones" className="dashboard-nav relative flex flex-col gap-1">
        {indicador}
        {opciones.map((item) => {
          const marcada = visual === item.href;
          return (
            <Fragment key={item.href}>
              {item.seccion ? <span aria-hidden="true" className="my-1.5 border-t border-system-200" /> : null}
              {/* En móvil el menú es una tira horizontal y "Participar" se oculta: los títulos también. */}
              {item.seccion ? <p className={`mb-1 max-md:hidden ${CLASE_DE_TITULO}`}>{item.seccion}</p> : null}
              <Link
                href={item.href}
                data-menu-clave={item.href}
                aria-current={activo === item.href ? "page" : undefined}
                onClick={alElegir(item.href)}
                className={`group relative flex items-center gap-2.5 rounded-pill px-3.5 py-2.5 text-sm font-medium transition-colors duration-300 ${
                  marcada ? claseDeOpcionMarcada() : "text-system-600 hover:bg-system-100 hover:text-system-900"
                }`}
              >
                <item.Icono className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                {item.label}
                <MarcaDePendientes
                  enMenuLateral
                  cantidad={pendientes.find((p) => p.clave === item.categoriaPendiente)?.cantidad}
                  className="ml-auto"
                />
              </Link>
            </Fragment>
          );
        })}
      </nav>

      <div className="dashboard-sidebar-callout mt-6 rounded-r-lg border-l-4 border-brand-600 bg-brand-50 px-4 py-3 text-13 font-semibold text-brand-800">
        {pendientes.length > 0 ? (
          <>
            <p className="mb-1.5">Pendientes:</p>
            <ul aria-label="Pendientes por categoría" className="space-y-1.5">
              {pendientes.map(({ clave, titulo, cantidad }) => (
                <li key={clave}>
                  <Link href={`/pendientes#pendientes-${clave}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                    {cantidad} en {titulo.toLocaleLowerCase("es-MX")}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <Link href="/pendientes" aria-current={pathname === "/pendientes" ? "page" : undefined} className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
            Sin pendientes
          </Link>
        )}
      </div>
      {/* Reto del día en curso (2026-12-15): el más urgente, primero; en teléfono sigue el contador flotante. */}
      <RetoDelMenu />
      <PotenciadorDelMenu potenciadores={potenciadores} />
      <BienvenidaDelMenu semana={bienvenida} potenciadores={potenciadores} />
    </aside>
  );
}
