// Resumen bajo el texto de «Aporte enviado» (RF-GAM-105; lienzo «10. Tarjeta al enviar», versión D aprobada el
// 2026-12-06). La ventana sigue siendo la estándar (ui/VentanaDeConfirmacion, «Continuar»); esto solo agrega:
// - Desde md: a la izquierda un recuadro con la EXP que daría al aceptarse (★1 a ★5) y la bonificación si la hay; a la
//   derecha, hasta tres líneas (racha, Reto del día terminado, misiones completadas).
// - En teléfono se apila: la EXP en una frase y debajo las líneas.
// No festeja: las celebraciones salen al pulsar «Continuar», como antes.

import { TEXTOS } from "@/lib/gamificacion/textos";
import type { LineaDelEnvio, ResumenDelEnvio as Datos } from "@/lib/gamificacion/resumen-del-envio-tipos";

const T = TEXTOS.resumenDelEnvio;

const LLAMA = "M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 1 2 2 3 3 3-1-3 0-5 0-7z";
const BANDERA = "M5 21V4M5 4h11l-2 4 2 4H5";

function Icono({ linea }: { linea: LineaDelEnvio }) {
  const comunes = {
    viewBox: "0 0 24 24",
    "aria-hidden": true,
    focusable: false,
    className: `size-4 shrink-0 ${linea.tipo === "racha" ? "text-[#c2410c]" : "text-success-700"}`,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (linea.tipo === "mision") {
    return (
      <svg {...comunes}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" />
      </svg>
    );
  }
  return (
    <svg {...comunes}>
      <path d={linea.tipo === "racha" ? LLAMA : BANDERA} />
    </svg>
  );
}

function textoDe(linea: LineaDelEnvio): string {
  if (linea.tipo === "racha") return T.racha(linea.dia, linea.crecio);
  if (linea.tipo === "reto") return T.reto;
  return T.mision(linea.nombre);
}

export default function ResumenDelEnvio({ resumen }: { resumen: Datos }) {
  const { exp, lineas } = resumen;
  const bono = exp?.origen ? T.bono(exp.origen, exp.bonificacion) : null;

  return (
    <div className="mt-3 md:flex md:items-center md:gap-5">
      {exp && (
        <>
          {/* Teléfono: una frase. */}
          <p className="text-[13px] leading-5 text-system-700 md:hidden">
            {T.ganasDe}{" "}
            <b className="font-bold text-success-800">{T.exp(exp.minimo, exp.maximo)}</b>
            {bono && <span className="font-semibold text-warning-800"> ({bono.toLowerCase()})</span>}.
          </p>
          {/* Desde md: recuadro a la izquierda. */}
          <div className="hidden w-[200px] shrink-0 rounded-xl bg-success-50 px-3.5 py-3 md:block">
            <p className="text-[12px] text-system-600">{T.siLoAceptan}</p>
            <p className="mt-0.5 text-xl font-extrabold text-success-800">{T.exp(exp.minimo, exp.maximo)}</p>
            {bono && <p className="mt-0.5 text-[12px] font-bold text-warning-800">{bono}</p>}
          </div>
        </>
      )}
      {lineas.length > 0 && (
        <ul className="mt-1.5 min-w-0 flex-1 md:mt-0">
          {lineas.map((linea) => (
            <li key={linea.tipo === "mision" ? linea.id : linea.tipo} className="flex items-center gap-2.5 py-1">
              <Icono linea={linea} />
              <span className="min-w-0 flex-1 text-[13px] leading-5 text-system-700">{textoDe(linea)}</span>
              {linea.tipo === "mision" && linea.recompensa && (
                <span className="shrink-0 font-mono text-[12px] font-extrabold text-success-800">+{linea.recompensa}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
