// Pendientes del SuperUsuario para el recuadro azul del menú lateral del panel y el número del botón "Pendientes" de la barra superior.
// Salen de lib/pendientes/del-panel.ts, la misma fuente de la pantalla /sistema/pendientes (2026-11-24).
// Desde el 2026-12-06 (a pedido del usuario: "ya muestra muchas veces que está pendiente"), el recuadro tiene el estilo
// del de la zona de usuario (components/layout/SidebarNav): un renglón por sección con pendientes, «N pendientes en
// moderación», que lleva a su sección de /sistema/pendientes, o «Sin pendientes». Sin las etiquetas rojas «Urgente»: el
// rojo queda en los números del menú y, el mismo día, en las marcas de lo pendiente dentro de cada sección (`tareas`).
// Historia: del 2026-12-01 al 2026-12-06, solo los urgentes por sección («Urgente Tickets: 2») y «Ver todos (N)»; del
// 2026-11-24 al 2026-12-01, los 3 pendientes más urgentes uno por uno; del 2026-11-10 al 2026-11-24, un renglón por tipo
// de pendiente; antes, una frase fija.

import { pendientesDelPanel } from "@/lib/pendientes/del-panel";
import { SECCIONES_DEL_PANEL, type Pendiente } from "@/lib/pendientes/tipos";
import type { ResumenDePendientes } from "@/lib/usuarios/aviso-del-menu";

export type CategoriaDelPanel = { clave: string; titulo: string; cantidad: number };
/** Cada pendiente (clave, sección, enlace y cuántas cosas abarca): las marcas rojas dentro del panel (2026-12-06). */
export type TareasDelPanel = ResumenDePendientes["tareas"];

/** Nombre corto de cada sección para el recuadro (el largo está en SECCIONES_DEL_PANEL). */
const NOMBRE_EN_EL_MENU: Record<string, string> = {
  tickets: "Reportes de supervisores",
  supervision: "Supervisión",
  moderacion: "Moderación",
  catalogo: "Temáticas y organizaciones",
};

/** Las secciones con al menos un pendiente, en el orden de SECCIONES_DEL_PANEL. */
export function categoriasDelPanel(pendientes: Pendiente[]): CategoriaDelPanel[] {
  return SECCIONES_DEL_PANEL.map((s) => ({
    clave: s.clave,
    titulo: NOMBRE_EN_EL_MENU[s.clave] ?? s.titulo,
    cantidad: pendientes.filter((p) => p.seccion === s.clave).length,
  })).filter(({ cantidad }) => cantidad > 0);
}

/**
 * Nunca lanza: si algo falla, sin categorías, sin tareas y 0. `tareas` alimenta ProveedorDePendientes en el layout del
 * panel: el número de cada opción del menú y las marcas rojas de pestañas, tarjetas y renglones salen de ahí, así que
 * siempre cuadran con /sistema/pendientes.
 */
export async function pendientesDelMenuParaRoot(): Promise<{ categorias: CategoriaDelPanel[]; tareas: TareasDelPanel; total: number }> {
  try {
    const pendientes = await pendientesDelPanel();
    return {
      categorias: categoriasDelPanel(pendientes),
      tareas: pendientes.map(({ clave, seccion, href, cantidad }) => ({ clave, seccion, href, cantidad })),
      total: pendientes.length,
    };
  } catch (error) {
    console.error("No se pudieron contar los pendientes del menú del panel", error);
    return { categorias: [], tareas: [], total: 0 };
  }
}
