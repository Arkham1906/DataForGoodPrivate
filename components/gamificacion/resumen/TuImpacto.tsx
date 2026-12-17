// «Tu impacto» del Resumen (2026-12-05; pedido del Dr.: el Resumen debe mostrar información nueva y relevante, no una
// versión corta de las otras pestañas; lienzo «7. Tu impacto» aprobado el mismo día; opción B: sección, no pestaña).
// Rehecha el 2026-12-17 (lienzo «Resumen: Mi progreso de un vistazo», opción «B simplificada»):
//   - Lo que lograron tus aportes (datos abiertos, descargas, metas cumplidas y destacados; solo los mayores que cero) va
//     en fichas compactas junto al título, antes eran tarjetas grandes. Sin ninguna, una sola línea.
//   - Tres gráficas a la vez (decisión de Andrey): temáticas y tipos de dato (donas; el Dr. pidió verlas juntas el
//     2026-12-10) y, nueva, cómo se calificaron tus aportes aceptados (barras por estrellas en amarillo, aprobado por el
//     Dr.; Excepcional en el tono más vivo).
// Sin ceros, sin «te falta» y sin comparar con otras personas (RF-GAM-91 y 93). Las descargas son del conjunto completo.
// Cada temática de la leyenda abre el mapa de Mis aportes acercado a ella, solo si el mapa la dibuja (si no, es texto).
// Los datos llegan hechos del servidor (lib/gamificacion/tu-impacto.ts).

import Link from "next/link";
import type { ReactNode } from "react";
import ButtonLink from "@/components/ui/ButtonLink";
import TarjetaDeSeccion from "@/components/ui/TarjetaDeSeccion";
import TituloDeSeccion from "@/components/ui/TituloDeSeccion";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { NOMBRES_DE_ESTRELLAS, type CalificacionDeAporte } from "@/lib/aportes/calificacion";
import type { DatosDeImpacto, PorcionDeImpacto } from "@/lib/gamificacion/tu-impacto-tipos";

const T = TEXTOS.resumen.impacto;
const nf = new Intl.NumberFormat("es-MX");

/** Ruta pública de los datos abiertos. */
const RUTA_DE_DATOS = "/datos";
const RUTA_DEL_MAPA = "/mis-aportes/calificaciones";

/** Colores de la dona (2026-12-15, un solo tono de marca para no sobrecargar): azul oscuro, medio, claro y gris para «Otras». La leyenda lleva cada cifra: el color no va solo. */
const COLORES = ["var(--color-brand-700)", "var(--color-brand-400)", "var(--color-brand-200)", "var(--color-system-300)"];
/** Hasta cuántas porciones se dibujan completas; si hay más, las últimas se juntan en «Otras». */
const PORCIONES = 4;

type Modo = "tematicas" | "tipos";

function IconoDeCifra({ camino }: { camino: ReactNode }) {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-600">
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

function Ficha({ texto, cifra, icono, href }: { texto: string; cifra: number; icono: ReactNode; href?: string }) {
  const contenido = (
    <>
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-50">
        <IconoDeCifra camino={icono} />
      </span>
      <span className="font-mono text-14 font-extrabold text-system-900">{nf.format(cifra)}</span>
      <span className="text-12 text-system-700">{texto}</span>
    </>
  );
  const clase = "flex min-h-11 items-center gap-2 rounded-pill border border-system-200 bg-white py-1.5 pr-3.5 pl-2";
  return href ? (
    <Link href={href} className={`${clase} hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}>
      {contenido}
    </Link>
  ) : (
    <span className={clase}>{contenido}</span>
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
    <div className="relative size-[112px] shrink-0">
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
        <span className="font-mono text-20 font-extrabold leading-none text-system-900">{nf.format(total)}</span>
        <span className="text-11 text-system-600">{T.aportes}</span>
      </div>
    </div>
  );
}

/** Una de las dos gráficas: su título, la dona y la leyenda; la de temáticas lleva además el enlace al mapa. */
function GraficaDeAportes({ datos, modo }: { datos: DatosDeImpacto; modo: Modo }) {
  const partes = modo === "tematicas" ? datos.porTematica : datos.porTipo;
  const porciones = juntarPorciones(partes, modo);
  const titulo = modo === "tematicas" ? T.tematicas : T.tipos;

  return (
    <div className="flex min-w-0 flex-col gap-3.5">
      <h4 className="text-13 font-bold text-system-700">{titulo}</h4>

      <div className="flex items-center gap-4">
        <Dona porciones={porciones} total={datos.aceptados} etiqueta={T.donaAria(datos.aceptados, titulo.toLowerCase())} />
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
              <li key={`${modo}-${nombre}`} className="text-13 text-system-900">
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
        <Link href={`${RUTA_DEL_MAPA}#mapa-de-aportes`} className="w-fit py-1 text-13 font-semibold text-brand-700 hover:underline">
          {datos.porTematica.length > PORCIONES ? T.verTematicas(datos.porTematica.length) : T.verMapa}
        </Link>
      )}
    </div>
  );
}

/** Colores de las estrellas (2026-12-17, aprobado por el Dr.; Andrey: el Excepcional en el tono más vivo). La leyenda lleva
 * el nombre y la cifra: el color no va solo. */
