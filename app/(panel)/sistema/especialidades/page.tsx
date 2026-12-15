// Pantalla /sistema/especialidades (2026-10-26): catálogo de especialidades del perfil. Las 44 base
// (lib/perfil-opciones.ts) y las que escriben los usuarios en /bienvenida y /cuenta, que se sugieren
// a todos desde que se guardan. El SuperUsuario crea y edita o borra las que no son base: renombrar
// las cambia en los perfiles; borrar las quita de ellos. Las base no se tocan.
// Server Component. Acceso: sesión raíz. Datos: lib/usuarios/especialidades.ts. Búsqueda con ?q=.
// Acciones: lib/usuarios/acciones-especialidades.ts. Dibujo: components/sistema/catalogo.
// Del 2026-11-28 al 2026-12-05 fue una pestaña de Usuarios; desde el 2026-12-05 vuelve a ser opción del menú lateral
// (a pedido del usuario; la ruta no cambió). Cada especialidad lleva
// su grupo de temáticas ("Temáticas"), que decide qué campañas supervisa quien la tiene (lib/supervision/alcance-tematico.ts).
// Desde el 2026-12-13 (a pedido del usuario) en dos pestañas, como Usuarios: esta es «Especialidades del sistema»
// (base y creadas aquí) y /sistema/especialidades/propuestas, «Especialidades propuestas» (las que escribieron los
// usuarios). Lo común lo arma components/sistema/catalogo/PantallaDeEspecialidades.

import type { Metadata } from "next";

import PantallaDeEspecialidades, {
  type ParametrosDeEspecialidades,
} from "@/components/sistema/catalogo/PantallaDeEspecialidades";

export const metadata: Metadata = { title: "Especialidades del sistema" };
export const dynamic = "force-dynamic";

export default async function EspecialidadesPage({
  searchParams,
}: {
  searchParams: Promise<ParametrosDeEspecialidades>;
}) {
  return <PantallaDeEspecialidades vista="sistema" parametros={await searchParams} />;
}
