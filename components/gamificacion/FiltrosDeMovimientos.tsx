"use client";

// Filtros de más del historial de EXP (2026-12-17, pedido del Dr.: «que el filtro tenga más opciones»; lienzo «EXP: más
// opciones de filtro», opción A, elegida por Andrey). Va debajo de los chips de tipo en components/gamificacion/
// HistorialDeExp:
// - Fila de tres selectores: Periodo (lib/periodo; «Fechas específicas» abre Desde / Hasta con Aplicar), Campaña (solo
//   las campañas con movimientos de la persona) y Ordenar por.
// - Con «Aportes» elegido, una fila «Solo aportes»: calificación (Sobresaliente o más / Excepcional), Con potenciador
//   y tipo de dato. Cada botón se activa y se desactiva con otro toque.
// - Con algún filtro, el resumen «N movimientos · +X EXP con estos filtros» y «Quitar filtros».
// En teléfono los selectores y la fila de aportes se pliegan tras el botón «Más filtros» (con cuántos hay activos).
// El estado lo lleva HistorialDeExp; este componente solo avisa los cambios.

import { useId, useState } from "react";
import CampoDeFecha from "@/components/ui/CampoDeFecha";
import { FlechaDeFiltro } from "@/components/ui/SelectDeFiltro";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import type { TipoDeAporte } from "@/lib/gamificacion/exp-reglas";
import {
  ORDENES_DE_MOVIMIENTOS,
  PERIODOS_DEL_HISTORIAL,
  type CalificacionDeFiltro,
  type OpcionesDeMovimientos,
  type OrdenDeMovimientos,
} from "@/lib/gamificacion/historial-exp-tipos";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import type { ClaveDePeriodo } from "@/lib/periodo";
import { TEXTOS } from "@/lib/gamificacion/textos";

const T = TEXTOS.historialDeExp.mas;
const TIPOS_DE_DATO: TipoDeAporte[] = ["foto", "video", "audio", "documento", "texto"];
const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

