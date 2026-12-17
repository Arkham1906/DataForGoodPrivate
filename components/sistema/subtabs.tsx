"use client";

// Pestañas secundarias del panel (p. ej. Dashboard / Directorio / Sanciones).
// Desde el 2026-12-05 (a pedido del usuario), en escritorio todas se ven como las de Usuarios: la elegida en azul con
// su línea y las demás sin fondo (antes, con `listaEnMovil`, `unaFilaEnMovil` o `distribuidasEnMovil`, las no elegidas
// conservaban el cuadro blanco del teléfono). En el teléfono no cambia nada.

import Link from "next/link";
import { usePathname } from "next/navigation";
import MarcaDePendientes from "@/components/pendientes/MarcaDePendientes";
import { MarcaDelUsuario, type SeleccionDePendientes } from "@/components/pendientes/PendientesDelUsuario";
import estilosDeCarpeta from "@/components/ui/PestanasDeCarpeta.module.css";
import { usePestanaVisible } from "@/components/ui/usePestanaVisible";

/** `tambienEn` (2026-11-13): otras rutas exactas donde la pestaña también se marca (p. ej. "Campañas" del
 * revisor en /revisiones/finalizadas). `numero` indica cuántos pendientes representa el aviso junto a la etiqueta;
 * `textoDelNumero` describe el conteo para el lector de pantalla. */
export type Pestana = {
  href: string;
  etiqueta: string;
  tambienEn?: string[];
  cantidad?: number;
  unaLinea?: boolean;
  punto?: string;
  numero?: number;
  textoDelNumero?: string;
  pendientes?: SeleccionDePendientes;
};

