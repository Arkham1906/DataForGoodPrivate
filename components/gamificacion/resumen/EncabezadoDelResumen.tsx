// Encabezado del Resumen de Mi progreso (2026-11-29; decisiones del 28 nov, lienzo «Resumen con mejoras»): el «uno más».
// 2026-12-15 (pedido del Dr.): ya no es una tarjeta oscura; es blanca, como la franja de Rangos y la de EXP, y sin color:
// ni la llama ni el texto de la racha son naranjas. Los textos y las fichas son los mismos. La campaña sugerida lleva el
// icono de campañas del menú, para que se entienda que el botón es para aportar a esa campaña: va como una ficha más
// («campaña elegida»), con el nombre, cuántos aportaron hoy y el ⓘ de por qué se sugiere.
// Una frase que rota cada día, las fichas (racha, misión lista, el rango solo si un aporte lo completa, y la campaña) y el
// botón Aportar; la campaña sugerida y cuántas personas aportaron hoy van en su propia ficha.
//
// - Racha: sin aporte hoy dice a cuánto llegarías («Hoy llegas a 5 días, antes de medianoche»); con aporte, que hoy ya
//   cuenta. Antes (decisión del 30 nov) cambiaba de color; desde el 2026-12-15 solo cambia el texto.
//   Para no leer dos cifras distintas, la de la sección Racha es la de hoy y esta es a la que llegas.
// - Misión lista: una misión que se completa con un solo aporte (aportesParaCompletarMision), con su recompensa. Sin una
//   así, no sale la ficha.
// - Rango: ya no hay tarjeta de rango en el Resumen. Su ficha sale solo si un aporte basta para completarlo (decisión del
//   28 nov) y ya cumples al menos la mitad de sus requisitos (30 nov); si no, el rango es el enlace de la sección EXP.
// - «N aportaron hoy»: solo con el umbral cumplido (lib/gamificacion/uno-mas.ts) y solo el número, nunca quiénes.
// - 2026-12-03 (revisión): el título es siempre «Un aporte más» con una frase aprobada que rota; «Misión lista» dice lo
//   que el aporte debe tener («con una foto», «en una campaña nueva para ti») y la campaña sugerida es la primera que lo
//   cumple; el ⓘ junto a la campaña dice por qué se sugiere (interés o zona, la misión, aportaron hoy).
// Server Component: todo llega ya calculado de la página.

import Link from "next/link";
import type { ReactNode } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { ResumenDeProgreso } from "@/lib/gamificacion/progreso-tipos";
import type { DatosDeMisiones } from "@/lib/gamificacion/misiones";
import type { CampanaSugerida } from "@/lib/gamificacion/resumen-del-dia";
import {
  APORTES_PARA_FICHA_DE_RANGO,
  FRACCION_MINIMA_PARA_FICHA_DE_RANGO,
  aportesParaCompletarMision,
  aportesParaCompletarRango,
  campanaCumpleRequisito,
  indiceDeFraseDelDia,
  type RequisitoDelAporte,
} from "@/lib/gamificacion/uno-mas";
import VentanaDeAyuda from "@/components/ui/VentanaDeAyuda";
import { IconoCampanas } from "@/components/sistema/icons";
import { TRAZO_DE_LLAMA } from "../ObjetoDeInventario";
import AnilloDeFicha from "./AnilloDeFicha";
import { misionesPorCercania } from "./misionesPorCercania";

const T = TEXTOS.resumen.hero;

function Ficha({ anillo, titulo, texto, extra, className = "" }: { anillo: ReactNode; titulo: string; texto: string; extra?: ReactNode; className?: string }) {
  return (
    <li className={`flex min-w-[92px] flex-col items-center gap-1.5 text-center ${className}`}>
      {anillo}
      <span className="line-clamp-2 break-words text-13 font-extrabold leading-tight text-system-900">{titulo}</span>
      <span className="flex items-center gap-1 text-12 leading-tight text-system-600">
        {texto}
        {extra}
      </span>
    </li>
  );
}

