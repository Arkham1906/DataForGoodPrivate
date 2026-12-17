"use client";

// Pestaña Medallas (2026-11-15; lienzo aprobado el mismo día; RF-GAM-46 a 49), en /progreso/medallas: encabezado con
// el resumen y «Más cerca de subir», y las medallas por grupo del catálogo, en el orden del catálogo (decisión del
// 2026-11-15). Cada tarjeta y cada medalla de «Más cerca de subir» abren FichaDeMedalla.
// 2026-12-17 (pedido del Dr.; lienzo «Medallas: tablero por categoría», opción A, elegida por Andrey): debajo de la franja,
// un tablero con una tarjeta por categoría: cuántas medallas tiene conseguidas, una barra y sus ilustraciones (a color
// las conseguidas, en gris las que faltan). «Ver» baja a la sección de esa categoría. Solo cuenta medallas (no niveles)
// y deja fuera «Tu papel en la comunidad» (rol), que sigue apareciendo abajo como hasta ahora.
// Tarjeta: ilustración del nivel visible con su listón detrás (2026-12-05; sin nivel, la del nivel 1 en gris), estado,
// una marca por nivel, qué mide y
// el avance hacia el siguiente nivel. Movimiento: la tarjeta sube 2 px al pasar el puntero (solo con puntero fino) y se
// encoge un poco al pulsarla; con movimiento reducido, nada se mueve.

import FranjaDeLaPestana from "./FranjaDeLaPestana";
import { useState } from "react";
import ProgressBar from "@/components/ui/ProgressBar";
import { fondoDeAvance } from "@/lib/gamificacion/color-de-avance";
import { GRUPOS_DE_MEDALLA, type MedallaCercaDeSubir, type MedallaEnPantalla } from "@/lib/gamificacion/medallas";
import { TEXTOS } from "@/lib/gamificacion/textos";
import FichaDeMedalla, { TONO_DE_ESTADO, estadoDeMedalla, imagenVisible, listonVisible } from "./FichaDeMedalla";
import MedallaConListon from "./MedallaConListon";
import AyudaDeMedallas from "./AyudaDeMedallas";

const T = TEXTOS.medallas;

