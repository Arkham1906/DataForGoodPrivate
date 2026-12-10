// Las tres tarjetas de arriba del Resumen: EXP total, medallas conseguidas y misiones completadas, en ese orden (el Dr.
// pidió las medallas antes que las misiones). Cada una es un atajo a su pestaña, donde vive el detalle.
// 2026-12-10 (pedido del Dr.: se veían vacías y planas; antes solo la cifra): cada tarjeta muestra además algo propio.
// EXP: de dónde viene y cuánto va esta semana. Medallas: las dos más próximas a subir, con su imagen. Misiones: la más
// próxima a completarse (la sorpresa no entra: tiene su propia tarjeta y no se nombra, RNF-GAM-14).
// En una tarjeta angosta van una debajo de otra. Sin datos, la cifra es «—». Server Component.

import Link from "next/link";
import type { ReactNode } from "react";
import ProgressBar from "@/components/ui/ProgressBar";
import BarraDeAvance from "@/components/gamificacion/BarraDeAvance";
import IconoDeMision from "@/components/gamificacion/IconoDeMision";
import { fondoDeAvance } from "@/lib/gamificacion/color-de-avance";
import type { HistorialDeExp } from "@/lib/gamificacion/historial-exp-tipos";
import type { MedallaCercaDeSubir } from "@/lib/gamificacion/medallas";
import type { MisionVigente } from "@/lib/gamificacion/misiones";
import { imagenDeMedalla } from "@/lib/gamificacion/recursos";
import { TEXTOS } from "@/lib/gamificacion/textos";

const T = TEXTOS.resumen;
const nf = new Intl.NumberFormat("es-MX");

export type MisionProxima = { mision: MisionVigente; etiqueta: string };

function Tarjeta({
  etiqueta,
  valor,
  junto,
  href,
  enlace,
  children,
}: {
  etiqueta: string;
  valor: number | null;
  junto?: ReactNode;
  href: string | null;
  enlace: string;
  children: ReactNode;
}) {
  const contenido = (
    <>
      <span className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-system-700">{etiqueta}</span>
        <span className="flex flex-wrap items-baseline gap-x-2 font-mono font-extrabold leading-none text-system-900">
          <span className="text-[30px]">{valor === null ? "—" : nf.format(valor)}</span>
          {valor !== null && junto}
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-2.5 border-t border-system-100 pt-3">{children}</span>
      {href && <span className="text-[12.5px] font-semibold text-brand-700 group-hover:underline">{enlace}</span>}
    </>
  );
  const clase = "group flex min-w-0 flex-col gap-3 rounded-lg border border-system-200 bg-white p-4 shadow-sm";
  return href ? (
    <Link href={href} className={`${clase} hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}>
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}

function Vacio({ children }: { children: ReactNode }) {
  return <span className="text-[12.5px] leading-relaxed text-system-600">{children}</span>;
}

/** De dónde viene la EXP: una barra repartida y su leyenda con las cifras (el color no va solo). */
function OrigenDeExp({ desglose }: { desglose: HistorialDeExp["desglose"] }) {
  const partes = [
    { nombre: T.exp.origenes.aportes, exp: desglose.aportes, color: "bg-brand-600" },
    { nombre: T.exp.origenes.misiones, exp: desglose.misiones, color: "bg-success-600" },
    { nombre: T.exp.origenes.bonos, exp: desglose.bonos, color: "bg-brand-300" },
  ].filter((p) => p.exp > 0);
  if (partes.length === 0) return <Vacio>{T.exp.sinExp}</Vacio>;
  return (
    <>
      <span className="text-[12px] font-bold text-system-600">{T.exp.deDonde}</span>
      <span aria-hidden="true" className="flex h-2.5 gap-0.5 overflow-hidden rounded-pill">
        {partes.map((p) => (
          <span key={p.nombre} className={`min-w-1.5 ${p.color}`} style={{ flexGrow: p.exp, flexBasis: 0 }} />
        ))}
      </span>
      <span className="flex flex-col gap-1.5">
        {partes.map((p) => (
          <span key={p.nombre} className="flex items-center gap-2 text-[12.5px] text-system-900">
            <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${p.color}`} />
            <span className="min-w-0 flex-1 truncate font-semibold">{p.nombre}</span>
            <span className="font-mono font-bold">{nf.format(p.exp)}</span>
          </span>
        ))}
      </span>
    </>
  );
}