const AMARILLOS: Record<number, string> = {
  5: "var(--color-warning-500)",
  4: "var(--color-warning-400)",
  3: "var(--color-warning-300)",
  2: "var(--color-warning-200)",
  1: "var(--color-warning-100)",
};

/** Cómo se calificaron tus aportes aceptados: una barra por número de estrellas y el promedio. */
function GraficaDeCalificaciones({ datos }: { datos: DatosDeImpacto }) {
  const maximo = Math.max(1, ...datos.porCalificacion.map((c) => c.aportes));
  return (
    <div className="flex min-w-0 flex-col gap-3.5">
      <h4 className="flex flex-wrap items-baseline justify-between gap-x-3 text-13 font-bold text-system-700">
        {T.calificaciones}
        {datos.promedio !== null && (
          <span className="text-13 font-bold text-warning-800">
            <span aria-hidden="true" className="text-warning-500">
              ★{" "}
            </span>
            {T.promedio(datos.promedio)}
          </span>
        )}
      </h4>
      {datos.promedio === null ? (
        <p className="text-13 text-system-600">{T.sinCalificaciones}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {datos.porCalificacion.map((c) => {
            const nombre = NOMBRES_DE_ESTRELLAS[c.estrellas as CalificacionDeAporte];
            return (
              <li key={c.estrellas} aria-label={T.calificacionesAria(c.aportes, nombre, c.estrellas)} className="flex items-center gap-2.5 text-12">
                <span aria-hidden="true" className="flex w-[152px] shrink-0 items-center gap-1.5 whitespace-nowrap text-system-700">
                  <span className="w-[58px] shrink-0 text-right text-11 tracking-[-0.08em] text-warning-500">{"★".repeat(c.estrellas)}</span>
                  {nombre}
                </span>
                <span aria-hidden="true" className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-[3px] bg-system-100">
                  <span className="block h-full rounded-[3px]" style={{ width: `${(c.aportes / maximo) * 100}%`, background: AMARILLOS[c.estrellas] }} />
                </span>
                <span aria-hidden="true" className="w-7 shrink-0 text-right font-mono font-bold text-system-900">
                  {nf.format(c.aportes)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function TuImpacto({ datos }: { datos: DatosDeImpacto }) {
  const cifras: { clave: string; texto: string; cifra: number; icono: ReactNode; href?: string }[] = [];
  if (datos.conjuntos > 0) {
    cifras.push({ clave: "datos", texto: T.fichaDatos(datos.conjuntos), cifra: datos.conjuntos, icono: ICONOS.datos, href: RUTA_DE_DATOS });
    if (datos.descargas > 0) {
      cifras.push({ clave: "descargas", texto: T.fichaDescargas(datos.descargas), cifra: datos.descargas, icono: ICONOS.descargas });
    }
  }
  if (datos.metasCumplidas > 0) {
    cifras.push({ clave: "metas", texto: T.fichaMetas(datos.metasCumplidas), cifra: datos.metasCumplidas, icono: ICONOS.metas });
  }
  // Aportes tuyos destacados hoy (RF-GAM-110 rehecho, 2026-12-06): con una sola campaña, la cifra lleva a ella.
  if (datos.destacados.aportes > 0) {
    const { aportes, campanas } = datos.destacados;
    cifras.push({
      clave: "destacados",
      texto: T.fichaDestacados(aportes),
      cifra: aportes,
      icono: ICONOS.destacados,
      href: campanas.length === 1 ? `/campanas/${campanas[0].id}` : undefined,
    });
  }
  return (
    <TarjetaDeSeccion aria-labelledby="resumen-impacto" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <TituloDeSeccion id="resumen-impacto">{T.titulo}</TituloDeSeccion>
          {datos.aceptados === 0 && <p className="mt-0.5 text-13 text-system-600">{T.nuevoSubtitulo}</p>}
        </div>
        {datos.aceptados > 0 && cifras.length > 0 && (
          <ul aria-label={T.fichas} className="m-0 flex list-none flex-wrap gap-2 p-0">
            {cifras.map(({ clave, ...ficha }) => (
              <li key={clave}>
                <Ficha {...ficha} />
              </li>
            ))}
          </ul>
        )}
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
          {cifras.length === 0 && (
            <p className="flex items-start gap-2 text-13 text-system-700">
              <span className="mt-0.5 shrink-0">
                <IconoDeCifra camino={ICONOS.datos} />
              </span>
              {T.sinResultados}
            </p>
          )}
          {/* Las tres a lo ancho cuando caben en la tarjeta (no la ventana); si no, dos y una, o una debajo de otra. */}
          <div className="@container">
            <div className="grid gap-6 @xl:grid-cols-2 @3xl:grid-cols-3 @3xl:divide-x @3xl:divide-system-100 @3xl:[&>*:not(:first-child)]:pl-6">
              <GraficaDeAportes datos={datos} modo="tematicas" />
              <GraficaDeAportes datos={datos} modo="tipos" />
              <GraficaDeCalificaciones datos={datos} />
            </div>
          </div>
        </>
      )}
    </TarjetaDeSeccion>
  );
}