function Llama() {
  return (
    <svg
      viewBox="8.4 7.5 7.2 9.6"
      aria-hidden="true"
      focusable="false"
      className="h-6 w-6 fill-system-700 stroke-system-700"
      strokeWidth="0.6"
      strokeLinejoin="round"
    >
      <path d={TRAZO_DE_LLAMA} />
    </svg>
  );
}

function Palomita() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="h-7 w-7 text-brand-700"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** «5 EXP» → «+5 EXP»; un objeto («1 protector») se queda como está. */
const conMas = (recompensa: string) => (/EXP$/.test(recompensa) ? `+${recompensa}` : recompensa);

/**
 * Lo que va bajo «Misión lista»: la recompensa, lo que el aporte debe tener («con una foto») y, si la misión cuenta al
 * aceptarse el aporte, que no es al enviarlo.
 */
function textoDeLaMision(recompensa: string | null, requisito: RequisitoDelAporte | null, alAceptarse: boolean): string {
  return [
    recompensa ? conMas(recompensa) : "",
    requisito ? T.mision.requisito(requisito.tipos, requisito.novedad) : "",
    alAceptarse ? T.mision.alAceptarse : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function EncabezadoDelResumen({
  progreso,
  misiones,
  campanas,
  hoy,
  expMinimaPorAporte,
}: {
  progreso: ResumenDeProgreso;
  misiones: DatosDeMisiones | null;
  /** Campañas donde puede aportar, en orden de relevancia (lib/gamificacion/resumen-del-dia.ts). */
  campanas: CampanaSugerida[];
  /** «AAAA-MM-DD» en Tepic: decide la frase del día. */
  hoy: string;
  /** Lo menos que da un aporte aceptado, para decir si uno completa el rango; 0 si no se conoce. */
  expMinimaPorAporte: number;
}) {
  const { racha, siguiente } = progreso;

  const primerAporte = progreso.sinAportesAceptados && racha.actual === 0 && racha.maxima === 0;
  const frase = primerAporte
    ? T.primerAporte
    : { titulo: T.titulo, texto: racha.actual === 0 ? T.sinRacha : T.frases[indiceDeFraseDelDia(hoy, T.frases.length)] };

  // Racha: el último de los 7 días es hoy.
  const hoyYaCuenta = racha.dias[racha.dias.length - 1]?.estado === "confirmado";
  const fichaDeRacha = hoyYaCuenta
    ? { titulo: T.racha.mantiene(racha.actual), texto: T.racha.yaCuenta }
    : racha.actual > 0
      ? { titulo: T.racha.alargar(racha.actual + 1), texto: T.racha.antesDeMedianoche }
      : { titulo: T.racha.empezar, texto: T.racha.conUnAporte };

  // Misión lista: la más cercana de las que un solo aporte completa y que alguna campaña sugerida permite cumplir
  // (2026-12-03). Si su requisito (tipo o novedad) no lo cumple ninguna, no se muestra: la ficha prometería EXP que el
  // botón «Aportar» no da. Sin requisito, cualquier aporte sirve.
  const lista = misiones
    ? misionesPorCercania(misiones.diarias, misiones.semanales).find(
        (c) => aportesParaCompletarMision(c.m) === 1 && (!c.m.requisito || campanas.some((campana) => campanaCumpleRequisito(campana, c.m.requisito))),
      )
    : undefined;

  // Rango: solo si un aporte lo completa. `fichas[0]` es el rango actual, con lo que pide completarlo.
  const actual = progreso.fichas[0];
  const requisitos = actual?.estado === "actual" ? actual.requisitos : [];
  const aportesDelRango = siguiente ? aportesParaCompletarRango(requisitos, expMinimaPorAporte) : null;
  const rangoCerca =
    siguiente !== null &&
    aportesDelRango !== null &&
    aportesDelRango <= APORTES_PARA_FICHA_DE_RANGO &&
    siguiente.cumplidos >= siguiente.activos * FRACCION_MINIMA_PARA_FICHA_DE_RANGO;

  // Campaña sugerida: la primera que sirve para la misión lista (siempre hay una si hay misión lista); sin misión, la primera.
  const requisito = lista?.m.requisito ?? null;
  const campana = campanas.find((c) => campanaCumpleRequisito(c, requisito)) ?? campanas[0] ?? null;
  const sirveALaMision = Boolean(lista && requisito && campana && campanaCumpleRequisito(campana, requisito));
  const razones = campana
    ? [
        campana.motivo === "interes" ? T.porQue.interes(campana.tematica) : campana.motivo === "estado" ? T.porQue.zona : null,
        sirveALaMision && lista ? T.porQue.mision(lista.m.nombre) : null,
        campana.aportaronHoy !== null ? T.porQue.hoy(campana.aportaronHoy) : null,
      ].filter((r): r is string => r !== null)
    : [];
  const destino = campana ? `/campanas/${campana.id}/aportar` : "/campanas";

  return (
    <section
      aria-labelledby="resumen-encabezado"
      className="grid gap-6 rounded-lg border border-system-200 bg-white p-5 shadow-sm lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,auto)] lg:items-center lg:gap-8"
    >
      <div className="min-w-0">
        <h2 id="resumen-encabezado" className="text-2xl font-extrabold leading-tight text-system-900">
          {frase.titulo}
        </h2>
        <p className="mt-1 text-14 text-system-600">{frase.texto}</p>
      </div>

      <ul aria-label="Tu avance de hoy" className="flex flex-wrap items-start justify-center gap-x-6 gap-y-4">
        <Ficha
          anillo={
            <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-system-100">
              <Llama />
            </span>
          }
          titulo={fichaDeRacha.titulo}
          texto={fichaDeRacha.texto}
        />
        {lista && (
          <Ficha
            anillo={
              <AnilloDeFicha fraccion={1}>
                <Palomita />
              </AnilloDeFicha>
            }
            titulo={T.mision.lista}
            texto={textoDeLaMision(lista.m.recompensa, lista.m.requisito, lista.m.cuenta === "aceptacion")}
          />
        )}
        {rangoCerca && siguiente && (
          <Ficha
            anillo={
              <AnilloDeFicha fraccion={siguiente.cumplidos / Math.max(1, siguiente.activos)}>
                <span className="text-16 font-extrabold text-system-900">{siguiente.numero}</span>
              </AnilloDeFicha>
            }
            titulo={T.rango.titulo(siguiente.numero)}
            texto={T.rango.yaLlevas(siguiente.cumplidos, siguiente.activos)}
          />
        )}
        <Ficha
          className="max-w-[160px]"
          anillo={
            <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-system-100 text-system-700">
              <IconoCampanas className="size-6" />
            </span>
          }
          titulo={campana ? campana.nombre : T.campana.elegir}
          texto={campana ? (campana.aportaronHoy !== null ? T.campana.aportaronHoy(campana.aportaronHoy) : T.campana.elegida) : T.campana.paraAportar}
          extra={
            campana && razones.length > 0 ? (
              <VentanaDeAyuda titulo={T.porQue.etiqueta} soloIcono>
                <ul className="list-disc space-y-1.5 pl-5">
                  {razones.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </VentanaDeAyuda>
            ) : undefined
          }
        />
      </ul>

      <div className="flex min-w-0 flex-col lg:items-end">
        <Link
          href={destino}
          className="inline-flex items-center justify-center rounded-pill bg-brand-700 px-7 py-3 text-base font-extrabold text-white transition-[background-color,scale] hover:bg-brand-800 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 max-lg:w-full"
        >
          {T.aportar}
        </Link>
      </div>
    </section>
  );
}
