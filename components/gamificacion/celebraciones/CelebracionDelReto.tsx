"use client";

// Ventanas del Reto del día en la cola de celebraciones (2026-12-04; lienzo «6. Reto del día» aprobado el mismo día).
// Cuatro momentos, un mismo armazón (hoja desde abajo en teléfono, ventana centrada desde sm):
//   ventana: la primera vez que abre la app en el día. «Empezar» arranca el reloj (POST /api/progreso/reto); «Más tarde»
//     solo cierra y el reto sigue en Inicio.
//   terminado: «¡Terminaste el reto!» con lo que tardó y el potenciador (o el aviso de que ya tenía el máximo).
//   vencido: «Se acabó el tiempo», sin culpa y sin pérdidas.
//   podio (patch 14): «Así quedó el podio» del reto de ayer, una vez, antes del reto de hoy.
// Cada una lleva a lo más un signo de exclamación (RNF-GAM-15): solo el título de «terminado».

import { useState } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { CelebracionDelReto as Datos, ResumenDelPodio } from "@/lib/gamificacion/reto-tipos";
import { textoDelValor } from "@/lib/gamificacion/tipos";
import ListaDePasos from "@/components/gamificacion/reto/ListaDePasos";
import {
  RUTA_DEL_RETO,
  avisarCambioDelReto,
} from "@/components/gamificacion/reto/useReto";
import { Accion, Icono, Paso, TRAZOS, retraso } from "./piezas";

const T = TEXTOS.reto;