function Tarjeta({ m, abrir }: { m: MedallaEnPantalla; abrir: () => void }) {
  const estado = estadoDeMedalla(m);
  const proximo = m.niveles[m.nivel] ?? null;
  const pct = proximo ? Math.round((m.valor / proximo.umbral) * 100) : 100;
  const siguiente = proximo ? T.paraConAnimo(proximo.nombre, proximo.umbral - m.valor, pct) : T.completa;
  const avance = proximo ? T.avance(m.valor, proximo.umbral) : m.valor.toLocaleString("es-MX");
  // Lo que pide el siguiente nivel, como una acción; con todo conseguido, la línea de abajo ya dice T.completa,
  // así que aquí no hay nada más que pedir (evitamos repetir qué mide, que ahora va en la etiqueta de estado).
  const meta = proximo ? T.meta(m.mide, proximo.umbral, T.unidad(m.mide, proximo.umbral)) : null;
  return (
    <button
      type="button"
      onClick={abrir}
      aria-haspopup="dialog"
      aria-label={T.tarjetaAria(m.nombre, estado.texto, siguiente, avance)}
      className="relative flex h-full w-full flex-col items-center gap-2.5 rounded-lg border border-system-200 bg-white px-[18px] pt-5 pb-[18px] text-center transition-[transform,border-color,box-shadow] duration-150 ease-salida hover:border-brand-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 pointer-fine:hover:-translate-y-0.5 motion-reduce:pointer-fine:hover:translate-y-0 max-md:grid max-md:grid-cols-[72px_minmax(0,1fr)] max-md:items-center max-md:gap-x-3 max-md:gap-y-1 max-md:px-3 max-md:py-2.5 max-md:text-left"
    >
      <span aria-hidden="true" className="absolute left-3 top-3 rounded-pill bg-system-100 px-2 py-0.5 font-mono text-11 font-bold text-system-700 max-md:left-2.5 max-md:top-2.5">
        {T.nivelCorto(m.nivel)}
      </span>
      {m.secreta && (
        <span className="absolute right-3 top-3 rounded-pill bg-warning-100 px-2 py-0.5 text-11 font-bold text-warning-800 max-md:right-2.5 max-md:top-2.5">
          {T.secreta}
        </span>
      )}
      <MedallaConListon liston={listonVisible(m)} gris={m.nivel === 0} className="w-28 max-md:row-span-4 max-md:w-[72px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado en public/ */}
        <img src={imagenVisible(m)} alt="" width={112} height={112} className={`h-full w-full ${m.nivel === 0 ? "opacity-45 grayscale" : ""}`} />
      </MedallaConListon>
      <span className="flex flex-col items-center gap-1.5 max-md:items-start max-md:gap-1">
        <strong className="text-16 font-extrabold text-system-900 max-md:text-14">{m.nombre}</strong>
        <span className={`flex flex-col items-center gap-0.5 rounded-[8px] px-2.5 py-1 text-center max-md:items-start max-md:px-2 max-md:text-left ${TONO_DE_ESTADO[estado.tono]}`}>
          <span className="text-12 font-bold max-md:text-xs">{estado.texto}</span>
          {/* Qué evalúa la medalla por completo (no solo lo que falta para el siguiente nivel). */}
          {m.queMide && <span className="text-11 font-medium leading-snug opacity-80 max-md:text-[10.5px]">{m.queMide}</span>}
        </span>
      </span>
      <span aria-hidden="true" className="flex gap-1 max-md:hidden">
        {m.niveles.map((n) => (
          <span
            key={n.nivel}
            className={`h-[5px] w-[18px] rounded-pill ${n.nivel <= m.nivel ? "bg-success-700" : n.nivel === m.nivel + 1 ? "bg-brand-200" : "bg-system-200"}`}
          />
        ))}
      </span>
      {meta && <span className="text-13 font-semibold leading-snug text-system-800 max-md:text-xs max-md:font-medium max-md:text-system-700">{meta}</span>}
      <span className="mt-auto flex w-full flex-col gap-1.5 max-md:mt-0">
        <span className="flex justify-between gap-2 text-12 max-md:text-xs">
          <span className="text-system-700">{siguiente}</span>
          <span className="font-mono font-bold text-system-900">{avance}</span>
        </span>
        <ProgressBar pct={pct} color={fondoDeAvance(pct / 100)} />
      </span>
    </button>
  );
}

