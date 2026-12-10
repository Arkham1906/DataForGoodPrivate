// Ventana de la racha (2026-12-10, pedido del responsable): racha, racha máxima y protector en un solo lugar, con el
// ejemplo de la llama apagada que se enciende. Sin estado: sirve en servidor y cliente.

import VentanaDeAyuda from "@/components/ui/VentanaDeAyuda";
import { EjemploDeAyuda, SeccionDeAyuda } from "@/components/ui/partes-de-ayuda";
import { MAXIMO_DE_PROTECTORES, PROTECTORES_ACTIVOS } from "@/lib/gamificacion/progreso-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { ImagenDeObjeto, TRAZO_DE_LLAMA } from "./ObjetoDeInventario";

const T = TEXTOS.ayudaDeRacha;
const R = TEXTOS.inicio.tarjeta.racha;

function Estado({ encendida, titulo, texto }: { encendida: boolean; titulo: string; texto: string }) {
  return (
    <div
      className={`flex flex-1 flex-col items-center gap-1 rounded-lg border-[1.5px] px-2 py-3 text-center ${
        encendida ? "border-fuego-300 bg-fuego-50 text-fuego-800" : "border-system-200 bg-system-50 text-system-600"
      }`}
    >
      <svg
        viewBox="8.4 7.5 7.2 9.6"
        aria-hidden="true"
        focusable="false"
        className={`h-10 w-10 ${encendida ? "fill-fuego-400 stroke-fuego-400" : "fill-system-300 stroke-system-300"}`}
        strokeWidth="0.6"
        strokeLinejoin="round"
      >
        <path d={TRAZO_DE_LLAMA} />
      </svg>
      <span className="text-sm font-extrabold">{titulo}</span>
      <span className="text-[12px] font-semibold leading-snug">{texto}</span>
    </div>
  );
}

export default function AyudaDeRacha({ tono }: { tono?: "normal" | "claro" }) {
  return (
    <VentanaDeAyuda titulo={T.titulo} tono={tono} soloIcono>
      <div className="flex flex-col gap-5">
        <p>{TEXTOS.ayudas.racha.texto}</p>

        <EjemploDeAyuda etiqueta={T.ejemplo} pie={T.pie}>
          <div className="flex items-stretch gap-2 max-sm:flex-col">
            <Estado encendida={false} titulo={R.sinRacha} texto={R.unAporte} />
            <div className="flex w-16 shrink-0 flex-col items-center justify-center gap-1 max-sm:w-auto max-sm:flex-row max-sm:gap-2 text-center text-[12px] font-bold leading-tight text-system-700">
              <span>{T.envias}</span>
              <span aria-hidden="true" className="text-lg leading-none max-sm:rotate-90">
                →
              </span>
            </div>
            <Estado encendida titulo={R.dias(1)} texto={R.yaAportaste} />
          </div>
        </EjemploDeAyuda>

        <SeccionDeAyuda titulo={T.maxima}>
          <p>{TEXTOS.ayudas.rachaMaxima.texto}</p>
        </SeccionDeAyuda>

        {PROTECTORES_ACTIVOS && (
          <SeccionDeAyuda titulo={T.protector}>
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="flex shrink-0 gap-1">
                {Array.from({ length: MAXIMO_DE_PROTECTORES }, (_, i) => (
                  <ImagenDeObjeto key={i} objeto="protector" tamano={26} lado={96} className="h-[26px] w-[26px]" />
                ))}
              </span>
              <p>{TEXTOS.ayudas.protector.texto}</p>
            </div>
          </SeccionDeAyuda>
        )}
      </div>
    </VentanaDeAyuda>
  );
}
