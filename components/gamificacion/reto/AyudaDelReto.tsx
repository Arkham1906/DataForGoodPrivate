// Ayuda del Reto del día en ventana (2026-12-09): cómo funciona, qué da cada misión y un ejemplo con las mismas piezas
// de la tarjeta. Los números salen de la configuración del reto.

import VentanaDeAyuda from "@/components/ui/VentanaDeAyuda";
import { EjemploDeAyuda, SeccionDeAyuda } from "@/components/ui/partes-de-ayuda";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { HORAS_DEL_RETO, HORA_DE_CIERRE, MISIONES_DE_RANGO, MISIONES_PARA_RECOMPENSA } from "@/lib/gamificacion/reto-tipos";
import BarraDeAvance from "../BarraDeAvance";
import ChipDeMision from "./ChipDeMision";
import PuntosDeRecompensa from "./PuntosDeRecompensa";

const T = TEXTOS.reto.comoFunciona;

export default function AyudaDelReto() {
  return (
    <VentanaDeAyuda texto={T.boton} titulo={T.titulo} soloIconoEnMovil>
      <div className="flex flex-col gap-5">
        <p>{T.intro(HORAS_DEL_RETO)}</p>

        <SeccionDeAyuda titulo={T.pasosTitulo}>
          <ol className="list-decimal space-y-1.5 pl-5">
            {T.pasos.map((paso) => (
              <li key={paso}>{paso}</li>
            ))}
          </ol>
        </SeccionDeAyuda>

        <EjemploDeAyuda etiqueta={T.ejemplo} pie={T.ejemploPie}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-bold">{T.ejemploMision}</p>
            <ChipDeMision deRango exp={5} />
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <BarraDeAvance progreso={1} objetivo={3} completada={false} />
            <span className="font-mono text-[12.5px] font-extrabold text-system-700">1/3</span>
          </div>
        </EjemploDeAyuda>

        <SeccionDeAyuda titulo={T.daTitulo}>
          <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-start gap-x-3 gap-y-2.5">
            <dt>
              <ChipDeMision deRango exp={5} />
            </dt>
            <dd>{T.daExp(MISIONES_DE_RANGO)}</dd>
            <dt>
              <ChipDeMision deRango={false} exp={0} />
            </dt>
            <dd>{T.daPodio(HORA_DE_CIERRE)}</dd>
          </dl>
        </SeccionDeAyuda>

        <SeccionDeAyuda titulo={T.recompensaTitulo}>
          <PuntosDeRecompensa cumplidos={0} />
          <p className="mt-1.5">{T.recompensa(MISIONES_PARA_RECOMPENSA)}</p>
        </SeccionDeAyuda>

        <p className="text-[13px]">{TEXTOS.reto.campanasSegunTusTematicas}</p>
      </div>
    </VentanaDeAyuda>
  );
}
