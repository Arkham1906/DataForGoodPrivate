// Sección Racha del Resumen (2026-11-29; decisiones del 28 nov): la cifra de la racha SIEMPRE en naranja (decisión del
// responsable, para probar cómo se ve: se observa en pruebas y, si compite con el encabezado, se vuelve a naranja solo en
// riesgo), los últimos 7 días, cuándo se apaga si hoy no hay aporte, los protectores, la máxima y el calendario.
// Cada día se distingue también por su forma y su texto para lectores de pantalla, no solo por el color: con actividad,
// barra naranja; con protector, barra azul con su escudo; sin actividad, borde punteado; suspendido, gris.
// Server Component; el calendario (CalendarioDeRacha) es cliente y se abre con su botón.

import { TEXTOS } from "@/lib/gamificacion/textos";
import {
  MAXIMO_DE_PROTECTORES,
  PROTECTORES_ACTIVOS,
  type EstadoDeDiaDeRacha,
  type ResumenDeRacha,
} from "@/lib/gamificacion/progreso-tipos";
import { textoParaMedianoche } from "@/lib/gamificacion/uno-mas";
import Ayuda from "../Ayuda";
import CalendarioDeRacha from "../CalendarioDeRacha";
import { GlifoDeObjeto } from "../ObjetoDeInventario";

const T = TEXTOS.resumen.racha;

const CLASE_DEL_DIA: Record<EstadoDeDiaDeRacha, string> = {
  confirmado: "bg-fuego-600",
  protegido: "flex items-center justify-center bg-brand-700 text-white",
  sin_actividad: "border border-dashed border-fuego-300 bg-white",
  suspendido: "bg-system-300",
};

const TEXTO_DEL_DIA: Record<EstadoDeDiaDeRacha, string> = {
  confirmado: "con actividad",
  protegido: "cubierto con protector",
  sin_actividad: "sin actividad",
  suspendido: "suspendido",
};

export default function SeccionDeRacha({ racha, minutosParaMedianoche }: { racha: ResumenDeRacha; minutosParaMedianoche: number }) {
  const hoyYaCuenta = racha.dias[racha.dias.length - 1]?.estado === "confirmado";
  // Solo hay algo que apagar con racha y sin aporte hoy.
  const seApaga = racha.actual > 0 && !hoyYaCuenta;

  return (
    <section
      aria-labelledby="resumen-racha"
      className="grid min-w-0 gap-4 rounded-lg border border-fuego-200 bg-fuego-50 p-4 shadow-sm md:p-5 lg:grid-cols-[minmax(150px,190px)_1fr_auto] lg:items-center lg:gap-6"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id="resumen-racha" className="flex items-center gap-1 text-[13px] font-bold text-fuego-800">
          {T.titulo}
          <Ayuda concepto="racha" />
        </h2>
        <p className="font-mono text-[30px] font-extrabold leading-tight text-fuego-700">
          {racha.actual > 0 ? TEXTOS.racha.dias(racha.actual) : TEXTOS.racha.sinRacha}
        </p>
        {seApaga && <p className="text-[12.5px] font-bold text-fuego-800">{T.seApaga(textoParaMedianoche(minutosParaMedianoche))}</p>}
      </div>

      <ol aria-label="Últimos 7 días" className="grid min-w-0 grid-cols-7 gap-1.5 lg:max-w-md">
        {racha.dias.map((d) => (
          <li key={d.dia} className="flex flex-col items-center gap-1">
            <span className={`h-6 w-full rounded-md ${CLASE_DEL_DIA[d.estado]}`} aria-hidden="true">
              {d.estado === "protegido" && <GlifoDeObjeto objeto="protector" className="h-4 w-4" />}
            </span>
            <span className="sr-only">
              {d.nombre}
              {d.hoy ? " (hoy)" : ""}: {TEXTO_DEL_DIA[d.estado]}
            </span>
            <span aria-hidden="true" className="text-[11px] text-fuego-800">
              {d.hoy ? T.hoy : d.letra}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex min-w-0 flex-col gap-1 text-[12.5px] text-fuego-800 lg:items-end">
        {PROTECTORES_ACTIVOS && (
          <p className="flex items-center gap-1.5">
            <GlifoDeObjeto objeto="protector" className="h-4 w-4 text-brand-700" />
            <span>{T.protectores(racha.protectores)}</span>
            <span className="sr-only">de {MAXIMO_DE_PROTECTORES}</span>
            <Ayuda concepto="protector" />
          </p>
        )}
        <p className="flex items-center gap-1">
          {T.maxima(racha.maxima)}
          <Ayuda concepto="rachaMaxima" />
        </p>
        <CalendarioDeRacha
          racha={racha}
          texto={T.verCalendario}
          className="self-start py-1 text-[13px] font-semibold text-brand-700 hover:underline lg:self-end"
        />
      </div>
    </section>
  );
}
