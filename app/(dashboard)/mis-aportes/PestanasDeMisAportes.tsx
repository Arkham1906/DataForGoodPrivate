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

export const ENLACE_A_CALIFICACIONES = { href: "/mis-aportes?estado=mapa", titulo: "Mapa de aportes" };
