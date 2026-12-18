// Ventana ⓘ del reto semanal (2026-12-15): cuándo cambian las misiones y qué da completarlas, con el dragón de ejemplo.
// Sin estado: sirve en servidor y cliente.

import VentanaDeAyuda from "@/components/ui/VentanaDeAyuda";
import { BASE_PATH } from "@/lib/base-path";
import { EjemploDeAyuda, SeccionDeAyuda } from "@/components/ui/partes-de-ayuda";
import { TEXTOS } from "@/lib/gamificacion/textos";

const T = TEXTOS.misiones.ayudaDelRetoSemanal;

export default function AyudaDelRetoSemanal() {
  return (
    <VentanaDeAyuda titulo={T.titulo} soloIcono>
      <div className="flex flex-col gap-5">
        <p>{T.cuando}</p>
        <SeccionDeAyuda titulo={T.premioTitulo}>
          <p>{T.premio}</p>
        </SeccionDeAyuda>
        <EjemploDeAyuda etiqueta={T.ejemplo} pie={T.pie}>
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- imagen fija y pequeña, como las de misiones y medallas */}
            <img src={`${BASE_PATH}/api/avatar/iconos/dragon`} alt={T.alt} width={144} height={144} className="h-36 w-36" draggable={false} />
          </div>
        </EjemploDeAyuda>
        <p>{T.exp}</p>
      </div>
    </VentanaDeAyuda>
  );
}
