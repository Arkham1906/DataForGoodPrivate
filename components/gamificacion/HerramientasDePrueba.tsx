"use client";

// Botones de prueba de las misiones (2026-12-04). Solo aparecen con PRUEBAS_DE_GAMIFICACION=1 (los pone la página de
// Misiones; la API se apaga sola sin esa variable). No son parte del producto: quitar antes de publicar a las personas.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BASE_PATH } from "@/lib/base-path";
import { EVENTO_NOTIFICACIONES } from "@/lib/notificaciones/tipos";
import type { AccionDePrueba } from "@/lib/gamificacion/pruebas";
import { EVENTO_RETO } from "@/lib/gamificacion/reto-tipos";

const ACCIONES: { accion: AccionDePrueba; texto: string }[] = [
  { accion: "reiniciar", texto: "Reiniciar misiones de hoy y de la semana" },
  { accion: "sorpresa", texto: "Poner una sorpresa al azar" },
  { accion: "quitarSorpresas", texto: "Borrar sorpresas y sus objetos" },
  { accion: "retoReiniciar", texto: "Reto del día: borrar el de hoy" },
  { accion: "retoPaso", texto: "Reto del día: cumplir el siguiente paso" },
  { accion: "retoVencer", texto: "Reto del día: acabar el reloj" },
  { accion: "retoConfirmar", texto: "Reto del día: dar por aceptados sus aportes" },
  { accion: "retoRechazar", texto: "Reto del día: dar un aporte por rechazado" },
  { accion: "retoCerrarPodio", texto: "Reto del día: cerrar ya el podio de hoy" },
];

export default function HerramientasDePrueba() {
  const router = useRouter();
  const [ocupado, setOcupado] = useState<AccionDePrueba | null>(null);
  const [mensaje, setMensaje] = useState("");

  async function ejecutar(accion: AccionDePrueba) {
    setOcupado(accion);
    setMensaje("");
    try {
      const respuesta = await fetch(`${BASE_PATH}/api/progreso/pruebas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion }),
      });
      const datos = (await respuesta.json().catch(() => ({}))) as { mensaje?: string; error?: string };
      setMensaje(datos.mensaje ?? datos.error ?? "Sin respuesta");
      router.refresh();
      // Lo mismo que un aviso en vivo: las celebraciones pendientes salen sin recargar.
      window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES));
      window.dispatchEvent(new Event(EVENTO_RETO));
    } catch {
      setMensaje("No se pudo ejecutar la prueba.");
    } finally {
      setOcupado(null);
    }
  }

  return (
    <section aria-label="Herramientas de prueba" className="rounded-lg border-2 border-dashed border-system-300 p-4">
      <p className="text-[13px] font-bold text-system-700">Herramientas de prueba (solo en este entorno)</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {ACCIONES.map(({ accion, texto }) => (
          <button
            key={accion}
            type="button"
            disabled={ocupado !== null}
            onClick={() => void ejecutar(accion)}
            className="min-h-11 rounded-pill border border-system-300 bg-white px-4 text-[13px] font-bold text-system-900 hover:bg-system-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            {ocupado === accion ? "Ejecutando…" : texto}
          </button>
        ))}
      </div>
      <p role="status" className="mt-2 text-[12.5px] text-system-600">
        {mensaje}
      </p>
    </section>
  );
}