/** «Así quedó el podio»: las 3 primeras personas del reto de ayer y el lugar de quien mira. Sin EXP ni «cuánto falta». */
function PodioCerrado({ resumen, paso, alSiguiente }: { resumen: ResumenDelPodio; paso: string | null; alSiguiente: () => void }) {
  const P = T.podio.ventana;
  return (
    <div className="cel-ventana relative overflow-hidden">
      <div className="flex flex-col items-center gap-2.5 bg-brand-950 px-6 pb-6 pt-7 text-center text-white">
        <span
          aria-hidden="true"
          className="cel-aparece flex h-20 w-20 items-center justify-center rounded-full bg-warning-300 text-brand-950"
          style={retraso(120)}
        >
          <Icono trazo={TRAZOS.insignia} className="h-10 w-10" grosor={1.8} />
        </span>
        <p className="cel-linea text-sm font-bold text-warning-300" style={retraso(320)}>
          {P.antetitulo(T.podio.fecha(resumen.fecha))}
        </p>
        <h2 id="celebracion-titulo" className="cel-linea text-[28px] font-extrabold leading-[1.1] tracking-[-0.015em]" style={retraso(370)}>
          {P.titulo}
        </h2>
        {resumen.yo && (
          <p className="cel-linea text-[15px] text-brand-100" style={retraso(420)}>
            {P.lugar(resumen.yo.lugar, resumen.de)}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3.5 px-6 pb-6 pt-5">
        <ol className="divide-y divide-system-200 rounded-xl border border-system-200" aria-label={T.podio.tabla.aria}>
          {resumen.lideres.map((f) => (
            <li key={f.usuarioId} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-6 shrink-0 text-center font-mono text-[13px] font-bold text-system-500" aria-label={P.lugarAria(f.lugar)}>
                {f.lugar}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-system-900">
                {f.nombre}
                {f.esYo && <span className="ml-2 text-[11.5px] font-bold text-brand-700">{P.tu}</span>}
              </span>
              <span className="shrink-0 font-mono text-[13px] tabular-nums text-system-700">{textoDelValor("reto", f.segundos)}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Accion tono="claro" href="/progreso/leaderboard?categoria=reto" alPulsar={alSiguiente}>
            {P.clasificacion}
          </Accion>
          <Accion tono="principal" alPulsar={alSiguiente} foco>
            {P.hoy}
          </Accion>
        </div>
      </div>
      <Paso texto={paso} tono="oscuro" />
    </div>
  );
}

export default function CelebracionDelReto({
  datos,
  paso,
  alSiguiente,
}: {
  datos: Datos;
  paso: string | null;
  /** Pasa al siguiente paso (o cierra) y marca esta ventana vista. */
  alSiguiente: () => void;
}) {
  const [enviando, setEnviando] = useState(false);
  if (datos.momento === "podio" && datos.podio) return <PodioCerrado resumen={datos.podio} paso={paso} alSiguiente={alSiguiente} />;
  const cumplidos = datos.pasos.filter((p) => p.cumplidoEn).length;
  const oscuro = datos.momento !== "vencido";

  const empezar = async () => {
    setEnviando(true);
    try {
      await fetch(RUTA_DEL_RETO, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "empezar" }),
      });
    } finally {
      avisarCambioDelReto();
      alSiguiente();
    }
  };

  const titulo =
    datos.momento === "ventana"
      ? T.ventana.titulo
      : datos.momento === "terminado"
        ? T.terminado.titulo
        : T.vencido.titulo;
  const texto =
    datos.momento === "ventana"
      ? T.ayuda(datos.pasos.length, datos.minutos)
      : datos.momento === "terminado"
        ? T.terminado.texto(T.tiempo(datos.segundosTotales ?? 0))
        : T.vencido.texto(cumplidos, datos.pasos.length);

  return (
    <div className="cel-ventana relative overflow-hidden">
      <div
        className={`flex flex-col items-center gap-2.5 px-6 pb-6 pt-7 text-center ${oscuro ? "bg-brand-950 text-white" : "bg-system-100 text-system-900"}`}
      >
        <span
          aria-hidden="true"
          className={`cel-aparece flex h-20 w-20 items-center justify-center rounded-full ${oscuro ? "bg-warning-300 text-brand-950" : "bg-system-300 text-system-700"}`}
          style={retraso(120)}
        >
          <Icono
            trazo={
              datos.momento === "terminado" ? TRAZOS.palomita : TRAZOS.bandera
            }
            className="h-10 w-10"
            grosor={1.8}
          />
        </span>
        <p
          className={`cel-linea text-sm font-bold ${oscuro ? "text-warning-300" : "text-system-600"}`}
          style={retraso(320)}
        >
          {T.nombre}
        </p>
        <h2
          id="celebracion-titulo"
          className="cel-linea text-[28px] font-extrabold leading-[1.1] tracking-[-0.015em]"
          style={retraso(370)}
        >
          {titulo}
        </h2>
        <p
          className={`cel-linea text-[15px] ${oscuro ? "text-brand-100" : "text-system-700"}`}
          style={retraso(420)}
        >
          {texto}
        </p>
      </div>
      <div className="flex flex-col gap-3.5 px-6 pb-6 pt-5">
        {datos.momento === "ventana" && (
          <>
            <p className="text-[13px] font-bold text-system-700">
              {T.ventana.pasosTitulo(datos.pasos.length)}
            </p>
            <ListaDePasos pasos={datos.pasos} />
          </>
        )}
        {datos.momento === "terminado" && (
          <p className="rounded-xl bg-warning-50 px-4 py-3 text-[14px] font-semibold text-system-900">
            {T.terminado.premio[datos.recompensa ?? "entregada"]}
          </p>
        )}
        {datos.momento === "vencido" && (
          <p className="text-[14px] text-system-700">{T.vencido.manana}</p>
        )}
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          {datos.momento === "ventana" ? (
            <>
              <Accion tono="claro" alPulsar={alSiguiente}>
                {T.ventana.mastarde}
              </Accion>
              <Accion
                tono="principal"
                alPulsar={() => void (enviando || empezar())}
                foco
              >
                {T.ventana.empezar}
              </Accion>
            </>
          ) : (
            <Accion tono="principal" alPulsar={alSiguiente} foco>
              {datos.momento === "terminado"
                ? T.terminado.cerrar
                : T.vencido.cerrar}
            </Accion>
          )}
        </div>
      </div>
      <Paso texto={paso} tono={oscuro ? "oscuro" : "claro"} />
    </div>
  );
}
