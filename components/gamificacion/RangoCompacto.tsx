// Tarjeta de rango de Inicio (2026-12-03, propuesta C del lienzo «TarjetaRango»; pedido del doctor: que llame más).
// Avatar grande con la insignia del rango encima, nombre del rango grande, barra de tramos (uno por requisito del rango
// siguiente: cumplidos con el color de avance, los que faltan rayados y, si falta uno solo, ese en naranja), «Ya llevas
// N de M» con lo que falta, y a la derecha la píldora de racha (siempre naranja, con su estado del día), el botón y el
// nombre del rango siguiente. Estados: a punto (falta uno), cuenta nueva (sin aportes aceptados) y último rango.
// Solo la usa Inicio. Server Component: todo viene de obtenerResumenDeProgreso() (lib/gamificacion/progreso.ts) y la
// hora de la zona de las campañas para «se apaga en N h».

import ButtonLink from "@/components/ui/ButtonLink";
import { ahoraEnZona } from "@/lib/fecha-de-tepic";
import { colorDeAvance } from "@/lib/gamificacion/color-de-avance";
import type { AvatarDeProgreso, ResumenDeProgreso, ResumenDeRacha } from "@/lib/gamificacion/progreso-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import Ayuda from "./Ayuda";
import AvatarDeGamificacion from "./AvatarDeGamificacion";
import InsigniaDeRango from "./InsigniaDeRango";
import { TRAZO_DE_LLAMA } from "./ObjetoDeInventario";

const T = TEXTOS.resumen;
const TI = TEXTOS.inicio.tarjeta;

/** Horas completas (redondeadas hacia arriba) que faltan para la medianoche en la zona de las campañas. */
function horasParaMedianoche(): number {
  const { hour, minute } = ahoraEnZona();
  return Math.max(1, Math.ceil((24 * 60 - (hour * 60 + minute)) / 60));
}

function estadoDeLaRacha(racha: ResumenDeRacha, primerAporte: boolean): { titulo: string; texto: string } {
  const hoy = racha.dias[racha.dias.length - 1]?.estado;
  if (hoy === "confirmado") return { titulo: TI.racha.dias(racha.actual), texto: TI.racha.yaAportaste };
  if (hoy === "suspendido") return { titulo: TI.racha.dias(racha.actual), texto: TI.racha.enPausa };
  if (racha.actual === 0) return { titulo: TI.racha.sinRacha, texto: primerAporte ? TI.racha.primerAporte : TI.racha.unAporte };
  const horas = horasParaMedianoche();
  return {
    titulo: TI.racha.dias(racha.actual),
    // Con un protector la racha no se apaga a medianoche: no se promete lo que no pasará.
    texto: racha.protectores > 0 ? TI.racha.conProtector(horas) : TI.racha.seApaga(horas),
  };
}

function PildoraDeRacha({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <p className="flex items-center gap-2 rounded-pill border-[1.5px] border-fuego-300 bg-fuego-50 px-3 py-1.5 text-fuego-800">
      <svg
        viewBox="8.4 7.5 7.2 9.6"
        aria-hidden="true"
        focusable="false"
        className="h-5 w-5 shrink-0 fill-fuego-400 stroke-fuego-400"
        strokeWidth="0.6"
        strokeLinejoin="round"
      >
        <path d={TRAZO_DE_LLAMA} />
      </svg>
      <span className="flex flex-col leading-tight">
        <span className="text-[13px] font-extrabold">{titulo}</span>
        <span className="text-[12px] font-semibold">{texto}</span>
      </span>
    </p>
  );
}

/** Un tramo por requisito: cumplidos primero (color de avance), luego rayados; si falta uno solo, ese va en naranja. */
function BarraDeTramos({ pasos, etiqueta }: { pasos: boolean[]; etiqueta: string }) {
  const cumplidos = pasos.filter(Boolean).length;
  const color = colorDeAvance(cumplidos / Math.max(1, pasos.length));
  const faltaUno = pasos.length - cumplidos === 1;
  return (
    <div role="img" aria-label={etiqueta} className="flex max-w-[540px] gap-1">
      {pasos.map((cumplido, i) => (
        <span
          key={i}
          className={`h-3 flex-1 rounded-sm ${!cumplido && faltaUno ? "bg-fuego-400" : ""}`}
          style={
            cumplido
              ? { background: color }
              : faltaUno
                ? undefined
                : {
                    backgroundImage:
                      "repeating-linear-gradient(135deg, var(--color-brand-300) 0 3px, var(--color-brand-100) 3px 6px)",
                  }
          }
        />
      ))}
    </div>
  );
}

