// «Tu primera semana» en la pestaña Misiones como guía de 5 pasos (2026-12-05; lienzo «9. Semana de bienvenida»,
// tableros D y E). Sustituye a la lista de las misiones de inicio. Solo el paso actual (el primero sin completar) se abre
// con por qué importa, su EXP y su acción; los demás quedan compactos. Las misiones cuentan en cualquier orden.
// Escritorio: camino horizontal y el paso actual debajo. Teléfono: camino vertical con el paso actual desplegado.
// Con los 5 completados, la sección se resume en una franja con la medalla Primeros Pasos si ya se ganó.
// Server Component; sin animación propia (la línea y los círculos no se mueven).

import Link from "next/link";
import type { GuiaDePrimeraSemana as Guia, PasoDeLaGuia } from "@/lib/gamificacion/guia-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { Brote, DiasDeLaSemana } from "./piezas";

const T = TEXTOS.guia;
const B = TEXTOS.bienvenida;

const TRAZOS: Record<string, string> = {
  i_guarda_campana: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  i_inscripcion: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M19 8v6 M22 11h-6",
  i_primer_aporte: "M22 2 11 13 M22 2 15 22l-4-9-9-4z",
  i_primer_aceptado: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M8 12l3 3 5-6",
  i_dos_dias: "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M16 2v4 M8 2v4 M3 10h18",
};
const CHECK = "M20 6 9 17l-5-5";

