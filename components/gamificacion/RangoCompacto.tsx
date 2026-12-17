// Tarjeta de rango de Inicio. Rediseñada el 2026-12-16 (pedido del Dr.; lienzo «Inicio: rango y Para hoy», opción
// «Rango B + anillo»): más chica y sin detalle, que invite a abrir Mi progreso. Avatar dentro de un anillo con el avance
// al siguiente rango (sin números a la vista), «Rango N de M», el nombre del rango destacado, una línea de ánimo según
// el momento, tres cifras que llevan a su pestaña (EXP, Medallas, Clasificación) y «Ver tu progreso».
// Ya no lleva la insignia del rango, la etapa del avatar, «Ya llevas N de M», lo que falta ni el rango siguiente; la
// racha pasó a «Para hoy» (ParaHoyDeInicio). Solo la usa Inicio. Server Component.

import Link from "next/link";
import ButtonLink from "@/components/ui/ButtonLink";
import type { CifrasDeInicio } from "@/lib/gamificacion/cifras-de-inicio";
import { rutaDePantalla } from "@/lib/gamificacion/pantallas-de-progreso";
import type { AvatarDeProgreso, ResumenDeProgreso } from "@/lib/gamificacion/progreso-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import Ayuda from "./Ayuda";
import AvatarDeGamificacion from "./AvatarDeGamificacion";

const T = TEXTOS.resumen;
const TI = TEXTOS.inicio.tarjeta;
const TR = TEXTOS.inicio.rango;
const nf = new Intl.NumberFormat("es-MX");

const RADIO = 38;
const VUELTA = 2 * Math.PI * RADIO;

/** Avatar dentro del anillo de avance al siguiente rango. */
function AvatarConAnillo({ etapa, retrato, avance, etiqueta }: { etapa: number; retrato?: string | null; avance: number; etiqueta: string }) {
  return (
    <div role="img" aria-label={etiqueta} className="relative h-[84px] w-[84px] shrink-0">
      <svg viewBox="0 0 84 84" aria-hidden="true" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="42" cy="42" r={RADIO} fill="none" strokeWidth="6" className="stroke-system-200" />
        <circle
          cx="42"
          cy="42"
          r={RADIO}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${VUELTA * avance} ${VUELTA}`}
          className="stroke-brand-600"
        />
      </svg>
      <div className="absolute inset-[10px]">
        <AvatarDeGamificacion etapa={etapa} retrato={retrato} tamano="md" forma="circulo" etiqueta="" />
      </div>
    </div>
  );
}

function Cifra({ valor, etiqueta, href }: { valor: string; etiqueta: string; href: string | null }) {
  const contenido = (
    <>
      <span className="text-20 font-extrabold leading-tight text-system-900">{valor}</span>
      <span className="whitespace-nowrap text-12 text-system-600">
        {etiqueta}
        {href && (
          <span aria-hidden="true" className="max-md:hidden">
            {" ›"}
          </span>
        )}
      </span>
    </>
  );
  const clase = "flex min-w-0 flex-col gap-0.5 rounded-lg border border-system-200 px-3 py-2.5 md:min-w-24 max-md:px-2.5";
  return href ? (
    <Link
      href={href}
      className={`${clase} hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}
    >
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}

export default function RangoCompacto({
  progreso,
  cifras,
  enlace,
  enlaceDelUltimoRango = null,
  idDelTitulo = "rango-compacto",
  conAyuda = false,
  avatar,
}: {
  avatar?: AvatarDeProgreso;
  progreso: ResumenDeProgreso;
  /** EXP, medallas y lugar; null o cada cifra null: se omite. */
  cifras: CifrasDeInicio | null;
  /** A dónde lleva el botón «Ver tu progreso»; sin enlace no hay botón. */
  enlace: string | null;
  /** En el último rango el botón lleva a Medallas; sin él, se usa `enlace`. */
  enlaceDelUltimoRango?: string | null;
  idDelTitulo?: string;
  /** Ícono «Qué es un rango». */
  conAyuda?: boolean;
}) {
  const { siguiente } = progreso;
  const etapa = avatar?.etapa ?? progreso.etapaDelAvatar;
  const avance = siguiente ? siguiente.cumplidos / Math.max(1, siguiente.activos) : 1;
  const animo = !siguiente
    ? TR.animo.ultimo
    : progreso.sinAportesAceptados && siguiente.cumplidos === 0
      ? TR.animo.nueva
      : siguiente.activos - siguiente.cumplidos === 1
        ? TR.animo.aPunto
        : TR.animo.normal;
  const boton = siguiente
    ? enlace && { href: enlace, texto: T.verProgreso }
    : (enlaceDelUltimoRango ?? enlace) && { href: (enlaceDelUltimoRango ?? enlace)!, texto: enlaceDelUltimoRango ? TI.verLogros : T.verProgreso };
  const lista = [
    cifras?.exp != null && { valor: nf.format(cifras.exp), etiqueta: TR.exp, href: rutaDePantalla("historial") },
    cifras?.medallas != null && { valor: nf.format(cifras.medallas), etiqueta: TR.medallas, href: rutaDePantalla("medallas") },
    cifras?.lugar != null && { valor: TR.lugar(cifras.lugar), etiqueta: TR.clasificacion, href: rutaDePantalla("leaderboard") },
  ].filter(Boolean) as { valor: string; etiqueta: string; href: string | null }[];

  return (
    <section
      aria-labelledby={idDelTitulo}
      className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-system-200 bg-white px-5 py-4 shadow-sm max-md:px-4"
    >
      <div className="flex min-w-0 flex-[1_1_300px] items-center gap-4">
        <AvatarConAnillo
          etapa={etapa}
          retrato={avatar?.retrato}
          avance={avance}
          etiqueta={siguiente ? TR.anillo(siguiente.cumplidos, siguiente.activos) : TR.anilloCompleto}
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="flex items-center gap-1 text-12 font-bold text-system-600">
            {siguiente ? T.rango(progreso.rangoActual, progreso.totalDeRangos) : TI.ultimoRango(progreso.totalDeRangos)}
            {conAyuda && <Ayuda concepto="rango" />}
          </p>
          <h2 id={idDelTitulo} className="text-28 font-extrabold leading-[1.1] text-brand-700 max-md:text-20">
            {progreso.nombreDelRango}
          </h2>
          <p className="text-13 text-system-700">{animo}</p>
        </div>
      </div>

      {lista.length > 0 && (
        <nav aria-label={TR.cifras} className="flex flex-wrap gap-2 max-md:w-full max-md:[&>*]:flex-1">
          {lista.map((c) => (
            <Cifra key={c.etiqueta} {...c} />
          ))}
        </nav>
      )}

      {boton && (
        <ButtonLink href={boton.href} variant="primary" size="sm" className="shrink-0 max-md:w-full max-md:justify-center">
          {boton.texto} <span aria-hidden="true">→</span>
        </ButtonLink>
      )}
    </section>
  );
}