export default function RangoCompacto({
  progreso,
  enlace,
  enlaceDelUltimoRango = null,
  idDelTitulo = "rango-compacto",
  conAyuda = false,
  avatar,
}: {
  /** Avatar nuevo (retrato y etapa de 6). Sin él, el marcador y la etapa de siempre. */
  avatar?: AvatarDeProgreso;
  progreso: ResumenDeProgreso;
  /** A dónde lleva el botón «Ver tu progreso»; sin enlace no hay botón. */
  enlace: string | null;
  /** En el último rango el botón lleva a Logros («Ver tus logros»); sin él, se usa `enlace`. */
  enlaceDelUltimoRango?: string | null;
  idDelTitulo?: string;
  /** Ícono «Qué es un rango». */
  conAyuda?: boolean;
}) {
  const { siguiente, racha } = progreso;
  const etapa = avatar?.etapa ?? progreso.etapaDelAvatar;
  const primerAporte = progreso.sinAportesAceptados && racha.actual === 0 && racha.maxima === 0;
  const pildora = estadoDeLaRacha(racha, primerAporte);
  const boton = siguiente
    ? enlace && { href: enlace, texto: T.verProgreso }
    : (enlaceDelUltimoRango ?? enlace) && { href: (enlaceDelUltimoRango ?? enlace)!, texto: enlaceDelUltimoRango ? TI.verLogros : T.verProgreso };

  return (
    <section
      aria-labelledby={idDelTitulo}
      className="flex flex-wrap items-center gap-x-7 gap-y-5 rounded-xl border border-system-200 bg-white px-6 py-5 shadow-sm max-md:px-4 max-md:py-4"
    >
      <div className="relative shrink-0">
        <AvatarDeGamificacion etapa={etapa} retrato={avatar?.retrato} tamano="lg" forma="circulo" etiqueta={`Tu avatar, etapa ${etapa}`} />
        <span className="absolute -right-1.5 -bottom-1 rounded-[14px] border-[3px] border-white" role="img" aria-label={`Insignia del rango ${progreso.rangoActual}`}>
          <InsigniaDeRango numero={progreso.rangoActual} estado="actual" tamano="sm" />
        </span>
      </div>

      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2">
        <p className="flex items-center gap-1 text-[13px] font-bold text-brand-700">
          <span>
            {siguiente ? T.rango(progreso.rangoActual, progreso.totalDeRangos) : TI.ultimoRango(progreso.totalDeRangos)}
            {siguiente && (
              <>
                {" · "}
                {avatar ? TEXTOS.avatar.etapa(avatar.etapa, avatar.totalDeEtapas) : T.etapa(progreso.etapaDelAvatar)}
              </>
            )}
          </span>
          {conAyuda && <Ayuda concepto="rango" />}
        </p>
        <h2 id={idDelTitulo} className="text-[28px] font-extrabold leading-[1.1] text-system-900 max-md:text-[22px]">
          {progreso.nombreDelRango}
        </h2>
        {siguiente ? (
          <>
            <BarraDeTramos pasos={siguiente.pasos} etiqueta={TI.barra(siguiente.cumplidos, siguiente.activos)} />
            <p className="text-[13.5px] text-system-700">
              <strong className="text-system-900">
                {progreso.sinAportesAceptados && siguiente.cumplidos === 0 ? TI.empieza : TI.llevas(siguiente.cumplidos, siguiente.activos)}
              </strong>{" "}
              {siguiente.textoQueFalta.replace(/\.$/, "")} {TI.subesAl(siguiente.numero)}
            </p>
          </>
        ) : (
          <p className="text-[13.5px] text-system-700">{TI.completaste(progreso.totalDeRangos)}</p>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2 max-md:w-full max-md:items-stretch">
        <PildoraDeRacha {...pildora} />
        {boton && (
          <ButtonLink href={boton.href} variant="primary" size="sm" className="max-md:justify-center">
            {boton.texto}
          </ButtonLink>
        )}
        {siguiente && <span className="text-[12px] text-system-600 max-md:text-center">{TI.siguiente(siguiente.nombre)}</span>}
      </div>
    </section>
  );
}
