// Tarjetas del mosaico del Resumen (2026-12-17; lienzo «Resumen: Mi progreso de un vistazo», opción «B simplificada»):
// EXP, Medallas, Retos y Clasificación. Regla de la opción simplificada (pedido de Andrey: que no sature): una cifra y una
// acción por tarjeta; el detalle vive en su pestaña, a la que lleva el enlace de abajo. Sin datos, la cifra es «—».
// Server Component.

import Link from "next/link";
import type { ReactNode } from "react";
import ProgressBar from "@/components/ui/ProgressBar";
import TarjetaDeSeccion from "@/components/ui/TarjetaDeSeccion";
import { BASE_PATH } from "@/lib/base-path";
import { fondoDeAvance } from "@/lib/gamificacion/color-de-avance";
import type { HistorialDeExp } from "@/lib/gamificacion/historial-exp-tipos";
import type { MedallaCercaDeSubir } from "@/lib/gamificacion/medallas";
import { imagenDeMedalla } from "@/lib/gamificacion/recursos";
import { TEXTOS } from "@/lib/gamificacion/textos";

const M = TEXTOS.resumen.mosaico;
const nf = new Intl.NumberFormat("es-MX");

function Tarjeta({
  id,
  etiqueta,
  cifra,
  junto,
  href,
  enlace,
  children,
  className = "",
}: {
  id: string;
  etiqueta: string;
  cifra: ReactNode;
  junto?: ReactNode;
  href: string | null;
  enlace: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <TarjetaDeSeccion aria-labelledby={id} className={`flex flex-col gap-1 ${className}`}>
      <h2 id={id} className="text-13 font-bold text-system-700">
        {etiqueta}
      </h2>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="text-28 font-extrabold leading-tight text-system-900">{cifra}</span>
        {junto}
      </p>
      {children && <div className="mt-2 flex min-w-0 flex-col gap-2">{children}</div>}
      {href && (
        <Link
          href={href}
          className="mt-auto w-fit rounded pt-3 text-12 font-semibold text-brand-600 hover:text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          {enlace} <span aria-hidden="true">›</span>
        </Link>
      )}
    </TarjetaDeSeccion>
  );
}

/** EXP total, lo de esta semana y de dónde viene la mayor parte (sin el desglose: ese está en la pestaña EXP). */
export function TarjetaDeExp({
  total,
  semana,
  desglose,
  href,
}: {
  total: number | null;
  semana: number | null;
  desglose: HistorialDeExp["desglose"] | null;
  href: string | null;
}) {
  const fuentes = desglose ? (["aportes", "misiones", "bonos"] as const).map((k) => [k, desglose[k]] as const).filter(([, v]) => v > 0) : [];
  const mayor = fuentes.sort((a, b) => b[1] - a[1])[0]?.[0];
  return (
    <Tarjeta
      id="resumen-exp"
      etiqueta={M.exp}
      cifra={total === null ? "—" : nf.format(total)}
      junto={semana ? <span className="text-13 font-semibold text-success-800">{M.expSemana(semana)}</span> : undefined}
      href={href}
      enlace={M.verExp}
    >
      {mayor && <p className="text-12 text-system-700">{M.expDeDonde[mayor]}</p>}
    </Tarjeta>
  );
}