function MedallaProxima({ medalla: m }: { medalla: MedallaCercaDeSubir }) {
  return (
    <span className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado en public/ */}
      <img
        src={imagenDeMedalla(m.clave, m.imagen.nivel, m.imagen.nombre, 128, m.imagen.ilustracion)}
        alt=""
        width={52}
        height={52}
        className={`h-13 w-13 shrink-0 ${m.bloqueada ? "opacity-50 grayscale" : ""}`}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[13px] font-bold text-system-900">{m.nombre}</span>
        <span className="flex justify-between gap-2 text-[12px] text-system-600">
          <span className="truncate">{T.logros.hacia(m.nivelSiguiente)}</span>
          <span className="shrink-0 font-mono font-bold">
            {nf.format(m.valor)}/{nf.format(m.umbral)}
          </span>
        </span>
        <ProgressBar pct={m.porcentaje} color={fondoDeAvance(m.porcentaje / 100)} />
      </span>
    </span>
  );
}

function Proxima({ mision, etiqueta }: MisionProxima) {
  return (
    <>
      <span className="text-[12px] font-bold text-system-600">{etiqueta}</span>
      <span className="flex items-center gap-2.5">
        <IconoDeMision clave={mision.clave} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[13px] font-bold leading-snug text-system-900">{mision.nombre}</span>
          {mision.recompensa && <span className="text-[12px] text-system-600">{mision.recompensa}</span>}
        </span>
      </span>
      <span className="flex items-center gap-2.5">
        <BarraDeAvance progreso={mision.progreso} objetivo={mision.objetivo} completada={false} />
        <span className="shrink-0 font-mono text-[12.5px] font-extrabold text-system-700">
          <span className="sr-only">{TEXTOS.misiones.avance(mision.progreso, mision.objetivo)}</span>
          <span aria-hidden="true">
            {mision.progreso}/{mision.objetivo}
          </span>
        </span>
      </span>
    </>
  );
}

export default function CifrasDelResumen({
  expTotal,
  expDeLaSemana,
  desglose,
  logrosConseguidos,
  logrosTotal,
  medallasCerca,
  misionesCompletadas,
  proxima,
  sinProxima,
  rutas,
}: {
  expTotal: number | null;
  expDeLaSemana: number;
  desglose: HistorialDeExp["desglose"] | null;
  logrosConseguidos: number | null;
  logrosTotal: number | null;
  medallasCerca: MedallaCercaDeSubir[] | null;
  misionesCompletadas: number | null;
  proxima: MisionProxima | null;
  /** Qué decir cuando no hay misión próxima. */
  sinProxima: string;
  rutas: { historial: string | null; medallas: string | null; misiones: string | null };
}) {
  return (
    <section aria-label="Tus cifras" className="@container">
      <div className="grid gap-3 @2xl:grid-cols-3 @2xl:gap-4">
        <Tarjeta
          etiqueta={T.exp.titulo}
          valor={expTotal}
          junto={expDeLaSemana > 0 && <span className="rounded-pill bg-success-50 px-2 py-1 font-sans text-[12px] font-bold text-success-800">{T.exp.semana(expDeLaSemana)}</span>}
          href={rutas.historial}
          enlace={T.exp.historial}
        >
          {desglose ? <OrigenDeExp desglose={desglose} /> : <Vacio>{T.error("tu EXP")}</Vacio>}
        </Tarjeta>

        <Tarjeta
          etiqueta={T.logros.titulo}
          valor={logrosConseguidos}
          junto={logrosTotal != null && <span className="text-sm font-bold text-system-600">{T.logros.deTotal(logrosTotal)}</span>}
          href={rutas.medallas}
          enlace={T.logros.verTodos}
        >
          {!medallasCerca ? (
            <Vacio>{T.error("tus medallas")}</Vacio>
          ) : medallasCerca.length === 0 ? (
            <Vacio>{T.logros.sinCerca}</Vacio>
          ) : (
            medallasCerca.map((m) => <MedallaProxima key={m.clave} medalla={m} />)
          )}
        </Tarjeta>

        <Tarjeta etiqueta={T.misiones.titulo} valor={misionesCompletadas} href={rutas.misiones} enlace={T.misiones.verTodas}>
          {proxima ? <Proxima {...proxima} /> : <Vacio>{sinProxima}</Vacio>}
        </Tarjeta>
      </div>
    </section>
  );
}
