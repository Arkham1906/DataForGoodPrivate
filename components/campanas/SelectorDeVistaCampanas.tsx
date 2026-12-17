"use client";

import { useCallback, useState, useSyncExternalStore, type ReactNode } from "react";
import SelectorDeVista from "@/components/ui/SelectorDeVista";

const EVENTO_CAMBIO_VISTA = "dfg:selector-vista-campanas:cambio";
const vistasEnMemoria = new Map<string, boolean>();

function leerVistaGuardada(clave: string | undefined, inicial: boolean): boolean {
  if (!clave) return inicial;
  try {
    const guardada = window.localStorage.getItem(clave);
    if (guardada === "lista") return false;
    if (guardada === "cuadricula") return true;
  } catch {
    return vistasEnMemoria.get(clave) ?? inicial;
  }
  return vistasEnMemoria.get(clave) ?? inicial;
}

function suscribirVistaGuardada(clave: string | undefined, alCambiar: () => void): () => void {
  if (!clave) return () => {};
  const alCambiarDesdeOtraPestana = (evento: StorageEvent) => {
    if (evento.key === null || evento.key === clave) alCambiar();
  };
  window.addEventListener("storage", alCambiarDesdeOtraPestana);
  window.addEventListener(EVENTO_CAMBIO_VISTA, alCambiar);
  return () => {
    window.removeEventListener("storage", alCambiarDesdeOtraPestana);
    window.removeEventListener(EVENTO_CAMBIO_VISTA, alCambiar);
  };
}

function guardarVista(clave: string | undefined, vistaCuadricula: boolean): void {
  if (!clave) return;
  vistasEnMemoria.set(clave, vistaCuadricula);
  try {
    window.localStorage.setItem(clave, vistaCuadricula ? "cuadricula" : "lista");
  } catch {
    // La preferencia queda en memoria si el navegador bloquea localStorage.
  }
  window.dispatchEvent(new Event(EVENTO_CAMBIO_VISTA));
}

export default function SelectorDeVistaCampanas({
  children,
  toolbar,
  orden,
  afterToolbar,
  renderChildren,
  persistKey,
  vistaInicial = "cuadricula",
  uniformListRows = false,
  enBarra = false,
}: {
  children?: ReactNode;
  toolbar: ReactNode;
  orden?: ReactNode;
  afterToolbar?: ReactNode;
  renderChildren?: (vistaCuadricula: boolean) => ReactNode;
  persistKey?: string;
  vistaInicial?: "lista" | "cuadricula";
  uniformListRows?: boolean;
  enBarra?: boolean;
}) {
  const inicial = vistaInicial === "cuadricula";
  const [vistaLocal, setVistaLocal] = useState(inicial);
  const suscribir = useCallback(
    (alCambiar: () => void) => suscribirVistaGuardada(persistKey, alCambiar),
    [persistKey]
  );
  const leer = useCallback(() => leerVistaGuardada(persistKey, inicial), [persistKey, inicial]);
  const vistaGuardada = useSyncExternalStore(suscribir, leer, () => inicial);
  const vistaCuadricula = persistKey ? vistaGuardada : vistaLocal;

  function cambiarVista(vista: boolean) {
    if (persistKey) guardarVista(persistKey, vista);
    else setVistaLocal(vista);
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">{toolbar}</div>
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
        {orden}
        <SelectorDeVista cuadricula={vistaCuadricula} onCambiar={cambiarVista} etiqueta="Cambiar vista de campañas" enBarra={enBarra} />
        </div>
      </div>
      {afterToolbar}
      <div data-vista={vistaCuadricula ? "cuadricula" : "lista"} className={`group ${vistaCuadricula ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" : uniformListRows ? "grid grid-cols-1 auto-rows-fr gap-3" : "flex flex-col gap-3"}`}>
        {renderChildren ? renderChildren(vistaCuadricula) : children}
      </div>
    </div>
  );
}