/** Medallas conseguidas y la más cercana a subir. */
export function TarjetaDeMedallas({
  conseguidas,
  total,
  cerca,
  href,
}: {
  conseguidas: number | null;
  total: number | null;
  cerca: MedallaCercaDeSubir | null;
  href: string | null;
}) {
  return (
    <Tarjeta
      id="resumen-medallas"
      etiqueta={M.medallas}
      cifra={conseguidas === null ? "—" : nf.format(conseguidas)}
      junto={total ? <span className="text-14 font-semibold text-system-600">{M.deTotal(total)}</span> : undefined}
      href={href}
      enlace={M.verMedallas}
    >
      {cerca && (
        <>
          <p className="text-12 text-system-600">{M.masCerca}</p>
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado en public/ */}
            <img
              src={imagenDeMedalla(cerca.clave, cerca.imagen.nivel, cerca.imagen.nombre, 128, cerca.imagen.ilustracion)}
              alt=""
              width={44}
              height={44}
              className={`h-11 w-11 shrink-0 ${cerca.bloqueada ? "opacity-50 grayscale" : ""}`}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="truncate text-13 font-bold text-system-900">{cerca.nombre}</p>
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <ProgressBar pct={cerca.porcentaje} color={fondoDeAvance(cerca.porcentaje / 100)} />
                </div>
                <span className="shrink-0 font-mono text-11 font-bold text-system-600">
                  {nf.format(cerca.valor)}/{nf.format(cerca.umbral)}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </Tarjeta>
  );
}

const punto = (lleno: boolean, i: number) => (
  <span key={i} className={`h-2.5 w-2.5 rounded-full ${lleno ? "bg-success-700" : "bg-system-200"}`} />
);

/**
 * Retos diarios de hoy (2026-12-17, pedido del Dr.: separar en una tarjeta para los diarios y otra para los semanales,
 * que antes iban juntas en «Retos»). La cifra es cuántos llevas de hoy; abajo, un punto por reto y el reloj si está en curso.
 */
export function TarjetaDeRetosDiarios({
  diarios,
  href,
}: {
  /** null si hoy no hay reto (sin campañas); `reloj` solo con el reto en curso. */
  diarios: { cumplidos: number; total: number; estado: "disponible" | "en_curso" | "terminado"; reloj: string | null } | null;
  href: string | null;
}) {
  const hechos = diarios ? Math.min(diarios.cumplidos, diarios.total) : 0;
  return (
    <Tarjeta
      id="resumen-retos-diarios"
      etiqueta={M.retosDiarios}
      cifra={diarios ? (diarios.estado === "disponible" ? M.sinEmpezarCifra : nf.format(hechos)) : "—"}
      junto={diarios && diarios.estado !== "disponible" ? <span className="text-13 text-system-700">{M.deTotal(diarios.total)}</span> : undefined}
      href={href}
      enlace={M.verRetos}
    >
      {diarios ? (
        <p className="flex items-center gap-2.5 text-13 text-system-700">
          <span aria-hidden="true" className="flex gap-1">
            {Array.from({ length: diarios.total }, (_, i) => punto(i < diarios.cumplidos, i))}
          </span>
          <span className="min-w-0 flex-1">{diarios.estado === "terminado" ? M.terminados : diarios.estado === "disponible" ? M.empiezaHoy : M.enCurso}</span>
          {diarios.reloj && <span className="font-mono text-12 font-extrabold text-system-700">{diarios.reloj}</span>}
        </p>
      ) : (
        <p className="text-12 text-system-600">{M.sinRetoHoy}</p>
      )}
    </Tarjeta>
  );
}

/** Retos semanales de esta semana (2026-12-17, separados de los diarios). Con los tres completos, el dragón. */
export function TarjetaDeRetosSemanales({
  semanales,
  href,
}: {
  /** null sin retos semanales esta semana. */
  semanales: { hechos: number; total: number; dragon: boolean } | null;
  href: string | null;
}) {
  return (
    <Tarjeta
      id="resumen-retos-semanales"
      etiqueta={M.retosSemanales}
      cifra={semanales ? nf.format(semanales.hechos) : "—"}
      junto={semanales ? <span className="text-13 text-system-700">{M.deTotal(semanales.total)}</span> : undefined}
      href={href}
      enlace={M.verRetos}
    >
      {semanales ? (
        <p className="flex items-center gap-2.5 text-13 text-system-700">
          {semanales.dragon ? (
            // eslint-disable-next-line @next/next/no-img-element -- icono del objeto, el mismo de la ayuda de los retos semanales
            <img src={`${BASE_PATH}/api/avatar/iconos/dragon`} alt="" width={32} height={32} className="-my-1.5 h-8 w-8 shrink-0" />
          ) : (
            <span aria-hidden="true" className="flex gap-1">
              {Array.from({ length: semanales.total }, (_, i) => punto(i < semanales.hechos, i))}
            </span>
          )}
          <span className="min-w-0 flex-1">{semanales.dragon ? M.dragonCompleto : M.estaSemana}</span>
        </p>
      ) : (
        <p className="text-12 text-system-600">{M.sinSemanales}</p>
      )}
    </Tarjeta>
  );
}

/** Lugar en la clasificación por aportes (la misma tabla que abre la pestaña Clasificación). */
export function TarjetaDeClasificacion({ lugar, href }: { lugar: number | null; href: string | null }) {
  return (
    <Tarjeta
      id="resumen-clasificacion"
      etiqueta={M.clasificacion}
      cifra={lugar ? `#${nf.format(lugar)}` : "—"}
      junto={lugar ? <span className="text-13 text-system-700">{M.porAportes}</span> : undefined}
      href={href}
      enlace={M.irAPosicion}
    >
      {!lugar && <p className="text-12 text-system-600">{M.sinLugar}</p>}
    </Tarjeta>
  );
}

