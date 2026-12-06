// Pantalla /sistema/especialidades (2026-10-26): catálogo de especialidades del perfil. Las 44 base
// (lib/perfil-opciones.ts) y las que escriben los usuarios en /bienvenida y /cuenta, que se sugieren
// a todos desde que se guardan. El SuperUsuario crea y edita o borra las que no son base: renombrar
// las cambia en los perfiles; borrar las quita de ellos. Las base no se tocan.
// Server Component. Acceso: sesión raíz. Datos: lib/usuarios/especialidades.ts. Búsqueda con ?q=.
// Acciones: lib/usuarios/acciones-especialidades.ts. Dibujo: components/sistema/catalogo.
// Del 2026-11-28 al 2026-12-05 fue una pestaña de Usuarios; desde el 2026-12-05 vuelve a ser opción del menú lateral
// (a pedido del usuario; la ruta no cambió). Cada especialidad lleva
// su grupo de temáticas ("Temáticas"), que decide qué campañas supervisa quien la tiene (lib/supervision/alcance-tematico.ts).

import type { Metadata } from "next";

import PantallaDeCatalogo from "@/components/sistema/catalogo/PantallaDeCatalogo";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { LARGO_MAXIMO_DE_ESPECIALIDAD } from "@/lib/perfil-opciones";
import { especialidadesDelPanel } from "@/lib/usuarios/especialidades";
import { gruposDeEspecialidades, tematicasParaAsignar } from "@/lib/usuarios/especialidad-tematicas";
import {
  asignarTematicasAEspecialidad,
  borrarEspecialidadDelPanel,
  crearEspecialidadDelPanel,
  editarEspecialidad,
} from "@/lib/usuarios/acciones-especialidades";

export const metadata: Metadata = { title: "Especialidades" };
export const dynamic = "force-dynamic";

export default async function EspecialidadesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await exigirSesionRoot();
  const { q = "" } = await searchParams;
  const [especialidades, grupos, catalogo] = await Promise.all([
    especialidadesDelPanel.listarDelPanel(q),
    gruposDeEspecialidades(),
    tematicasParaAsignar(),
  ]);

  return (
    <PantallaDeCatalogo
      tematicas={{ porElemento: grupos, catalogo, asignar: asignarTematicasAEspecialidad }}
      titulo="Especialidades"
      subtitulo="Lo que las personas eligen o escriben en «¿En qué te especializas?» al registrarse y en su cuenta. Las que escriben se sugieren a todos desde que se guardan. Puedes crear especialidades y editar o borrar las que no son base: al editar una, cambia también en los perfiles que la tienen; al borrarla, esos perfiles quedan sin especialidad. Con «Temáticas» eliges el grupo de cada especialidad: un supervisor solo recibe campañas nuevas de las temáticas marcadas. Sin grupo, no recibe campañas nuevas."
      q={q}
      elementos={especialidades}
      conCampanas={false}
      maximo={LARGO_MAXIMO_DE_ESPECIALIDAD}
      textos={{
        nuevo: "Nueva especialidad",
        placeholder: "Ej. Ingeniería agrícola",
        ayuda: "Se sugiere desde ya al registrarse y en la cuenta. Letras, espacios y . , - / ( ).",
        buscar: "Buscar especialidad",
        sustantivo: "especialidad",
        sinElDato: "sin especialidad",
        ninguna: "Todavía no hay especialidades.",
      }}
      acciones={{ crear: crearEspecialidadDelPanel, editar: editarEspecialidad, borrar: borrarEspecialidadDelPanel }}
    />
  );
}
