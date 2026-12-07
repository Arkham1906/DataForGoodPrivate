"use client";

// «Tu impacto» del Resumen (2026-12-05; pedido del Dr.: el Resumen debe mostrar información nueva y relevante, no una
// versión corta de las otras pestañas; lienzo «7. Tu impacto» aprobado el mismo día; opción B: sección, no pestaña).
// Dos partes: lo que lograron tus aportes (hasta tres cifras: datos abiertos, descargas y metas cumplidas; solo salen las
// que son mayores que cero) y «Dónde has aportado» (dona por temática o por tipo de dato, con alternador, para no llenar
// la pantalla). Sin ceros, sin «te falta» y sin comparar con otras personas (RF-GAM-91 y 93). Las descargas son del conjunto
// completo y el texto lo dice. Cada temática de la leyenda abre el mapa de Mis aportes acercado a ella, solo si el mapa la
// dibuja (si no, es texto). Es de cliente por el alternador; los datos llegan hechos del servidor (lib/gamificacion/tu-impacto.ts).

import Link from "next/link";
import { useState, type ReactNode } from "react";
import ButtonLink from "@/components/ui/ButtonLink";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { DatosDeImpacto, PorcionDeImpacto } from "@/lib/gamificacion/tu-impacto-tipos";

const T = TEXTOS.resumen.impacto;
const nf = new Intl.NumberFormat("es-MX");

/** Ruta pública de los datos abiertos. */
const RUTA_DE_DATOS = "/datos";
const RUTA_DEL_MAPA = "/mis-aportes/calificaciones";

/** Colores de la dona: azul, verde, azul claro y gris para «Otras». La leyenda lleva cada cifra: el color no va solo. */
const COLORES = ["var(--color-brand-600)", "var(--color-success-600)", "var(--color-brand-300)", "var(--color-system-300)"];
/** Hasta cuántas porciones se dibujan completas; si hay más, las últimas se juntan en «Otras». */
const PORCIONES = 4;

type Modo = "tematicas" | "tipos";

function IconoDeCifra({ camino }: { camino: ReactNode }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-600">
      {camino}
    </svg>
  );
}

const ICONOS = {
  datos: <path d="M4 6c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3Zm0 0v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />,
  descargas: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  metas: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  destacados: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
};