/** Selector nativo con la etiqueta encima del valor, como «Ordenar por» de Campañas (ui/SelectorDeOrden). */
function Selector({
  etiqueta,
  valor,
  activo,
  opciones,
  onCambiar,
}: {
  etiqueta: string;
  valor: string;
  activo: boolean;
  opciones: { value: string; label: string }[];
  onCambiar: (valor: string) => void;
}) {
  return (
    <label
      className={`relative flex min-h-11 min-w-0 flex-col justify-center rounded-pill border py-1 pr-10 pl-3.5 transition-colors focus-within:ring-2 focus-within:ring-brand-100 hover:border-brand-600 ${
        activo ? "border-brand-600 bg-brand-50" : "border-system-300 bg-white"
      }`}
    >
      <span aria-hidden="true" className="text-11 font-medium text-system-600">{etiqueta}</span>
      <span aria-hidden="true" className="truncate text-12 font-semibold text-system-900">
        {opciones.find((o) => o.value === valor)?.label ?? ""}
      </span>
      <FlechaDeFiltro />
      <select aria-label={etiqueta} value={valor} onChange={(e) => onCambiar(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
        {opciones.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Alternable({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`min-h-9 shrink-0 rounded-pill border px-3 text-12 font-semibold transition-colors ${FOCO} ${
        activo ? "border-brand-600 bg-brand-50 text-brand-700" : "border-system-300 bg-white text-system-700 hover:bg-system-50"
      }`}
    >
      {children}
    </button>
  );
}

export default function FiltrosDeMovimientos({
  opciones,
  campanas,
  cambiar,
  activos,
  abiertoEnMovil,
}: {
  opciones: OpcionesDeMovimientos;
  campanas: { id: number; nombre: string }[];
  cambiar: (parcial: Partial<OpcionesDeMovimientos>) => void;
  /** Cuántos filtros de más hay activos (para el botón de teléfono, que vive en HistorialDeExp). */
  activos: number;
  abiertoEnMovil: boolean;
}) {
  const id = useId();
  // «Fechas específicas»: Desde / Hasta en borrador hasta pulsar Aplicar.
  const [fechas, setFechas] = useState<{ abierto: boolean; desde: string; hasta: string }>({
    abierto: false,
    desde: opciones.periodo.desde ?? "",
    hasta: opciones.periodo.hasta ?? "",
  });
  const personalizado = opciones.periodo.clave === "personalizado";
  const elegirPeriodo = (clave: string) => {
    if (clave === "personalizado") {
      setFechas((f) => ({ ...f, abierto: true, desde: f.desde || hoyEnTepic(), hasta: f.hasta || hoyEnTepic() }));
      return;
    }
    setFechas((f) => ({ ...f, abierto: false }));
    cambiar({ periodo: { clave: clave as ClaveDePeriodo, desde: null, hasta: null } });
  };
  const aplicarFechas = () => {
    if (!fechas.desde || !fechas.hasta) return;
    const [desde, hasta] = fechas.desde <= fechas.hasta ? [fechas.desde, fechas.hasta] : [fechas.hasta, fechas.desde];
    setFechas({ abierto: false, desde, hasta });
    cambiar({ periodo: { clave: "personalizado", desde, hasta } });
  };
  const etiquetaPersonalizada =
    personalizado && opciones.periodo.desde && opciones.periodo.hasta
      ? `${opciones.periodo.desde.split("-").reverse().join("/")} – ${opciones.periodo.hasta.split("-").reverse().join("/")}`
      : null;

  const calificar = (c: CalificacionDeFiltro) => cambiar({ calificacion: opciones.calificacion === c ? null : c });

  return (
    <div id={id} data-activos={activos} className={`${abiertoEnMovil ? "flex" : "hidden"} flex-col gap-2.5 md:flex`}>
      <div className="grid gap-2 md:grid-cols-3">
        <Selector
          etiqueta={T.periodo}
          valor={fechas.abierto ? "personalizado" : opciones.periodo.clave}
          activo={opciones.periodo.clave !== "historico"}
          opciones={PERIODOS_DEL_HISTORIAL.map((p) => ({
            value: p.clave,
            label: p.clave === "personalizado" && etiquetaPersonalizada ? etiquetaPersonalizada : p.etiqueta,
          }))}
          onCambiar={elegirPeriodo}
        />
        <Selector
          etiqueta={T.campana}
          valor={opciones.campana === null ? "" : String(opciones.campana)}
          activo={opciones.campana !== null}
          opciones={[{ value: "", label: T.todasLasCampanas }, ...campanas.map((c) => ({ value: String(c.id), label: c.nombre }))]}
          onCambiar={(v) => cambiar({ campana: v ? Number(v) : null })}
        />
        <Selector
          etiqueta={T.orden}
          valor={opciones.orden}
          activo={opciones.orden !== "recientes"}
          opciones={ORDENES_DE_MOVIMIENTOS.map((o) => ({ value: o.valor, label: o.etiqueta }))}
          onCambiar={(v) => cambiar({ orden: v as OrdenDeMovimientos })}
        />
      </div>

      {fechas.abierto && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-system-200 bg-system-50 p-3">
          <label className="flex flex-col gap-1 text-12 font-semibold text-system-700">
            {T.desde}
            <CampoDeFecha aria-label={T.desde} value={fechas.desde} onChange={(desde) => setFechas((f) => ({ ...f, desde }))} />
          </label>
          <label className="flex flex-col gap-1 text-12 font-semibold text-system-700">
            {T.hasta}
            <CampoDeFecha aria-label={T.hasta} value={fechas.hasta} onChange={(hasta) => setFechas((f) => ({ ...f, hasta }))} />
          </label>
          <button
            type="button"
            onClick={aplicarFechas}
            disabled={!fechas.desde || !fechas.hasta}
            className={`min-h-10 rounded-pill bg-brand-600 px-4 text-13 font-bold text-white hover:bg-brand-700 disabled:opacity-60 ${FOCO}`}
          >
            {T.aplicar}
          </button>
        </div>
      )}

      {opciones.filtro === "aporte" && (
        <div role="group" aria-label={T.soloAportesEtiqueta} className="flex items-center gap-1.5 overflow-x-auto rounded-lg bg-system-50 px-2.5 py-2 md:flex-wrap">
          <span className="mr-1 shrink-0 text-12 font-bold text-system-700">{T.soloAportes}</span>
          <Alternable activo={opciones.calificacion === "altos"} onClick={() => calificar("altos")}>
            {T.altos}
          </Alternable>
          <Alternable activo={opciones.calificacion === "excepcional"} onClick={() => calificar("excepcional")}>
            {T.excepcional}
          </Alternable>
          <Alternable activo={opciones.potenciador} onClick={() => cambiar({ potenciador: !opciones.potenciador })}>
            {T.potenciador}
          </Alternable>
          <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-system-300" />
          <span className="sr-only">{T.tipoDeDatoEtiqueta}</span>
          {TIPOS_DE_DATO.map((t) => (
            <Alternable key={t} activo={opciones.tipoDeDato === t} onClick={() => cambiar({ tipoDeDato: opciones.tipoDeDato === t ? null : t })}>
              {NOMBRE_DE_TIPO[t]}
            </Alternable>
          ))}
        </div>
      )}
    </div>
  );
}
