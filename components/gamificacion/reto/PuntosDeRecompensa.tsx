// Los 3 puntos hacia la recompensa del Reto del día v2 (2026-12-06; lienzo «14»): «1 2 3 · Recompensa a las 3».
import { TEXTOS } from "@/lib/gamificacion/textos";
import { MISIONES_PARA_RECOMPENSA } from "@/lib/gamificacion/reto-tipos";

const T = TEXTOS.reto;

export default function PuntosDeRecompensa({ cumplidos }: { cumplidos: number }) {
  const lista = cumplidos >= MISIONES_PARA_RECOMPENSA;
  return (
    <div className="flex items-center gap-2 text-[12.5px] text-system-700">
      {Array.from({ length: MISIONES_PARA_RECOMPENSA }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`grid h-[22px] w-[22px] place-items-center rounded-full text-[11px] font-extrabold ${i < cumplidos ? "bg-success-700 text-white" : "bg-system-200 text-system-600"}`}
        >
          {i + 1}
        </span>
      ))}
      <span>{lista ? T.recompensaLista : T.recompensaA(MISIONES_PARA_RECOMPENSA)}</span>
    </div>
  );
}
