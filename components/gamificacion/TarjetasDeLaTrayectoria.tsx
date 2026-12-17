// Piezas de la Trayectoria. Desde el 2026-11-22 (presentación «completar tu rango», a pedido del Dr.) lo principal es
// lo que pide completar TU rango. Desde el 2026-12-17 va dentro del sendero (RequisitosDeTuRango), no en una tarjeta.

import Ayuda from "./Ayuda";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { buttonClasses } from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import ProgressBar from "@/components/ui/ProgressBar";
import { fondoDeAvance } from "@/lib/gamificacion/color-de-avance";
import Tag from "@/components/ui/Tag";
import { rutaDePantalla } from "@/lib/gamificacion/pantallas-de-progreso";
import {
  type FichaDeRangoActual,
  type FichaDeRangoSiguiente,
} from "@/lib/gamificacion/rangos";

const TARJETA = "rounded-lg border border-system-200 bg-white shadow-sm";

/**
 * Lo que pide completar tu rango, dentro del sendero junto a tu avatar (2026-12-17, pedido del Dr.: sin la tarjeta
 * «Tu rango» a un lado y con el sendero más grande). Mide tu rango actual, no el siguiente, así que no lleva el
 * «Tu siguiente parada» ni el conteo «Cumples N de M».
 */
export function RequisitosDeTuRango({
  ficha,
  siguiente,
  onAbrir,
}: {
  ficha: FichaDeRangoActual;
  siguiente: FichaDeRangoSiguiente;
  onAbrir: (numero: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-brand-200 bg-brand-50/60 p-4 max-sm:p-3.5">
      <div>
        <p className="text-16 font-extrabold text-system-900 max-sm:text-14">{ficha.textoQueFalta}</p>
        <p className="mt-0.5 text-13 text-system-700">{TEXTOS.camino.completasTuRango}</p>
      </div>

      <ul aria-label={`Lo que pide completar el rango ${ficha.numero}`} className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2.5">
        {ficha.requisitos.map((r) => (
          <li key={r.clave} className="rounded-lg border border-system-200 bg-white px-3 py-2.5">
            <span className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1 text-13 font-semibold text-system-800">
                {r.etiqueta}
                {r.clave === "racha" && <Ayuda concepto="rachaMaxima" />}
                {r.clave === "excelentes" && <Ayuda concepto="sobresalientes" />}
              </span>
              <span className={`shrink-0 font-mono text-13 font-bold ${r.cumplido ? "text-success-800" : "text-system-900"}`}>{r.textoAvance}</span>
            </span>
            <span className="mt-2 block">
              <ProgressBar pct={r.porcentaje} color={fondoDeAvance(r.cumplido ? 1 : r.porcentaje / 100)} />
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2.5 max-sm:flex-col">
        <ButtonLink href="/campanas" variant="primary">
          Aportar a una campaña
        </ButtonLink>
        <button type="button" onClick={() => onAbrir(siguiente.numero)} aria-haspopup="dialog" className={buttonClasses("secondary")}>
          {TEXTOS.camino.verLoQueRecibes(siguiente.numero)}
        </button>
      </div>
    </div>
  );
}

export function TrayectoriaCompleta({ total, className = "" }: { total: number; className?: string }) {
  const medallas = rutaDePantalla("medallas");
  return (
    <section aria-labelledby="completa-titulo" className={`flex min-w-0 flex-[2_1_520px] flex-col gap-3 p-7 max-md:p-4 ${TARJETA} ${className}`}>
      <Tag tone="ok" className="self-start">
        {TEXTOS.camino.completoEtiqueta}
      </Tag>
      <h2 id="completa-titulo" className="text-24 font-extrabold leading-tight max-md:text-xl">
        {TEXTOS.camino.completoTitulo}
      </h2>
      <p className="max-w-xl text-14 text-system-700 max-md:text-sm">
        {TEXTOS.camino.completoTexto(total)}
      </p>
      <div className="mt-2 flex flex-wrap gap-2.5">
        {/* Medallas aún no existe: el botón sale solo cuando tenga ruta (pantallas-de-progreso.ts). */}
        {medallas && (
          <ButtonLink href={medallas} variant="primary">
            {TEXTOS.camino.verLogros}
          </ButtonLink>
        )}
        <ButtonLink href="/campanas" variant={medallas ? "secondary" : "primary"}>
          Aportar a una campaña
        </ButtonLink>
      </div>
    </section>
  );
}
