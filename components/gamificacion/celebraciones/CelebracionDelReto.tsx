"use client";

// Ventanas del Reto del día en la cola de celebraciones (2026-12-04; lienzo «6. Reto del día» aprobado el mismo día).
// Momentos, un mismo armazón (hoja desde abajo en teléfono, ventana centrada desde sm). v2 del 2026-12-06 (lienzo «14»):
//   ventana: la primera vez que abre la app en el día: «¿Cuántas misiones logras en 6 horas?». «Empezar» arranca el reloj
//     (POST /api/progreso/reto); «Más tarde» solo cierra y el reto sigue en Inicio.
//   recompensa: completó 3 misiones; elige potenciador o protector (POST { accion: "recompensa", objeto }).
//   terminado: se acabó su tiempo con misiones: cuántas y cuándo sale el podio.
//   vencido: se acabó sin ninguna, sin culpa.
//   podio (patch 14): «Así quedó el podio» del reto de ayer, una vez, antes del reto de hoy.
//   corona (patch 15): lo mismo para el top 3, en su lugar: medallón de oro, plata o bronce y cuánto dura la corona.
// Cada una lleva a lo más un signo de exclamación (RNF-GAM-15).

import { useState } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { CelebracionDelReto as Datos, ResumenDelPodio } from "@/lib/gamificacion/reto-tipos";
import { textoDelValor } from "@/lib/gamificacion/tipos";
import {
  RUTA_DEL_RETO,
  avisarCambioDelReto,
} from "@/components/gamificacion/reto/useReto";
import Corona, { TRAZO_DE_CORONA } from "@/components/gamificacion/Corona";
import { Accion, Icono, Paso, TRAZOS, retraso } from "./piezas";
import PuntosDeRecompensa from "@/components/gamificacion/reto/PuntosDeRecompensa";
import { EVENTO_CELEBRACIONES } from "@/lib/gamificacion/celebraciones-tipos";
import { HORAS_DEL_RETO, MISIONES_PARA_RECOMPENSA, type ObjetoDelReto } from "@/lib/gamificacion/reto-tipos";

const T = TEXTOS.reto;

/** «Así quedó el podio»: las 3 primeras personas del reto de ayer y el lugar de quien mira. Sin EXP ni «cuánto falta». */
function PodioCerrado({ resumen, paso, alSiguiente, conCorona }: { resumen: ResumenDelPodio; paso: string | null; alSiguiente: () => void; conCorona: boolean }) {
  const P = T.podio.ventana;
  const lugar = resumen.yo?.lugar ?? 0;
  // Oro, plata y bronce para quien lleva la corona; el medallón del podio normal es el dorado de siempre.
  const MEDALLON = ["bg-warning-300 text-brand-950", "bg-system-300 text-system-900", "bg-error-200 text-error-900"];
  const medallon = conCorona ? MEDALLON[Math.min(Math.max(lugar, 1), 3) - 1] : MEDALLON[0];
  return (
    <div className="cel-ventana relative overflow-hidden">
      <div className="flex flex-col items-center gap-2.5 bg-brand-950 px-6 pb-6 pt-7 text-center text-white">
        <span
          aria-hidden="true"
          className={`cel-aparece flex h-20 w-20 items-center justify-center rounded-full ${medallon}`}
          style={retraso(120)}
          role={conCorona ? "img" : undefined}
          aria-label={conCorona ? P.corona.aria(lugar) : undefined}
        >
          <Icono trazo={conCorona ? TRAZO_DE_CORONA : TRAZOS.insignia} className="h-10 w-10" grosor={1.8} />
        </span>
        <p className="cel-linea text-sm font-bold text-warning-300" style={retraso(320)}>
          {P.antetitulo(T.podio.fecha(resumen.fecha))}
        </p>
        <h2 id="celebracion-titulo" className="cel-linea text-[28px] font-extrabold leading-[1.1] tracking-[-0.015em]" style={retraso(370)}>
          {conCorona ? P.corona.titulo(lugar) : P.titulo}
        </h2>
        {resumen.yo && (
          <p className="cel-linea text-[15px] text-brand-100" style={retraso(420)}>
            {conCorona ? P.corona.sub(textoDelValor("reto", resumen.yo.misiones), resumen.de) : P.lugar(resumen.yo.lugar, resumen.de)}
            {!conCorona && resumen.racha >= 2 && ` ${P.racha(resumen.racha)}`}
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
                {conCorona && <span className="ml-1.5 align-middle"><Corona className="size-3.5" /></span>}
                {f.esYo && <span className="ml-2 text-[11.5px] font-bold text-brand-700">{P.tu}</span>}
              </span>
              <span className="shrink-0 font-mono text-[13px] tabular-nums text-system-700">{textoDelValor("reto", f.misiones)}</span>
            </li>
          ))}
        </ol>
        {conCorona && <p className="text-[13.5px] text-system-700">{P.corona.texto(resumen.coronaHasta ?? "manana", T.podio.hora)}{resumen.racha >= 2 && ` ${P.racha(resumen.racha)}`}</p>}
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Accion tono="claro" href="/progreso/leaderboard?categoria=reto" alPulsar={alSiguiente}>
            {P.clasificacion}
          </Accion>
          <Accion tono="principal" alPulsar={alSiguiente} foco>
            {conCorona ? T.terminado.cerrar : P.hoy}
          </Accion>
        </div>
      </div>
      <Paso texto={paso} tono="oscuro" />
    </div>
  );
}

