"use client";

// Panel flotante de pruebas de la gamificación (2026-12-05, a pedido del responsable). Sustituye a los botones que había
// al final de Misiones. Solo existe con PRUEBAS_DE_GAMIFICACION=1 (lo monta ShellDeUsuario; la API responde 404 sin la
// variable). No es parte del producto: no definir la variable en producción. Actúa solo sobre la cuenta con la sesión.
// Botón «Pruebas» abajo a la izquierda; abre un panel con secciones. Tras cada acción se refresca la pantalla y se piden
// las celebraciones pendientes, así que salen sin recargar. «Atajo»: fuerza el resultado sin cumplir los requisitos.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BASE_PATH } from "@/lib/base-path";
import { EVENTO_NOTIFICACIONES } from "@/lib/notificaciones/tipos";
import { EVENTO_CELEBRAR_RACHA, type CambioDeRacha } from "@/lib/gamificacion/celebraciones-tipos";
import { EVENTO_RETO } from "@/lib/gamificacion/reto-tipos";
import type { AccionDePrueba } from "@/lib/gamificacion/pruebas";

type Boton = { accion: AccionDePrueba; texto: string; atajo?: boolean };

const SECCIONES: { titulo: string; botones: Boton[] }[] = [
  {
    titulo: "Rango y avatar",
    botones: [
      { accion: "rangoSubir", texto: "Subir un rango", atajo: true },
      { accion: "avatarEtapa", texto: "Siguiente etapa del avatar", atajo: true },
      { accion: "rangoReiniciar", texto: "Volver al rango 1" },
      { accion: "objetosTodos", texto: "Desbloquear todos los objetos (con los de rol)" },
      { accion: "objetosQuitar", texto: "Quitar objetos" },
    ],
  },
  { titulo: "EXP", botones: [{ accion: "expSumar", texto: "Sumar 100 EXP" }] },
  {
    titulo: "Potenciador y protector",
    botones: [
      { accion: "potenciadorGanar", texto: "Ganar potenciador (reto)" },
      { accion: "potenciadorGuardar", texto: "Ganar potenciador guardado" },
      { accion: "potenciadorTerminar", texto: "Terminar el activo" },
      { accion: "protectorGanar", texto: "Ganar protector (reto)" },
      { accion: "protectorGastar", texto: "Gastar protector", atajo: true },
    ],
  },
  { titulo: "Racha", botones: [{ accion: "rachaMasUno", texto: "Racha +1 día" }] },
  {
    titulo: "Semana de bienvenida",
    botones: [
      { accion: "bienvenidaEmpezar", texto: "Empezarla ahora" },
      { accion: "bienvenidaTerminar", texto: "Terminarla" },
      { accion: "bienvenidaCelebracion", texto: "Volver a ver su celebración" },
      { accion: "primerosPasos", texto: "Dar Primeros Pasos", atajo: true },
    ],
  },
  {
    titulo: "Retos semanales",
    botones: [
      { accion: "semanalesCompletar", texto: "Completar los de la semana (dragón)", atajo: true },
      { accion: "reiniciar", texto: "Reiniciar los de hoy y la semana" },
      { accion: "sorpresa", texto: "Poner un reto sorpresa" },
      { accion: "quitarSorpresas", texto: "Borrar retos sorpresa" },
    ],
  },
  {
    titulo: "Retos diarios",
    botones: [
      { accion: "retoReiniciar", texto: "Borrar mi reto de hoy" },
      { accion: "retoPaso", texto: "Cumplir un reto diario" },
      { accion: "retoVencer", texto: "Acabar el reloj" },
      { accion: "retoConfirmar", texto: "Dar por confirmado" },
      { accion: "retoCerrarPodio", texto: "Cerrar el podio" },
    ],
  },
];

const BOTON =
  "min-h-9 rounded-pill border border-system-300 bg-white px-3 text-12 font-bold text-system-900 hover:bg-system-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