export default function MedallasDeUsuario({ medallas, cerca }: { medallas: MedallaEnPantalla[]; cerca: MedallaCercaDeSubir[] }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const grupos = GRUPOS_DE_MEDALLA.map((g) => ({ clave: g, medallas: medallas.filter((m) => m.grupo === g) })).filter((g) => g.medallas.length > 0);
  const cercaDeSubir = cerca.flatMap((k) => {
    const m = medallas.find((x) => x.clave === k.clave);
    return m ? [m] : [];
  });

  return (
    <>
      <Encabezado medallas={medallas} />
      <TableroPorCategoria grupos={grupos.filter((g) => g.clave !== "rol")} />
      {cercaDeSubir.length > 0 && (
        <section aria-labelledby="medallas-cerca" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2 id="medallas-cerca" className="text-xl font-extrabold text-system-900 max-md:text-base">
              {T.cerca}
            </h2>
          </div>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3.5 max-md:grid-cols-1 max-md:gap-2">
            {cercaDeSubir.map((m) => (
              <li key={m.clave} className="flex">
                <Tarjeta m={m} abrir={() => setAbierta(m.clave)} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {grupos.map((g) => {
        const con = g.medallas.filter((m) => m.nivel > 0).length;
        return (
          <section key={g.clave} id={`grupo-${g.clave}`} aria-labelledby={`medallas-${g.clave}`} className="flex scroll-mt-6 flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2 id={`medallas-${g.clave}`} className="text-xl font-extrabold text-system-900 max-md:text-base">
                {T.grupos[g.clave] ?? g.clave}
              </h2>
              <span className="text-13 text-system-600 max-md:text-xs">{T.resumenDeGrupo(con, g.medallas.length)}</span>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3.5 max-md:grid-cols-1 max-md:gap-2">
              {g.medallas.map((m) => (
                <li key={m.clave} className="flex">
                  <Tarjeta m={m} abrir={() => setAbierta(m.clave)} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <FichaDeMedalla medallas={medallas} abierta={abierta} onIr={setAbierta} onCerrar={() => setAbierta(null)} />
    </>
  );
}

/** Color de cada categoría en el tablero: la cifra y la barra (texto sobre blanco con contraste ≥ 4.5:1). */
const COLOR_DE_GRUPO: Record<string, { texto: string; barra: string }> = {
  aportes: { texto: "text-brand-700", barra: "bg-brand-600" },
  calidad: { texto: "text-warning-700", barra: "bg-warning-500" },
  constancia: { texto: "text-fuego-700", barra: "bg-fuego-600" },
  campanas: { texto: "text-success-700", barra: "bg-success-700" },
};

function TableroPorCategoria({ grupos }: { grupos: { clave: string; medallas: MedallaEnPantalla[] }[] }) {
  if (grupos.length === 0) return null;
  return (
    <section aria-labelledby="medallas-tablero" className="flex flex-col gap-3">
      <h2 id="medallas-tablero" className="px-1 text-xl font-extrabold text-system-900 max-md:text-base">
        {T.tablero.titulo}
      </h2>
      <ul className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-md:gap-2.5">
        {grupos.map((g) => {
          const nombre = T.grupos[g.clave] ?? g.clave;
          const con = g.medallas.filter((m) => m.nivel > 0).length;
          const total = g.medallas.length;
          const color = COLOR_DE_GRUPO[g.clave] ?? COLOR_DE_GRUPO.aportes;
          return (
            <li key={g.clave} className="flex">
              <a
                href={`#grupo-${g.clave}`}
                aria-label={`${T.tablero.aria(nombre, con, total)}. ${T.tablero.verAria(nombre)}`}
                className="flex w-full flex-col gap-2.5 rounded-lg border border-system-200 bg-white p-4 transition-[border-color,box-shadow] duration-150 hover:border-brand-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 max-md:gap-2 max-md:p-3"
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-16 font-extrabold text-system-900 max-md:text-13">{nombre}</span>
                  <span aria-hidden="true" className="shrink-0 text-12 font-semibold text-system-600 max-md:hidden">
                    {T.tablero.ver} ›
                  </span>
                </span>
                <span aria-hidden="true" className="flex items-baseline gap-1.5">
                  <span className={`text-28 leading-none font-extrabold max-md:text-20 ${color.texto}`}>{con}</span>
                  <span className="text-13 font-semibold text-system-700 max-md:text-12">{T.tablero.conseguidas(total)}</span>
                </span>
                <span aria-hidden="true" className="block h-2 overflow-hidden rounded-pill bg-system-100 max-md:h-1.5">
                  <span className={`block h-full rounded-pill ${color.barra}`} style={{ width: `${total ? Math.round((con / total) * 100) : 0}%` }} />
                </span>
                <span aria-hidden="true" className="flex flex-wrap gap-1">
                  {g.medallas.map((m) => (
                    // eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado en public/
                    <img
                      key={m.clave}
                      src={imagenVisible(m, 128)}
                      alt=""
                      title={m.nombre}
                      width={34}
                      height={34}
                      className={`size-[34px] max-md:size-6 ${m.nivel === 0 ? "opacity-40 grayscale" : ""}`}
                    />
                  ))}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Franja común de las pestañas (2026-12-03; lienzo «5. Criterio común»): sustituye al encabezado oscuro. */
function Encabezado({ medallas }: { medallas: MedallaEnPantalla[] }) {
  const conNivel = medallas.filter((m) => m.nivel > 0).length;
  const niveles = medallas.reduce((s, m) => s + m.nivel, 0);
  const totalDeNiveles = medallas.reduce((s, m) => s + m.niveles.length, 0);
  return (
    <FranjaDeLaPestana
      id="medallas-titulo"
      cifra={conNivel}
      etiqueta={T.franja.etiqueta(medallas.length)}
      contexto={conNivel === 0 ? T.introNueva : T.franja.niveles(niveles, totalDeNiveles)}
      comoFunciona={T.franja.comoFunciona}
      etiquetaDeLaAyuda={TEXTOS.ayudas.medallas.etiqueta}
      detalle={<AyudaDeMedallas medallas={medallas} />}
    />
  );
}
