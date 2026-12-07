// Conteos de pendientes para el menú lateral y la barra superior de la zona de usuario.
// Usa la misma fuente que /pendientes y se actualiza con cada router.refresh.

import type { SessionUser } from "@/lib/session";
import { pendientesDelUsuario } from "@/lib/pendientes/del-usuario";
import { SECCIONES_DEL_USUARIO, type Pendiente } from "@/lib/pendientes/tipos";

export type ResumenDePendientes = {
  total: number;
  categorias: { clave: string; titulo: string; cantidad: number }[];
  /** `cantidad` (opcional, 2026-12-06): cuántas cosas abarca la tarea; la usa el panel del SuperUsuario («reportes»). */
  tareas: Pick<Pendiente, "clave" | "seccion" | "href" | "cantidad">[];
};

/** Cuenta los mismos renglones que aparecen en cada categoría de /pendientes. */
export async function contarPendientesParaUsuario(usuario: SessionUser): Promise<ResumenDePendientes> {
  try {
    const { pendientes } = await pendientesDelUsuario(usuario, { incluirSugerencia: false });
    const cantidades = new Map<string, number>();
    for (const { seccion } of pendientes) {
      cantidades.set(seccion, (cantidades.get(seccion) ?? 0) + 1);
    }
    const categorias = SECCIONES_DEL_USUARIO
      .map(({ clave, titulo }) => ({ clave, titulo, cantidad: cantidades.get(clave) ?? 0 }))
      .filter(({ cantidad }) => cantidad > 0);
    const tareas = pendientes.map(({ clave, seccion, href }) => ({ clave, seccion, href }));
    return { total: pendientes.length, categorias, tareas };
  } catch (error) {
    console.error("No se pudieron contar los pendientes del usuario", error);
    return { total: 0, categorias: [], tareas: [] };
  }
}