export default function PanelDePruebas({ medallas }: { medallas: { clave: string; nombre: string }[] }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState<AccionDePrueba | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [medalla, setMedalla] = useState(medallas[0]?.clave ?? "");
  const [confirmarReset, setConfirmarReset] = useState(false);

  async function ejecutar(accion: AccionDePrueba) {
    setOcupado(accion);
    setMensaje("");
    try {
      const respuesta = await fetch(`${BASE_PATH}/api/progreso/pruebas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion, medalla }),
      });
      const datos = (await respuesta.json().catch(() => ({}))) as { mensaje?: string; error?: string; racha?: CambioDeRacha | null };
      setMensaje(datos.mensaje ?? datos.error ?? "Sin respuesta");
      router.refresh();
      // Lo mismo que un aviso en vivo: las celebraciones pendientes salen sin recargar.
      if (datos.racha) window.dispatchEvent(new CustomEvent(EVENTO_CELEBRAR_RACHA, { detail: datos.racha }));
      window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES));
      window.dispatchEvent(new Event(EVENTO_RETO));
    } catch {
      setMensaje("No se pudo ejecutar la prueba.");
    } finally {
      setOcupado(null);
    }
  }

  const boton = ({ accion, texto, atajo }: Boton) => (
    <button key={accion} type="button" disabled={ocupado !== null} onClick={() => void ejecutar(accion)} className={BOTON}>
      {ocupado === accion ? "Ejecutando…" : texto}
      {atajo && <span className="ml-1 text-11 font-extrabold uppercase text-warning-700">atajo</span>}
    </button>
  );

  return (
    // left-20: deja libre el indicador de Next.js en desarrollo (abajo a la izquierda).
    <div className="fixed bottom-4 left-20 z-40 flex flex-col items-start gap-2 max-md:bottom-20 max-md:left-4">
      {abierto && (
        <section
          id="panel-de-pruebas"
          aria-label="Panel de pruebas"
          className="max-h-[70dvh] w-[340px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border-2 border-dashed border-system-400 bg-white p-4 shadow-xl"
        >
          <p className="text-13 font-extrabold text-system-900">Pruebas de gamificación</p>
          <p className="text-11 text-system-600">Solo en este entorno y solo sobre tu cuenta.</p>
          <p role="status" className="mt-2 min-h-[1.25rem] rounded-md bg-system-50 px-2 py-1 text-12 text-system-800">
            {mensaje}
          </p>
          {SECCIONES.map((s) => (
            <div key={s.titulo} className="mt-3">
              <p className="mb-1.5 text-11 font-extrabold uppercase tracking-wide text-system-500">{s.titulo}</p>
              <div className="flex flex-wrap gap-1.5">{s.botones.map(boton)}</div>
            </div>
          ))}
          <div className="mt-3">
            <p className="mb-1.5 text-11 font-extrabold uppercase tracking-wide text-system-500">Medallas</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="sr-only" htmlFor="prueba-medalla">
                Medalla
              </label>
              <select
                id="prueba-medalla"
                value={medalla}
                onChange={(e) => setMedalla(e.target.value)}
                className="min-h-9 max-w-[170px] rounded-md border border-system-300 bg-white px-2 text-12"
              >
                {medallas.map((m) => (
                  <option key={m.clave} value={m.clave}>
                    {m.nombre}
                  </option>
                ))}
              </select>
              {boton({ accion: "medallaSubir", texto: "Subir un nivel", atajo: true })}
            </div>
          </div>
          <div className="mt-4 border-t border-system-200 pt-3">
            {confirmarReset ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-12 font-bold text-error-700">¿Borrar todo tu progreso de gamificación?</span>
                <button
                  type="button"
                  disabled={ocupado !== null}
                  onClick={() => {
                    setConfirmarReset(false);
                    void ejecutar("restablecer");
                  }}
                  className={`${BOTON} border-error-300 text-error-700`}
                >
                  Sí, restablecer
                </button>
                <button type="button" onClick={() => setConfirmarReset(false)} className={BOTON}>
                  No
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmarReset(true)} className={`${BOTON} border-error-300 text-error-700`}>
                Restablecer todo el progreso
              </button>
            )}
          </div>
        </section>
      )}
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls="panel-de-pruebas"
        onClick={() => setAbierto((a) => !a)}
        className="rounded-pill border-2 border-dashed border-system-500 bg-white px-4 py-2 text-13 font-extrabold text-system-800 shadow-md hover:bg-system-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        {abierto ? "Cerrar pruebas" : "Pruebas"}
      </button>
    </div>
  );
}
