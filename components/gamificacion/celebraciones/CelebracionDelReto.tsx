"use client";

// Ventanas del Reto del día en la cola de celebraciones (2026-12-04; lienzo «6. Reto del día» aprobado el mismo día).
// Tres momentos, un mismo armazón (hoja desde abajo en teléfono, ventana centrada desde sm):
//   ventana: la primera vez que abre la app en el día. «Empezar» arranca el reloj (POST /api/progreso/reto); «Más tarde»
//     solo cierra y el reto sigue en Inicio.
//   terminado: «¡Terminaste el reto!» con lo que tardó y el potenciador (o el aviso de que ya tenía el máximo).
//   vencido: «Se acabó el tiempo», sin culpa y sin pérdidas.
// Cada una lleva a lo más un signo de exclamación (RNF-GAM-15): solo el título de «terminado».

import { useState } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { CelebracionDelReto as Datos } from "@/lib/gamificacion/reto-tipos";
import ListaDePasos from "@/components/gamificacion/reto/ListaDePasos";
import {
  RUTA_DEL_RETO,
  avisarCambioDelReto,
} from "@/components/gamificacion/reto/useReto";
import { Accion, Icono, Paso, TRAZOS, retraso } from "./piezas";

const T = TEXTOS.reto;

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