function TarjetaDeCifra({
  etiqueta,
  cifra,
  detalle,
  icono,
  href,
}: {
  etiqueta: string;
  cifra: number;
  detalle: string;
  icono: ReactNode;
  href?: string;
}) {
  // En teléfono cada cifra es un renglón (nombre y detalle a la izquierda, la cifra a la derecha) para que las tres no
  // ocupen media pantalla; desde sm, tarjetas en columna.
  const contenido = (
    <>
      <span className="flex items-center gap-2 text-[13px] font-bold text-system-700 max-sm:col-start-1">
        <IconoDeCifra camino={icono} />
        {etiqueta}
      </span>
      <span className="font-mono text-[34px] font-extrabold leading-none text-brand-950 max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 max-sm:self-center max-sm:text-[28px]">
        {nf.format(cifra)}
      </span>
      <span className="text-[12.5px] text-system-600 max-sm:col-start-1">{detalle}</span>
    </>
  );
  const clase = "min-w-0 rounded-lg border border-brand-100 bg-brand-50 px-4 py-3.5 max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:gap-x-3 max-sm:gap-y-0.5 sm:flex sm:flex-col sm:gap-1.5";
  return href ? (
    <Link href={href} className={`${clase} hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}>
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}

/** Las porciones que se dibujan: las primeras y, si sobran, una «Otras» con el resto. */
function juntarPorciones(partes: PorcionDeImpacto[], modo: Modo): (PorcionDeImpacto & { otras?: boolean })[] {
  if (partes.length <= PORCIONES) return partes;
  const primeras = partes.slice(0, PORCIONES - 1);
  const resto = partes.slice(PORCIONES - 1);
  return [
    ...primeras,
    {
      nombre: modo === "tematicas" ? T.otrasTematicas(resto.length) : T.otrosTipos(resto.length),
      aceptados: resto.reduce((suma, p) => suma + p.aceptados, 0),
      otras: true,
    },
  ];
}

function Dona({ porciones, total, etiqueta }: { porciones: { aceptados: number }[]; total: number; etiqueta: string }) {
  const C = 2 * Math.PI * 40;
  const largos = porciones.map((p) => (C * p.aceptados) / Math.max(1, total));
  return (
    <div className="relative size-[112px] shrink-0 md:size-[140px]">
      <svg viewBox="0 0 100 100" role="img" aria-label={etiqueta} className="size-full">
        <circle cx="50" cy="50" r="40" fill="none" stroke="var(--color-system-100)" strokeWidth="14" />
        {largos.map((largo, i) => (
          <circle
            key={i}
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke={COLORES[i] ?? COLORES[COLORES.length - 1]}
            strokeWidth="14"
            strokeDasharray={`${largo} ${C - largo}`}
            strokeDashoffset={-largos.slice(0, i).reduce((suma, l) => suma + l, 0)}
            transform="rotate(-90 50 50)"
          />
        ))}
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[22px] font-extrabold leading-none text-system-900 md:text-[28px]">{nf.format(total)}</span>
        <span className="text-[11px] text-system-600">{T.aportes}</span>
      </div>
    </div>
  );
}

function DondeHasAportado({ datos }: { datos: DatosDeImpacto }) {
  const [modo, setModo] = useState<Modo>("tematicas");
  const partes = modo === "tematicas" ? datos.porTematica : datos.porTipo;
  const porciones = juntarPorciones(partes, modo);
  const etiquetaDelModo = modo === "tematicas" ? T.tematicas.toLowerCase() : T.tipos.toLowerCase();
  const boton = (valor: Modo, texto: string) => (
    <button
      type="button"
      aria-pressed={modo === valor}
      onClick={() => setModo(valor)}
      className={`min-h-9 rounded-pill px-3.5 text-[12.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
        modo === valor ? "bg-brand-950 font-extrabold text-white" : "font-semibold text-system-700 hover:bg-system-100"
      }`}
    >
      {texto}
    </button>
  );

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h3 className="text-sm font-extrabold text-system-900">{T.dondeAportas}</h3>
        <div role="group" aria-label={T.verPor} className="inline-flex rounded-pill border border-system-200 bg-system-50 p-[3px]">
          {boton("tematicas", T.tematicas)}
          {boton("tipos", T.tipos)}
        </div>
      </div>

      <div className="flex items-center gap-4 md:gap-7">
        <Dona porciones={porciones} total={datos.aceptados} etiqueta={T.donaAria(datos.aceptados, etiquetaDelModo)} />
        <ul className="m-0 flex min-w-0 max-w-[340px] flex-1 list-none flex-col gap-2.5 p-0">
          {porciones.map((p, i) => {
            const nombre = modo === "tematicas" && p.nombre === "" ? T.sinTematica : p.nombre;
            const enlazable = modo === "tematicas" && !("otras" in p && p.otras) && p.enElMapa === true && p.nombre !== "";
            const contenido = (
              <>
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[3px]" style={{ background: COLORES[i] ?? COLORES[COLORES.length - 1] }} />
                <span className="min-w-0 flex-1 truncate font-bold">{nombre}</span>
                <span className="font-mono font-bold">{nf.format(p.aceptados)}</span>
              </>
            );
            return (
              <li key={`${modo}-${nombre}`} className="text-[13.5px] text-system-900">
                {enlazable ? (
                  <Link
                    href={`${RUTA_DEL_MAPA}?tematica=${encodeURIComponent(p.nombre)}#mapa-de-aportes`}
                    aria-label={T.verEnElMapa(nombre)}
                    className="-mx-1.5 flex min-h-8 items-center gap-2 rounded px-1.5 hover:bg-system-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    {contenido}
                  </Link>
                ) : (
                  <span className="flex min-h-8 items-center gap-2">{contenido}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {modo === "tematicas" && (
        <Link href={`${RUTA_DEL_MAPA}#mapa-de-aportes`} className="w-fit py-1 text-[13px] font-semibold text-brand-700 hover:underline">
          {datos.porTematica.length > PORCIONES ? T.verTematicas(datos.porTematica.length) : T.verMapa}
        </Link>
      )}
    </div>
  );
}

export default function TuImpacto({ datos }: { datos: DatosDeImpacto }) {
  const cifras: { clave: string; etiqueta: string; cifra: number; detalle: string; icono: ReactNode; href?: string }[] = [];
  if (datos.conjuntos > 0) {
    cifras.push({ clave: "datos", etiqueta: T.datos.etiqueta, cifra: datos.conjuntos, detalle: T.datos.detalle(datos.conjuntos), icono: ICONOS.datos, href: RUTA_DE_DATOS });
    if (datos.descargas > 0) {
      cifras.push({ clave: "descargas", etiqueta: T.descargas.etiqueta, cifra: datos.descargas, detalle: T.descargas.detalle(datos.conjuntos), icono: ICONOS.descargas });
    }
  }
  if (datos.metasCumplidas > 0) {
    cifras.push({ clave: "metas", etiqueta: T.metas.etiqueta, cifra: datos.metasCumplidas, detalle: T.metas.detalle(datos.metasCumplidas), icono: ICONOS.metas });
  }
  // Aportes tuyos destacados hoy (RF-GAM-110 rehecho, 2026-12-06): con una sola campaña, la cifra lleva a ella.
  if (datos.destacados.aportes > 0) {
    const { aportes, campanas } = datos.destacados;
    cifras.push({
      clave: "destacados",
      etiqueta: T.destacados.etiqueta,
      cifra: aportes,
      detalle: T.destacados.detalle(aportes, campanas.length),
      icono: ICONOS.destacados,
      href: campanas.length === 1 ? `/campanas/${campanas[0].id}` : undefined,
    });
  }
  const columnas =
    cifras.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : cifras.length === 3 ? "sm:grid-cols-3" : cifras.length === 2 ? "sm:grid-cols-2" : "";

  return (
    <section aria-labelledby="resumen-impacto" className="flex min-w-0 flex-col gap-5 rounded-lg border border-system-200 bg-white p-4 shadow-sm md:p-6">
      <div>
        <h2 id="resumen-impacto" className="text-lg font-extrabold text-system-900 md:text-xl">
          {T.titulo}
        </h2>
        <p className="mt-0.5 text-[13px] text-system-600">{datos.aceptados === 0 ? T.nuevoSubtitulo : T.subtitulo}</p>
      </div>

      {datos.aceptados === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-brand-300 bg-brand-50 px-4 py-4">
          <p className="text-sm leading-relaxed text-system-900">{T.nuevo}</p>
          <ButtonLink href="/explorar" variant="primary" size="sm">
            {T.explorar}
          </ButtonLink>
        </div>
      ) : (
        <>
          {cifras.length > 0 ? (
            <div className="flex flex-col gap-3">
              <div className={`grid gap-3 ${columnas}`}>
                {cifras.map(({ clave, ...tarjeta }) => (
                  <TarjetaDeCifra key={clave} {...tarjeta} />
                ))}
              </div>
              {datos.conjuntos > 0 && (
                <Link href={RUTA_DE_DATOS} className="w-fit py-1 text-[13px] font-semibold text-brand-700 hover:underline">
                  {T.verConjuntos}
                </Link>
              )}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-brand-300 bg-brand-50 px-4 py-3.5 text-sm leading-relaxed text-system-900">{T.sinResultados}</p>
          )}
          <hr className="border-system-100" />
          <DondeHasAportado datos={datos} />
        </>
      )}
    </section>
  );
}