function Trazo({ d, className }: { d: string; className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function Circulo({ paso, actual, chico = false }: { paso: PasoDeLaGuia; actual: boolean; chico?: boolean }) {
  const lado = chico ? "h-10 w-10" : "h-[52px] w-[52px]";
  const icono = chico ? "h-[18px] w-[18px]" : "h-[22px] w-[22px]";
  if (paso.completada)
    return (
      <span className={`grid ${lado} shrink-0 place-items-center rounded-full bg-success-700 text-white`}>
        <Trazo d={CHECK} className={icono} />
      </span>
    );
  if (actual)
    return (
      <span className={`grid ${lado} shrink-0 place-items-center rounded-full bg-brand-600 text-white ring-[6px] ring-brand-100`}>
        <Trazo d={TRAZOS[paso.clave] ?? CHECK} className={icono} />
      </span>
    );
  return (
    <span className={`grid ${lado} shrink-0 place-items-center rounded-full border-2 border-system-300 bg-white text-system-500`}>
      <Trazo d={TRAZOS[paso.clave] ?? CHECK} className={icono} />
    </span>
  );
}

function Accion({ paso, corta = false }: { paso: PasoDeLaGuia; corta?: boolean }) {
  return (
    <Link
      href={paso.accion.href}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-pill bg-success-700 px-4 py-2 text-[13.5px] font-bold text-white hover:bg-success-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      {corta && paso.clave === "i_primer_aporte" && paso.accion.href.endsWith("/aportar") ? T.aportar : paso.accion.texto}
      <Trazo d="M5 12h14M13 6l6 6-6 6" className="h-[15px] w-[15px]" />
    </Link>
  );
}

function Detalle({ paso, numero, total }: { paso: PasoDeLaGuia; numero: number; total: number }) {
  const avance = paso.objetivo > 1 || paso.progreso > 0 ? ` · ${T.avance(paso.progreso, paso.objetivo)}` : "";
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3.5">
      <Circulo paso={paso} actual chico />
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-extrabold text-brand-800">
          {T.paso(numero, total)}
          {avance}
        </p>
        <p className="text-base font-extrabold text-system-900">{paso.nombre}</p>
        {paso.porQue && <p className="mt-0.5 text-[13px] text-system-700">{paso.porQue}</p>}
      </div>
      {paso.exp > 0 && <span className="shrink-0 font-mono text-[13px] font-extrabold text-success-700">+{paso.exp} EXP</span>}
      <Accion paso={paso} />
    </div>
  );
}

function Cabecera({ guia }: { guia: Guia }) {
  const completadas = guia.pasos.filter((p) => p.completada).length;
  return (
    <div className="flex items-center justify-between gap-3 max-md:flex-col max-md:items-start">
      <div>
        <h2 id="misiones-inicio-titulo" className="text-[22px] font-extrabold text-system-900 max-md:text-xl">
          {TEXTOS.misionesDeInicio.titulo}
        </h2>
        <p className="mt-0.5 text-[13px] text-system-600">{T.resumen(completadas, guia.pasos.length, guia.expRecibida, guia.expTotal)}</p>
      </div>
      {guia.semana && (
        <div className="flex flex-col items-end gap-2 max-md:items-start">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-warning-100 px-2.5 py-1 text-[12.5px] font-extrabold text-warning-800">
            <Brote className="h-[15px] w-[15px]" />
            {B.suma(guia.semana.bonificacion)}
          </span>
          <DiasDeLaSemana dia={guia.semana.dia} dias={guia.semana.dias} etiqueta={B.diasAria(guia.semana.dia, guia.semana.dias)} />
        </div>
      )}
    </div>
  );
}

function Completa({ guia }: { guia: Guia }) {
  return (
    <section id="misiones-inicio" aria-labelledby="misiones-inicio-titulo" className="flex items-center gap-4 rounded-lg border border-warning-200 bg-warning-50 px-5 py-4 max-md:flex-wrap">
      {guia.medalla && (
        <span className="relative block w-14 shrink-0 aspect-[640/780]">
          {/* eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado en public/ */}
          <img src={guia.medalla.liston} alt="" className="absolute inset-x-0 top-0 w-full" />
          {/* eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado en public/ */}
          <img src={guia.medalla.imagen} alt={T.medallaAlt} width={56} height={56} className="relative block aspect-square w-full" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h2 id="misiones-inicio-titulo" className="text-base font-extrabold text-system-900">
          {T.completaTitulo}
        </h2>
        <p className="text-[13px] text-system-700">
          {T.completaDetalle(guia.pasos.length, guia.expTotal)}
          {guia.semana && ` · ${T.completaBono(guia.semana.bonificacion, B.fin(guia.semana.finEn))}`}
        </p>
      </div>
      {guia.semana && <DiasDeLaSemana dia={guia.semana.dia} dias={guia.semana.dias} etiqueta={B.diasAria(guia.semana.dia, guia.semana.dias)} />}
    </section>
  );
}

export default function GuiaDePrimeraSemana({ guia }: { guia: Guia }) {
  if (guia.actual === null) return <Completa guia={guia} />;
  const total = guia.pasos.length;
  const actual = guia.pasos[guia.actual];
  return (
    <section
      id="misiones-inicio"
      aria-labelledby="misiones-inicio-titulo"
      className="rounded-lg border border-warning-200 bg-gradient-to-b from-warning-50 to-white to-40% px-6 py-5 max-md:px-4"
    >
      <Cabecera guia={guia} />

      {/* Escritorio: camino horizontal */}
      <div className="relative mt-6 max-md:hidden">
        {/* Un tramo entre cada par de pasos: verde si los dos están completados (cuentan en cualquier orden). */}
        <div aria-hidden="true" className="absolute left-[10%] right-[10%] top-[26px] flex h-1">
          {guia.pasos.slice(1).map((p, i) => (
            <span key={p.id} className={`h-1 flex-1 ${p.completada && guia.pasos[i].completada ? "bg-success-700" : "bg-system-200"}`} />
          ))}
        </div>
        <ol className="relative flex gap-2">
          {guia.pasos.map((p, i) => (
            <li key={p.id} className="flex flex-1 flex-col items-center gap-2 text-center" aria-current={i === guia.actual ? "step" : undefined}>
              <Circulo paso={p} actual={i === guia.actual} />
              <span className={`max-w-[150px] text-[13px] leading-snug ${i === guia.actual ? "font-extrabold text-system-900" : "font-semibold text-system-600"}`}>{p.nombre}</span>
              <span className={`text-[12px] font-bold ${p.completada ? "text-success-700" : "text-system-500"}`}>{p.completada ? T.completada : T.pasoCorto(i + 1)}</span>
            </li>
          ))}
        </ol>
        <div className="mt-5">
          <Detalle paso={actual} numero={guia.actual + 1} total={total} />
        </div>
      </div>

      {/* Teléfono: camino vertical */}
      <ol className="mt-4 md:hidden">
        {guia.pasos.map((p, i) => {
          const esActual = i === guia.actual;
          return (
            <li key={p.id} className="relative flex gap-3 pb-3" aria-current={esActual ? "step" : undefined}>
              {i < total - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-[19px] top-11 w-[3px] rounded-pill ${p.completada && guia.pasos[i + 1].completada ? "bg-success-700" : "bg-system-200"}`}
                />
              )}
              <Circulo paso={p} actual={esActual} chico />
              {esActual ? (
                <div className="min-w-0 flex-1 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2.5">
                  <p className="text-[11.5px] font-extrabold text-brand-800">{T.paso(i + 1, total)}</p>
                  <p className="text-[14.5px] font-extrabold text-system-900">{p.nombre}</p>
                  {p.porQue && <p className="mb-2 mt-0.5 text-[12.5px] text-system-700">{p.porQue}</p>}
                  <div className="flex items-center justify-between gap-2">
                    <Accion paso={p} corta />
                    {p.exp > 0 && <span className="font-mono text-[12.5px] font-extrabold text-success-700">+{p.exp} EXP</span>}
                  </div>
                </div>
              ) : (
                <div className="min-w-0 flex-1 pt-2">
                  <p className={`text-[13.5px] font-semibold ${p.completada ? "text-system-600" : "text-system-800"}`}>{p.nombre}</p>
                  <p className={`text-[12px] font-semibold ${p.completada ? "text-success-700" : "text-system-500"}`}>{p.completada ? T.completada : T.pasoCorto(i + 1)}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
