// Tarjeta de racha de «Para hoy» en Inicio (2026-12-16, pedido del Dr.: racha y retos diarios como llamadas a la
// acción; lienzo «Inicio: rango y Para hoy», opción B). Días de racha, los últimos 7 días (en azul en Inicio, decisión
// de Andrey del 2026-12-16; en el Resumen siguen grises), cuándo se apaga y una sola acción: «Aportar hoy» si hoy aún no
// cuenta, «Ver tu racha» si ya. Server Component: la hora de Tepic para «se apaga en N h».

import Link from "next/link";
import ButtonLink from "@/components/ui/ButtonLink";
import { ahoraEnZona } from "@/lib/fecha-de-tepic";
import type { ResumenDeRacha } from "@/lib/gamificacion/progreso-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { EstadoDeDiaDeRacha } from "@/lib/gamificacion/progreso-tipos";
import { TEXTO_DEL_DIA } from "../resumen/SeccionDeRacha";

const TR = TEXTOS.inicio.tarjeta.racha;
const T = TEXTOS.inicio.paraHoy;

/** Cada día se distingue también por su forma (lleno, con borde, punteado), no solo por el color. */
function claseDelDia(estado: EstadoDeDiaDeRacha): string {
  switch (estado) {
    case "confirmado":
      return "bg-brand-600";
    case "protegido":
      return "border border-brand-300 bg-brand-100";
    case "sin_actividad":
      return "border border-dashed border-system-300 bg-white";
    default:
      return "bg-system-300";
  }
}

function horasParaMedianoche(): number {
  const { hour, minute } = ahoraEnZona();
  return Math.max(1, Math.ceil((24 * 60 - (hour * 60 + minute)) / 60));
}

export default function TarjetaDeRacha({
  racha,
  primerAporte,
  hrefDeLaRacha,
}: {
  racha: ResumenDeRacha;
  /** Cuenta sin aportes aceptados ni racha: «Tu primer aporte la enciende». */
  primerAporte: boolean;
  hrefDeLaRacha: string;
}) {
  const hoy = racha.dias[racha.dias.length - 1]?.estado;
  const yaCuenta = hoy === "confirmado" || hoy === "suspendido";
  const valor = racha.actual === 0 ? TR.sinRacha : TEXTOS.racha.dias(racha.actual);
  const texto =
    hoy === "confirmado"
      ? TR.yaAportaste
      : hoy === "suspendido"
        ? TR.enPausa
        : racha.actual === 0
          ? primerAporte
            ? TR.primerAporte
            : TR.unAporte
          : racha.protectores > 0
            ? TR.conProtector(horasParaMedianoche())
            : T.seApaga(horasParaMedianoche());

  return (
    <article aria-labelledby="para-hoy-racha" className="flex min-w-0 flex-col rounded-lg border border-system-200 bg-white p-4">
      <h3 id="para-hoy-racha" className="text-12 font-normal text-system-600">
        {T.racha}
      </h3>
      <p className="mt-1 text-2xl font-extrabold text-system-900">{valor}</p>
      <ol aria-label="Últimos 7 días" className="mt-2.5 grid grid-cols-7 gap-1">
        {racha.dias.map((d) => (
          <li key={d.dia} className="flex flex-col items-center gap-0.5">
            <span aria-hidden="true" className={`h-[18px] w-full rounded ${claseDelDia(d.estado)}`} />
            <span className="sr-only">
              {d.nombre}: {TEXTO_DEL_DIA[d.estado]}
            </span>
            <span aria-hidden="true" className={`text-11 ${d.hoy ? "font-extrabold text-system-900" : "text-system-600"}`}>
              {d.letra}
            </span>
          </li>
        ))}
      </ol>
      <p className={`mt-2 text-12 leading-4 ${yaCuenta ? "text-system-600" : "font-bold text-system-800"}`}>{texto}</p>
      <div aria-hidden="true" className="min-h-3 flex-1" />
      {yaCuenta ? (
        <Link
          href={hrefDeLaRacha}
          className="self-start rounded text-12 font-semibold text-brand-600 hover:text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          {T.verRacha} <span aria-hidden="true">›</span>
        </Link>
      ) : (
        <ButtonLink href="/campanas" variant="primary" size="sm" className="w-full">
          {T.aportarHoy}
        </ButtonLink>
      )}
    </article>
  );
}
