// Sección Racha del Resumen (2026-11-29; decisiones del 28 y 30 nov): la racha, los últimos 7 días, cuándo se apaga si hoy
// no hay aporte, los protectores, la máxima y el calendario.
// Color (2026-12-15, pedido del Dr.): sin color. La tarjeta y las barras son neutras (grises) hasta que el Dr. decida en
// la reunión; el único color es el del enlace «Ver calendario». Falta activarla hoy: se dice con el texto «se apaga…» en
// negrita, no con color.
// Cada día se distingue también por su forma y su texto para lectores de pantalla, no solo por el color: con actividad,
// barra gris oscura llena; con protector, barra gris clara con borde y su escudo; sin actividad, borde punteado;
// suspendido, gris claro. Antes el protector era azul como en el resto del progreso (decisión por revisar con el Dr.).
// Server Component; el calendario (CalendarioDeRacha) es cliente y se abre con su botón.

import { TEXTOS } from "@/lib/gamificacion/textos";
import {
  MAXIMO_DE_PROTECTORES,
  PROTECTORES_ACTIVOS,
  type EstadoDeDiaDeRacha,
  type ResumenDeRacha,
} from "@/lib/gamificacion/progreso-tipos";
import { textoParaMedianoche } from "@/lib/gamificacion/uno-mas";
import TarjetaDeSeccion from "@/components/ui/TarjetaDeSeccion";
import Ayuda from "../Ayuda";
import CalendarioDeRacha from "../CalendarioDeRacha";
import { GlifoDeObjeto } from "../ObjetoDeInventario";

const T = TEXTOS.resumen.racha;

export function claseDelDia(estado: EstadoDeDiaDeRacha): string {
  switch (estado) {
    case "confirmado":
      return "bg-system-700";
    case "protegido":
      return "flex items-center justify-center border border-system-400 bg-system-100 text-system-700";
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

export default function SeccionDeRacha({ racha, minutosParaMedianoche }: { racha: ResumenDeRacha; minutosParaMedianoche: number }) {
  const hoyYaCuenta = racha.dias[racha.dias.length - 1]?.estado === "confirmado";
  // Falta activarla hoy: solo cambia el texto («se apaga…»), no el color.
  const pendiente = !hoyYaCuenta;
  // Solo hay algo que apagar con racha y sin aporte hoy.
  const seApaga = racha.actual > 0 && pendiente;
  const textoSecundario = "text-system-600";

  return (
    <TarjetaDeSeccion
      aria-labelledby="resumen-racha"
      className="grid gap-4 lg:grid-cols-[minmax(150px,190px)_1fr_auto] lg:items-center lg:gap-6"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id="resumen-racha" className="flex items-center gap-1 text-13 font-bold text-system-900">
          {T.titulo}
          <Ayuda concepto="racha" />
        </h2>
        <p className="font-mono text-28 font-extrabold leading-tight text-system-900">
          {racha.actual > 0 ? TEXTOS.racha.dias(racha.actual) : TEXTOS.racha.sinRacha}
        </p>
        {seApaga && <p className="text-12 font-bold text-system-900">{T.seApaga(textoParaMedianoche(minutosParaMedianoche))}</p>}
      </div>

      <ol aria-label="Últimos 7 días" className="grid min-w-0 grid-cols-7 gap-1.5 lg:max-w-md">
        {racha.dias.map((d) => (
          <li key={d.dia} className="flex flex-col items-center gap-1">
            <span className={`h-6 w-full rounded-md ${claseDelDia(d.estado)}`} aria-hidden="true">
              {d.estado === "protegido" && <GlifoDeObjeto objeto="protector" className="h-4 w-4" />}
            </span>
            <span className="sr-only">
              {d.nombre}
              {d.hoy ? " (hoy)" : ""}: {TEXTO_DEL_DIA[d.estado]}
            </span>
            <span aria-hidden="true" className={`text-11 ${textoSecundario}`}>
              {d.hoy ? T.hoy : d.letra}
            </span>
          </li>
        ))}
      </ol>

      <div className={`flex min-w-0 flex-col gap-1 text-12 lg:items-end ${textoSecundario}`}>
        {PROTECTORES_ACTIVOS && (
          <p className="flex items-center gap-1.5">
            <GlifoDeObjeto objeto="protector" className="h-4 w-4 text-system-700" />
            <span>{T.protectores(racha.protectores)}</span>
            <span className="sr-only">de {MAXIMO_DE_PROTECTORES}</span>
          </p>
        )}
        <p className="flex items-center gap-1">
          {T.maxima(racha.maxima)}
        </p>
        <CalendarioDeRacha
          racha={racha}
          texto={T.verCalendario}
          className="self-start py-1 text-13 font-semibold text-brand-700 hover:underline lg:self-end"
        />
      </div>
    </TarjetaDeSeccion>
  );
}
