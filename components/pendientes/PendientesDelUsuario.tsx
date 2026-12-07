"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ResumenDePendientes } from "@/lib/usuarios/aviso-del-menu";
import MarcaDePendientes from "./MarcaDePendientes";

const PendientesDelUsuario = createContext<ResumenDePendientes["tareas"]>([]);

export function ProveedorDePendientes({ tareas, children }: { tareas: ResumenDePendientes["tareas"]; children: ReactNode }) {
  return <PendientesDelUsuario.Provider value={tareas}>{children}</PendientesDelUsuario.Provider>;
}

export type SeleccionDePendientes = { claves?: readonly string[]; excluirClaves?: readonly string[]; seccion?: string | readonly string[]; ruta?: string };

export function useCantidadDePendientes({ claves, excluirClaves, seccion, ruta }: SeleccionDePendientes): number {
  const tareas = useContext(PendientesDelUsuario);
  const secciones = typeof seccion === "string" ? [seccion] : seccion;
  return tareas.filter((tarea) =>
    (claves == null || claves.includes(tarea.clave)) &&
    !excluirClaves?.includes(tarea.clave) &&
    (secciones == null || secciones.includes(tarea.seccion)) &&
    (ruta == null || ruta === tarea.href),
  ).length;
}

export function MarcaDelUsuario({ className, ...seleccion }: SeleccionDePendientes & { className?: string }) {
  const cantidad = useCantidadDePendientes(seleccion);
  return <MarcaDePendientes cantidad={cantidad} className={className} />;
}
