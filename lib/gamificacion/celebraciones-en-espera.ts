// Celebraciones en espera (2026-12-06; lienzo «11. Celebraciones en espera», aprobado). Sin imports de servidor.
//
// Pantallas de concentración: las que llevan `data-pantalla-de-concentracion` (aportar, crear campaña, revisar un
// aporte). Mientras se está en una, la cola de celebraciones (components/gamificacion/celebraciones/Celebraciones.tsx)
// no se muestra: se guarda y la barra superior enseña el chip «🎉 N celebraciones» (components/layout/
// ChipDeCelebraciones.tsx). Salen al pulsar el chip (liberarCelebraciones) o al salir de la pantalla.
// Este módulo es el puente entre los dos: un almacén mínimo para useSyncExternalStore.
//
// La racha es la única celebración que solo vive en el navegador (llega con POST /api/aportes): se guarda en
// localStorage hasta que termina el día en Tepic, para no perderla si se cierra la pestaña mientras espera.

import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import type { CambioDeRacha } from "./celebraciones-tipos";

export const ATRIBUTO_DE_CONCENTRACION = "data-pantalla-de-concentracion";

export type CelebracionesEnEspera = {
  /** Pasos guardados; 0 = sin chip. */
  cantidad: number;
  /** Qué esperan, para la etiqueta del chip: «racha», «Reto del día»… sin repetir. */
  nombres: string[];
};

const SIN_ESPERA: CelebracionesEnEspera = { cantidad: 0, nombres: [] };
let estado = SIN_ESPERA;
let liberadas = false;
const oyentes = new Set<() => void>();

function avisar() {
  oyentes.forEach((oyente) => oyente());
}

export function suscribirEspera(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export function leerEspera(): CelebracionesEnEspera {
  return estado;
}

export function leerEsperaEnServidor(): CelebracionesEnEspera {
  return SIN_ESPERA;
}

/** La cola publica lo que tiene guardado; solo avisa si cambió. */
export function publicarEspera(siguiente: CelebracionesEnEspera): void {
  if (siguiente.cantidad === estado.cantidad && siguiente.nombres.join() === estado.nombres.join()) return;
  estado = siguiente.cantidad === 0 ? SIN_ESPERA : siguiente;
  avisar();
}

/** ¿Hay una pantalla de concentración y la persona no ha pedido ver las celebraciones? */
export function esperaPorConcentracion(): boolean {
  return !liberadas && document.querySelector(`[${ATRIBUTO_DE_CONCENTRACION}]`) !== null;
}

/** El chip: muestra la cola aunque siga en la pantalla de concentración. */
export function liberarCelebraciones(): void {
  liberadas = true;
  avisar();
}

/** Al terminar la cola: lo que llegue después vuelve a esperar. */
export function reiniciarLiberacion(): void {
  if (!liberadas) return;
  liberadas = false;
  avisar();
}

// --- Racha guardada ---

const LLAVE_DE_RACHA = "dfg:racha-por-celebrar";

type RachaGuardada = { usuario: string; fecha: string; racha: CambioDeRacha };

export function guardarRacha(usuario: string, racha: CambioDeRacha): void {
  try {
    const valor: RachaGuardada = { usuario, fecha: hoyEnTepic(), racha };
    window.localStorage.setItem(LLAVE_DE_RACHA, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento (modo privado, cuota): la racha sigue en la cola de esta pestaña.
  }
}

/** La racha guardada de esta persona y de hoy; la de otro día u otra cuenta se descarta. */
export function rachaGuardada(usuario: string): CambioDeRacha | null {
  try {
    const crudo = window.localStorage.getItem(LLAVE_DE_RACHA);
    if (!crudo) return null;
    const valor = JSON.parse(crudo) as RachaGuardada;
    if (valor.usuario !== usuario || valor.fecha !== hoyEnTepic()) {
      window.localStorage.removeItem(LLAVE_DE_RACHA);
      return null;
    }
    return valor.racha;
  } catch {
    return null;
  }
}

export function olvidarRacha(): void {
  try {
    window.localStorage.removeItem(LLAVE_DE_RACHA);
  } catch {
    // Nada que hacer.
  }
}
