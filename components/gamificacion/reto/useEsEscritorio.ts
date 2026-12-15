"use client";

// ¿La pantalla es de escritorio (md o más, 768 px)? (2026-12-15) Decide dónde se ve el reto en curso: en el menú lateral
// (RetoDelMenu) o en el contador flotante (ChipDelReto). Así solo uno de los dos pide el reto al servidor.

import { useSyncExternalStore } from "react";

const CONSULTA = "(min-width: 768px)";

function suscribir(aviso: () => void) {
  const lista = window.matchMedia(CONSULTA);
  lista.addEventListener("change", aviso);
  return () => lista.removeEventListener("change", aviso);
}

/** En el servidor se supone escritorio: ambos componentes arrancan sin datos, así que no hay diferencia visible. */
export function useEsEscritorio(): boolean {
  return useSyncExternalStore(suscribir, () => window.matchMedia(CONSULTA).matches, () => true);
}
