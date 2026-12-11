"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ResumenDePendientes } from "@/lib/usuarios/aviso-del-menu";
import MarcaDePendientes from "./MarcaDePendientes";

const PendientesDelUsuario = createContext<ResumenDePendientes["tareas"]>([]);

export function ProveedorDePendientes({ tareas, children }: { tareas: ResumenDePendientes["tareas"]; children: ReactNode }) {
  return <PendientesDelUsuario.Provider value={tareas}>{children}</PendientesDelUsuario.Provider>;
}

export type SeleccionDePendientes = {
  claves?: readonly string[];
  prefijosDeClave?: readonly string[];
  excluirClaves?: readonly string[];
  seccion?: string | readonly string[];
  ruta?: string;
};

/** Las tareas del proveedor más cercano: las de la persona o, en el panel, las del SuperUsuario (2026-12-06). */
export function useTareasDePendientes(): ResumenDePendientes["tareas"] {
  return useContext(PendientesDelUsuario);
}

/** Cuántas cosas pendientes coinciden; una tarea con `cantidad` (los reportes del panel) cuenta por ese número. */
export function useCantidadDePendientes({ claves, prefijosDeClave, excluirClaves, seccion, ruta }: SeleccionDePendientes): number {
  const tareas = useContext(PendientesDelUsuario);
  const secciones = typeof seccion === "string" ? [seccion] : seccion;
  return tareas
    .filter((tarea) =>
      (claves == null || claves.includes(tarea.clave)) &&
      (prefijosDeClave == null || prefijosDeClave.some((prefijo) => tarea.clave.startsWith(prefijo))) &&
      !excluirClaves?.includes(tarea.clave) &&
      (secciones == null || secciones.includes(tarea.seccion)) &&
      (ruta == null || ruta === tarea.href),
    )
    .reduce((total, tarea) => total + (tarea.cantidad ?? 1), 0);
}

export function MarcaDelUsuario({ className, enEsquina, ...seleccion }: SeleccionDePendientes & { className?: string; enEsquina?: boolean }) {
  const cantidad = useCantidadDePendientes(seleccion);
  return <MarcaDePendientes cantidad={cantidad} enEsquina={enEsquina} className={className} />;
}
