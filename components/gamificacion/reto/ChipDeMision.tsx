// Lo que da una misión del reto: «+5 EXP» (cuenta para el rango) o «Podio». Lo usan las misiones y su ayuda.

import { TEXTOS } from "@/lib/gamificacion/textos";

const T = TEXTOS.reto;

export default function ChipDeMision({ deRango, exp }: { deRango: boolean; exp: number }) {
  const cuenta = deRango ? T.cuentaParaElRango(exp) : T.soloPodio;
  return (
    <span
      title={cuenta}
      className={`shrink-0 whitespace-nowrap rounded-pill border px-2.5 py-0.5 text-[12px] font-bold ${deRango ? "border-brand-200 bg-brand-50 text-brand-800" : "border-system-200 bg-white text-system-600"}`}
    >
      <span aria-hidden="true">{deRango ? T.chipExp(exp) : T.chipPodio}</span>
      <span className="sr-only">{cuenta}</span>
    </span>
  );
}