/**
 * «Completaste 3 misiones del reto»: elige potenciador o protector (v2). Lo que no cabe se ve deshabilitado con «Ya tienes el
 * máximo»; si ninguno cabe, se puede elegir igual y decide en la ventana «ya tienes el máximo». Sale hasta que elija.
 */
function ElegirRecompensa({ datos, paso, alSiguiente }: { datos: Datos; paso: string | null; alSiguiente: () => void }) {
  const R = T.recompensa;
  const opciones = datos.opciones ?? [
    { objeto: "potenciador" as const, cabe: true },
    { objeto: "protector" as const, cabe: true },
  ];
  const ningunoCabe = opciones.every((o) => !o.cabe);
  const [elegido, setElegido] = useState<ObjetoDelReto>((opciones.find((o) => o.cabe) ?? opciones[0]).objeto);
  const [enviando, setEnviando] = useState(false);

  const elegir = async () => {
    setEnviando(true);
    try {
      await fetch(RUTA_DEL_RETO, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "recompensa", objeto: elegido }),
      });
    } finally {
      avisarCambioDelReto();
      // Si no cupo, la ventana «ya tienes el máximo» llega con la siguiente carga de la cola.
      window.dispatchEvent(new Event(EVENTO_CELEBRACIONES));
      alSiguiente();
    }
  };

  return (
    <div className="cel-ventana relative overflow-hidden">
      <div className="flex flex-col items-center gap-2.5 bg-brand-950 px-6 pb-6 pt-7 text-center text-white">
        <span aria-hidden="true" className="cel-aparece flex h-20 w-20 items-center justify-center rounded-full bg-warning-300 text-brand-950" style={retraso(120)}>
          <Icono trazo={TRAZOS.palomita} className="h-10 w-10" grosor={1.8} />
        </span>
        <p className="cel-linea text-sm font-bold text-warning-300" style={retraso(320)}>{T.nombre}</p>
        <h2 id="celebracion-titulo" className="cel-linea text-[26px] font-extrabold leading-[1.1] tracking-[-0.015em]" style={retraso(370)}>
          {R.titulo(MISIONES_PARA_RECOMPENSA)}
        </h2>
        <p className="cel-linea text-[15px] text-brand-100" style={retraso(420)}>{R.texto}</p>
      </div>
      <div className="flex flex-col gap-3.5 px-6 pb-6 pt-5">
        <div role="radiogroup" aria-label={R.texto} className="grid grid-cols-2 gap-3">
          {opciones.map((o) => {
            const activo = elegido === o.objeto;
            const deshabilitado = !o.cabe && !ningunoCabe;
            return (
              <button
                key={o.objeto}
                type="button"
                role="radio"
                aria-checked={activo}
                disabled={deshabilitado}
                onClick={() => setElegido(o.objeto)}
                className={`rounded-xl p-3 text-left disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${activo ? "border-2 border-success-700" : "border border-system-300"}`}
              >
                <span className="block text-[14.5px] font-extrabold text-system-900">{R[o.objeto].titulo}</span>
                <span className="block text-[12.5px] text-system-600">{deshabilitado ? R.lleno : R[o.objeto].detalle}</span>
              </button>
            );
          })}
        </div>
        <div className="flex justify-end">
          <Accion tono="principal" alPulsar={() => void (enviando || elegir())} foco>
            {R.elegir(elegido)}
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
  if ((datos.momento === "podio" || datos.momento === "corona") && datos.podio) {
    return <PodioCerrado resumen={datos.podio} paso={paso} alSiguiente={alSiguiente} conCorona={datos.momento === "corona"} />;
  }
  if (datos.momento === "recompensa") {
    return <ElegirRecompensa datos={datos} paso={paso} alSiguiente={alSiguiente} />;
  }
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
        ? T.terminado.titulo(cumplidos)
        : T.vencido.titulo;
  const texto =
    datos.momento === "ventana"
      ? T.ayuda(HORAS_DEL_RETO)
      : datos.momento === "terminado"
        ? T.terminado.texto(T.podio.hora)
        : T.vencido.texto;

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
            <p className="text-[14px] text-system-700">{T.campanasSegunTusTematicas}</p>
            {datos.hasta && <p className="text-[14px] text-system-700">{T.hasta(datos.hasta)}</p>}
            <PuntosDeRecompensa cumplidos={0} />
          </>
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
