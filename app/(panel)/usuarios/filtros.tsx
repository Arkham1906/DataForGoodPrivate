"use client";

import FiltrosEnLaUrl, { type ListaDeFiltro } from "@/components/sistema/FiltrosEnLaUrl";

const SIN_DATO = "__ninguna";
type Opciones = { opciones: { nombre: string; total: number }[]; sinDato: number };

const ROLES = [
  { valor: "usuario", etiqueta: "Usuario común" },
  { valor: "supervisor", etiqueta: "Supervisor" },
  { valor: "revisor", etiqueta: "Revisor de aportes" },
];
const ROLES_ANTERIORES = [
  { valor: "sin_creador", etiqueta: "Sin rol de creador" },
  { valor: "sin_aportador", etiqueta: "Sin rol de aportador" },
];
const ESTADOS = [
  { valor: "ACTIVA", etiqueta: "Activo" },
  { valor: "CON_STRIKES", etiqueta: "Con avisos" },
  { valor: "SUSPENDIDA", etiqueta: "Suspendida" },
  { valor: "BANEADA", etiqueta: "Baneada" },
];

/** Conserva enlaces antiguos y valores sin cuentas; el servidor compara sin mayúsculas. */
function opcionesDeTexto(datos: Opciones, valor: string, sinDato: string) {
  const coincide = (nombre: string) => nombre.toLowerCase() === valor.toLowerCase();
  return [
    ...(datos.sinDato > 0 || valor === SIN_DATO
      ? [{ valor: SIN_DATO, etiqueta: `${sinDato} (${datos.sinDato})` }] : []),
    ...datos.opciones.map((opcion) => ({
      valor: valor && coincide(opcion.nombre) ? valor : opcion.nombre,
      etiqueta: `${opcion.nombre} (${opcion.total})`,
    })),
    ...(valor && valor !== SIN_DATO && !datos.opciones.some((opcion) => coincide(opcion.nombre))
      ? [{ valor, etiqueta: `${valor} (0)` }] : []),
  ];
}

export default function Filtros({ rol, organizacion, organizaciones, especialidad, especialidades }: {
  q: string;
  rol: string;
  estado: string;
  organizacion: string;
  organizaciones: Opciones;
  especialidad: string;
  especialidades: Opciones;
}) {
  const listas: ListaDeFiltro[] = [
    {
      clave: "rol", etiqueta: "Filtrar por rol", todas: "Rol: todos",
      opciones: [...ROLES, ...ROLES_ANTERIORES.filter((opcion) => opcion.valor === rol)],
    },
    { clave: "estado", etiqueta: "Filtrar por estado", todas: "Estado: todos", opciones: ESTADOS },
    {
      clave: "organizacion", etiqueta: "Filtrar por organización", todas: "Organización: todas",
      opciones: opcionesDeTexto(organizaciones, organizacion, "Sin organización"),
    },
    {
      clave: "especialidad", etiqueta: "Filtrar por especialidad", todas: "Especialidad: todas",
      opciones: opcionesDeTexto(especialidades, especialidad, "Sin especialidad"),
    },
  ];

  return <FiltrosEnLaUrl
    busqueda={{ etiqueta: "Buscar usuarios", placeholder: "Buscar por correo, nombre o ID" }}
    listas={listas}
    tituloPanelMovil="Filtros de usuarios"
  />;
}
