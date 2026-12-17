// Tarjeta de racha del Resumen. Rehecha el 2026-12-17 (lienzo «Resumen: Mi progreso de un vistazo», opción «B
// simplificada»): una cifra y una acción. Los días de racha, los últimos 7 días, cuándo se apaga si hoy no hay aporte,
// «Ver calendario» y, si hoy aún no cuenta, «Aportar hoy». La máxima y los protectores quedan en el calendario.
// Color (2026-12-16 y 17, decisión de Andrey): azul, igual que la tarjeta de racha de Inicio (antes gris por pedido del
// Dr. del 2026-12-15). Cada día se distingue también por su forma y su texto para lectores de pantalla, no solo por el
// color: con actividad, lleno; con protector, claro con borde y su escudo; sin actividad, borde punteado; suspendido, gris.
// Server Component; el calendario (CalendarioDeRacha) es cliente y se abre con su botón.

import { TEXTOS } from "@/lib/gamificacion/textos";
import type { EstadoDeDiaDeRacha, ResumenDeRacha } from "@/lib/gamificacion/progreso-tipos";
import ButtonLink from "@/components/ui/ButtonLink";
import { textoParaMedianoche } from "@/lib/gamificacion/uno-mas";
import TarjetaDeSeccion from "@/components/ui/TarjetaDeSeccion";
import Ayuda from "../Ayuda";
import CalendarioDeRacha from "../CalendarioDeRacha";
import { GlifoDeObjeto } from "../ObjetoDeInventario";

const T = TEXTOS.resumen.racha;

export function claseDelDia(estado: EstadoDeDiaDeRacha): string {
  switch (estado) {
    case "confirmado":
      return "bg-brand-600";
    case "protegido":
      return "flex items-center justify-center border border-brand-300 bg-brand-100 text-brand-800";
    case "sin_actividad":
      return "border border-dashed border-system-300 bg-white";
    default:
      return "bg-system-300";
  }
}

export const TEXTO_DEL_DIA: Record<EstadoDeDiaDeRacha, string> = {
  confirmado: "con actividad",
  protegido: "cubierto con protector",
  sin_actividad: "sin actividad",
  suspendido: "suspendido",
};

export default function SeccionDeRacha({
  racha,
  minutosParaMedianoche,
  className = "",
}: {
  racha: ResumenDeRacha;
  minutosParaMedianoche: number;
  className?: string;
}) {
  const hoyYaCuenta = racha.dias[racha.dias.length - 1]?.estado === "confirmado";
  // Solo hay algo que apagar con racha y sin aporte hoy.
  const seApaga = racha.actual > 0 && !hoyYaCuenta;

  return (
    <TarjetaDeSeccion aria-labelledby="resumen-racha" className={`flex flex-col gap-3 ${className}`}>
      <div>
        <h2 id="resumen-racha" className="flex items-center gap-1 text-13 font-bold text-system-700">
          {T.titulo}
          <Ayuda concepto="racha" />
        </h2>
        <p className="mt-1 text-28 font-extrabold leading-tight text-system-900">
          {racha.actual > 0 ? TEXTOS.racha.dias(racha.actual) : TEXTOS.racha.sinRacha}
        </p>
      </div>

      <ol aria-label="Últimos 7 días" className="grid min-w-0 grid-cols-7 gap-1.5">
        {racha.dias.map((d) => (
          <li key={d.dia} className="flex flex-col items-center gap-1">
            <span className={`h-6 w-full rounded-md ${claseDelDia(d.estado)}`} aria-hidden="true">
              {d.estado === "protegido" && <GlifoDeObjeto objeto="protector" className="h-4 w-4" />}
            </span>
            <span className="sr-only">
              {d.nombre}
              {d.hoy ? " (hoy)" : ""}: {TEXTO_DEL_DIA[d.estado]}
            </span>
            <span aria-hidden="true" className={`text-11 ${d.hoy ? "font-extrabold text-system-900" : "text-system-600"}`}>
              {d.hoy ? T.hoy : d.letra}
            </span>
          </li>
        ))}
      </ol>

      {seApaga && <p className="text-12 font-bold text-system-900">{T.seApaga(textoParaMedianoche(minutosParaMedianoche))}</p>}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
        <CalendarioDeRacha racha={racha} texto={T.verCalendario} className="py-1 text-12 font-semibold text-brand-600 hover:text-brand-800 hover:underline" />
        {!hoyYaCuenta && (
          <ButtonLink href="/campanas" variant="primary" size="sm">
            {TEXTOS.resumen.mosaico.aportarHoy}
          </ButtonLink>
        )}
      </div>
    </TarjetaDeSeccion>
  );
}
