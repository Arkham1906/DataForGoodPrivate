"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CLASE_DE_BARRA_DE_PESTANAS, claseDePestana } from "@/components/ui/PestanasDeEstado";

export type EstadoDePestana = "todos" | "pendiente" | "aceptado" | "rechazado";

/** En revisión agrupa los estados pendiente y espera_final. */
export const PESTANAS_DE_ESTADO: {
  estado: EstadoDePestana;
  clave: string;
  titulo: string;
  descripcion: string;
  vacia: string;
}[] = [
  {
    estado: "todos",
    clave: "todos",
    titulo: "Todos mis aportes",
    descripcion: "Abre un aporte para ver su estado y sus detalles.",
    vacia: "Todavía no has enviado aportes.",
  },
  {
    estado: "pendiente",
    clave: "en-revision",
    titulo: "En revisión",
    descripcion: "Esperan la decisión de quien creó la campaña o de su revisor.",
    vacia: "No tienes aportes en revisión.",
  },
  {
    estado: "aceptado",
    clave: "aceptados",
    titulo: "Aceptados",
    descripcion: "Ya cuentan para la meta de su campaña.",
    vacia: "Todavía no tienes aportes aceptados.",
  },
  {
    estado: "rechazado",
    clave: "rechazados",
    titulo: "Rechazados",
    descripcion: "No se aceptaron. Abre cada uno para ver el motivo.",
    vacia: "No tienes aportes rechazados.",
  },
];

export const ENLACE_A_CALIFICACIONES = { href: "/mis-aportes/calificaciones", titulo: "Calificaciones" };

export function PestanasEnCalificaciones() {
  const barra = useRef<HTMLElement>(null);
  useEffect(() => {
    if (barra.current) barra.current.scrollLeft = barra.current.scrollWidth;
  }, []);

  return (
    <nav ref={barra} aria-label="Secciones de Mis aportes" className={CLASE_DE_BARRA_DE_PESTANAS}>
      {PESTANAS_DE_ESTADO.map((pestana) => (
        <Link
          key={pestana.clave}
          href={pestana.estado === "todos" ? "/mis-aportes" : `/mis-aportes?estado=${pestana.clave}`}
          className={claseDePestana(false)}
        >
          {pestana.titulo}
        </Link>
      ))}
      <Link href={ENLACE_A_CALIFICACIONES.href} aria-current="page" className={claseDePestana(true)}>
        {ENLACE_A_CALIFICACIONES.titulo}
      </Link>
    </nav>
  );
}
