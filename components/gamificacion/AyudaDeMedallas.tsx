// Contenido de la ventana de la pestaña Medallas (2026-12-10): cómo funcionan y un ejemplo de cómo sube una de nivel,
// con las ilustraciones y las metas vigentes de las medallas de la persona (no se escriben aquí, RNF-GAM-05).

import { EjemploDeAyuda } from "@/components/ui/partes-de-ayuda";
import type { MedallaEnPantalla } from "@/lib/gamificacion/medallas";
import { imagenDeListon, imagenDeMedalla } from "@/lib/gamificacion/recursos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import MedallaConListon from "./MedallaConListon";

const T = TEXTOS.ayudaDeMedallas;

export default function AyudaDeMedallas({ medallas }: { medallas: MedallaEnPantalla[] }) {
  const medalla = medallas.find((m) => m.clave === "bosque_de_datos") ?? medallas[0];
  const [primero, segundo] = medalla?.niveles ?? [];
  const pasos =
    primero && segundo
      ? [
          { nivel: primero, gris: true, titulo: T.sinNivel, meta: null },
          { nivel: primero, gris: false, titulo: T.nivel(primero.nivel, primero.nombre), meta: primero.umbral },
          { nivel: segundo, gris: false, titulo: T.nivel(segundo.nivel, segundo.nombre), meta: segundo.umbral },
        ]
      : [];
  return (
    <div className="flex flex-col gap-5">
      <p>{TEXTOS.ayudas.medallas.texto}</p>
      {pasos.length > 0 && (
        <EjemploDeAyuda etiqueta={T.ejemplo(medalla.nombre)} pie={T.pie}>
          <ol className="grid grid-cols-3 gap-2">
            {pasos.map((p) => (
              <li key={p.titulo} className="flex flex-col items-center gap-1.5 text-center">
                <MedallaConListon liston={imagenDeListon(p.nivel.marco ?? "bronce", 256)} gris={p.gris} className="w-full max-w-24">
                  {/* eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado en public/ */}
                  <img
                    src={imagenDeMedalla(medalla.clave, p.nivel.nivel, p.nivel.nombre, 256, p.nivel.ilustracion)}
                    alt=""
                    className={`h-full w-full ${p.gris ? "opacity-45 grayscale" : ""}`}
                  />
                </MedallaConListon>
                <span className="text-[13px] font-extrabold leading-tight">{p.titulo}</span>
                {p.meta !== null && <span className="text-[12px] leading-tight text-system-600">{TEXTOS.medallas.umbral(p.meta, TEXTOS.medallas.unidad(medalla.mide, p.meta))}</span>}
              </li>
            ))}
          </ol>
        </EjemploDeAyuda>
      )}
    </div>
  );
}