export default function Subtabs({
  pestanas,
  etiquetaAria,
  hrefActivo,
  listaEnMovil = false,
  distribuidasEnMovil = false,
  unaFilaEnMovil = false,
  volverAlMenuEnMovil = false,
  menuInicialMovil = false,
  estiloSupervision,
  apariencia,
  seguidoDeEstados = false,
}: {
  pestanas: Pestana[];
  etiquetaAria: string;
  hrefActivo?: string;
  listaEnMovil?: boolean;
  distribuidasEnMovil?: boolean;
  unaFilaEnMovil?: boolean;
  volverAlMenuEnMovil?: boolean;
  menuInicialMovil?: boolean;
  estiloSupervision?: "principal" | "estados";
  apariencia?: "carpeta" | "rectangular";
  seguidoDeEstados?: boolean;
}) {
  const pathname = usePathname();
  const comoCarpetas = apariencia === "carpeta" || apariencia === "rectangular";
  const barra = usePestanaVisible<HTMLElement>(comoCarpetas ? hrefActivo ?? pathname : null);
  const margen = seguidoDeEstados ? "mb-3" : "mb-6";

  return (
    <nav
      ref={comoCarpetas ? barra : undefined}
      aria-label={etiquetaAria}
      className={`${margen} ${comoCarpetas ? estilosDeCarpeta.barra : seguidoDeEstados || estiloSupervision ? "min-w-0" : ""}`}
    >
      {volverAlMenuEnMovil && (
        <Link
          href="/usuarios?movil=menu"
          className="mb-4 inline-flex items-center rounded-pill border border-system-300 bg-white px-3.5 py-2 text-13 font-semibold text-system-600 hover:bg-system-100 md:hidden"
        >
          <span aria-hidden="true" className="mr-2">←</span>
          Menú de usuarios
        </Link>
      )}

      <div
        className={
          comoCarpetas ? estilosDeCarpeta.lista
          : estiloSupervision === "estados"
            ? "flex w-full gap-1.5 overflow-x-auto rounded-lg bg-system-100 p-1.5"
            : estiloSupervision === "principal"
              ? "flex w-full gap-1 overflow-x-auto border-b border-system-200"
              : volverAlMenuEnMovil
            ? "hidden md:flex md:flex-wrap md:gap-1 md:border-b md:border-system-200"
            : listaEnMovil
              ? "grid min-h-[65svh] grid-cols-1 auto-rows-fr gap-3 md:min-h-0 md:auto-rows-auto md:flex md:flex-wrap md:gap-1 md:border-b md:border-system-200"
              : unaFilaEnMovil
                ? "grid grid-cols-3 gap-1 md:flex md:flex-wrap md:gap-1 md:border-b md:border-system-200"
                : distribuidasEnMovil
                ? "grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-1 md:border-b md:border-system-200"
              : "flex flex-wrap gap-1 border-b border-system-200"
        }
      >
        {pestanas.map(({ href, etiqueta, tambienEn, cantidad, unaLinea, punto, numero, textoDelNumero, pendientes }) => {
          const activa = hrefActivo === undefined ? pathname === href || (tambienEn?.includes(pathname) ?? false) : hrefActivo === href;
          const esDirectorioDesdeMenu = menuInicialMovil && href === "/usuarios" && activa;
          return (
            <Link
              key={href}
              href={href}
              aria-current={activa && !esDirectorioDesdeMenu ? "page" : undefined}
              className={comoCarpetas ? `${estilosDeCarpeta.pestana} ${unaLinea ? estilosDeCarpeta.pestanaUnaLinea : ""}` : `${!estiloSupervision && cantidad !== undefined ? "max-md:flex-wrap" : ""} ${
                estiloSupervision === "estados"
                  ? `inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-3 py-2 text-13 font-medium transition-colors ${
                      activa ? "bg-brand-600 font-bold text-white" : "bg-transparent text-system-600 hover:bg-white hover:text-system-900"
                    }`
                  : estiloSupervision === "principal"
                    ? `inline-flex shrink-0 items-center whitespace-nowrap border-b-2 px-4 py-3 text-13 font-medium transition-colors ${
                        activa ? "border-brand-600 font-bold text-brand-600" : "border-transparent text-system-600 hover:bg-system-100 hover:text-system-900"
                      }`
                    : listaEnMovil
                  ? esDirectorioDesdeMenu
                    ? "flex items-center rounded-lg border border-system-200 bg-white px-5 py-5 text-base font-medium text-system-600 transition-colors hover:bg-system-100 hover:text-system-900 md:-mb-px md:rounded-none md:border-0 md:border-b-2 md:border-brand-600 md:bg-transparent md:px-4 md:py-2.5 md:text-13 md:font-bold md:text-brand-600"
                    : `flex items-center rounded-lg border px-5 py-5 text-base font-medium transition-colors md:-mb-px md:rounded-none md:border-0 md:border-b-2 md:px-4 md:py-2.5 md:text-13 ${
                        activa
                          ? "border-brand-600 bg-brand-600 text-white md:bg-transparent md:font-bold md:text-brand-600"
                          : "border-system-200 bg-white text-system-600 hover:bg-system-100 hover:text-system-900 md:border-transparent md:bg-transparent md:hover:bg-system-100"
                      }`
                  : unaFilaEnMovil
                    ? `flex min-w-0 items-center justify-center whitespace-nowrap rounded-lg border px-1 py-3 text-center text-12 font-medium transition-colors md:-mb-px md:flex-none md:rounded-none md:border-0 md:border-b-2 md:px-4 md:py-2.5 md:text-13 ${
                        activa
                          ? "border-brand-600 bg-brand-600 font-bold text-white md:bg-transparent md:text-brand-600"
                          : "border-system-200 bg-white text-system-600 hover:bg-system-100 hover:text-system-900 md:border-transparent md:bg-transparent md:hover:bg-system-100"
                      }`
                  : distribuidasEnMovil
                    ? `flex items-center justify-center rounded-lg border px-2 py-3 text-center text-13 font-medium transition-colors md:-mb-px md:flex-none md:rounded-none md:border-0 md:border-b-2 md:px-4 md:py-2.5 ${
                        activa
                          ? "border-brand-600 bg-brand-600 font-bold text-white md:bg-transparent md:text-brand-600"
                          : "border-system-200 bg-white text-system-600 hover:bg-system-100 hover:text-system-900 md:border-transparent md:bg-transparent md:hover:bg-system-100"
                      }`
                  : `-mb-px border-b-2 px-4 py-2.5 text-13 font-medium transition-colors ${
                      activa
                        ? "border-brand-600 font-bold text-brand-600"
                        : "border-transparent text-system-600 hover:bg-system-100 hover:text-system-900"
                    }`
              }`}
            >
              {pendientes && <MarcaDelUsuario {...pendientes} className={comoCarpetas ? undefined : "mr-1.5"} />}
              <MarcaDePendientes cantidad={numero} texto={textoDelNumero} className={comoCarpetas ? undefined : "mr-1.5"} />
              {punto && <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${punto}`} />}
              <span className={comoCarpetas ? estilosDeCarpeta.etiqueta : undefined}>{etiqueta}</span>
              {cantidad !== undefined && (
                <span className={comoCarpetas ? estilosDeCarpeta.cantidad : `ml-1.5 font-mono text-12 ${estiloSupervision === "estados" && activa ? "text-white" : "text-system-500"}`}>
                  ({cantidad})
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
