"use client";

// El reto de hoy en pantalla (2026-12-04; patch 13): lo pide al servidor y deja correr el reloj sin volver a pedirlo cada
// segundo. El reloj de verdad es el de la base (RNF-GAM-12): cada respuesta trae los segundos que quedan y aquí solo se
// descuenta desde el momento en que llegó. Al llegar a cero se vuelve a pedir, y el servidor dice qué pasó.
// Se actualiza al cambiar de pantalla, al volver a la pestaña y con EVENTO_RETO / EVENTO_NOTIFICACIONES.

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BASE_PATH } from "@/lib/base-path";
import { EVENTO_NOTIFICACIONES } from "@/lib/notificaciones/tipos";
import { EVENTO_RETO, type RetoDeHoy } from "@/lib/gamificacion/reto-tipos";

export const RUTA_DEL_RETO = `${BASE_PATH}/api/progreso/reto`;

/** La tarjeta del reto avisa si está a la vista, para que el chip flotante no la tape. */
export const EVENTO_TARJETA_VISIBLE = "reto:tarjeta-visible";

export function useReto(inicial: RetoDeHoy | null = null) {
  // `recibidoEn`: cuándo llegó la respuesta, para descontar desde ahí los segundos que van pasando.
  const [{ reto, recibidoEn }, setRespuesta] = useState<{
    reto: RetoDeHoy | null;
    recibidoEn: number;
  }>({ reto: inicial, recibidoEn: 0 });
  const [ahora, setAhora] = useState(0);
  const pathname = usePathname();

  const recargar = useCallback(async () => {
    try {
      const respuesta = await fetch(RUTA_DEL_RETO, { cache: "no-store" });
      if (!respuesta.ok) return;
      const datos: RetoDeHoy = await respuesta.json();
      const llegada = Date.now();
      setAhora(llegada);
      setRespuesta({ reto: datos, recibidoEn: llegada });
    } catch {
      // Sin red se queda lo que había.
    }
  }, []);

  useEffect(() => {
    // Suscripción a lo que dice el servidor: el estado cambia después de la respuesta, no durante el efecto.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void recargar();
  }, [recargar, pathname]);

  useEffect(() => {
    const aviso = () => void recargar();
    const alVolver = () => {
      if (document.visibilityState === "visible") void recargar();
    };
    window.addEventListener(EVENTO_RETO, aviso);
    window.addEventListener(EVENTO_NOTIFICACIONES, aviso);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.removeEventListener(EVENTO_RETO, aviso);
      window.removeEventListener(EVENTO_NOTIFICACIONES, aviso);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [recargar]);

  const enCurso = reto?.estado === "en_curso";
  useEffect(() => {
    if (!enCurso) return;
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [enCurso]);

  const segundos =
    enCurso && reto?.segundosRestantes != null
      ? Math.max(
          0,
          reto.segundosRestantes - Math.floor((ahora - recibidoEn) / 1000),
        )
      : null;

  // El reloj llegó a cero: que el servidor diga qué pasó (una sola vez por respuesta).
  const pedido = useRef<number | null>(null);
  useEffect(() => {
    if (segundos === 0 && pedido.current !== recibidoEn) {
      pedido.current = recibidoEn;
      void recargar();
    }
  }, [segundos, recibidoEn, recargar]);

  return { reto, segundos, recargar };
}

/** Avisa a todo lo que muestre el reto que cambió. */
export function avisarCambioDelReto() {
  window.dispatchEvent(new Event(EVENTO_RETO));
}
