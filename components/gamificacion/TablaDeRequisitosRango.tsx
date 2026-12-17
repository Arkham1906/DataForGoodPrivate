// «Lo que pide cada rango». Desde el 2026-11-22 cada fila dice lo que pide COMPLETAR ese rango (presentación «completar
// tu rango», lib/gamificacion/rangos.ts); el último no tiene nada que completar.
// 2026-12-17 (pedido del Dr., lienzo «Rangos: sendero a lo ancho»): la tabla deja la pantalla y vive en la ventana de
// «Cómo se sube», junto a la explicación de los rangos. Sin estado: sirve en Server Components.

import { SeccionDeAyuda } from "@/components/ui/partes-de-ayuda";
import type { FilaDeRequisitosDeRango } from "@/lib/gamificacion/mi-progreso-tipos";
import { CLAVES_DE_REQUISITO, ETIQUETAS_CORTAS } from "@/lib/gamificacion/rangos";
import { TEXTOS } from "@/lib/gamificacion/textos";

const nf = new Intl.NumberFormat("es-MX");

export function TablaDeRequisitosDeRangos({ tabla, actual }: { tabla: FilaDeRequisitosDeRango[]; actual: number }) {
  return (
    // En teléfono la tabla se desliza a los lados; la columna del rango queda fija para no perder la fila.
    <div tabIndex={0} role="region" aria-label={TEXTOS.camino.tablaCaption} className="max-h-[52vh] overflow-auto rounded-lg border border-system-100 focus-visible:outline-2 focus-visible:outline-brand-600">
      <table className="w-full min-w-[680px] border-collapse text-13">
        <caption className="sr-only">{TEXTOS.camino.tablaCaption}</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky top-0 left-0 z-20 bg-white px-2.5 py-2.5 text-left text-12 font-bold text-system-700">
              Rango
            </th>
            {CLAVES_DE_REQUISITO.map((clave) => (
              <th key={clave} scope="col" className="sticky top-0 z-10 bg-white px-2.5 py-2.5 text-right text-12 font-bold text-system-700">
                {ETIQUETAS_CORTAS[clave]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tabla.map((f) => {
            const tuya = f.numero === actual;
            const fondo = tuya ? "bg-brand-50" : "bg-white";
            return (
              <tr key={f.numero}>
                <th scope="row" className={`sticky left-0 z-[5] border-t border-system-100 px-2.5 py-2 text-left font-semibold whitespace-nowrap text-system-900 ${fondo}`}>
                  <span className="inline-block w-6 font-mono text-system-600">{f.numero}</span>
                  {/* En teléfono el nombre se corta para que la columna fija deje ver las cifras. */}
                  {f.nombre ? <span className="align-middle max-sm:inline-block max-sm:max-w-[120px] max-sm:truncate">{f.nombre}</span> : (
                    <>
                      <span aria-hidden="true" className="inline-block h-2.5 w-[72px] rounded-pill bg-system-700/20 align-middle blur-[2px]" />
                      <span className="sr-only">Nombre por descubrir</span>
                    </>
                  )}
                  {tuya && <span className="ml-2 rounded-pill bg-brand-600 px-2 py-0.5 align-middle text-11 font-bold text-white max-sm:sr-only">Tu rango</span>}
                </th>
                {f.requisitos ? (
                  CLAVES_DE_REQUISITO.map((clave) => (
                    <td key={clave} className={`border-t border-system-100 px-2.5 py-2 text-right font-mono whitespace-nowrap text-system-900 ${fondo}`}>
                      {nf.format(f.requisitos?.[clave] ?? 0)}
                    </td>
                  ))
                ) : (
                  <td colSpan={CLAVES_DE_REQUISITO.length} className={`border-t border-system-100 px-2.5 py-2 text-right text-system-600 ${fondo}`}>
                    {TEXTOS.camino.tablaUltimo}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Contenido de la ventana «Cómo se sube»: qué es un rango y lo que pide cada uno. */
export default function AyudaDeRangos({ tabla, actual, total }: { tabla: FilaDeRequisitosDeRango[]; actual: number; total: number }) {
  return (
    <div className="space-y-5">
      <p>{TEXTOS.ayudas.rango.texto}</p>
      <SeccionDeAyuda titulo={TEXTOS.camino.tablaTitulo}>
        <p className="mb-3 text-13">{TEXTOS.camino.horizonte(actual, total)}</p>
        <TablaDeRequisitosDeRangos tabla={tabla} actual={actual} />
        <p className="mt-2 text-12 text-system-600">{TEXTOS.camino.tablaNota}</p>
      </SeccionDeAyuda>
    </div>
  );
}
