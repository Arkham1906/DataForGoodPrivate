// Pantalla de Especialidades del panel en dos pestañas (2026-12-13, a pedido del usuario, «como en Usuarios»):
// «Especialidades del sistema» (/sistema/especialidades: las base y las creadas aquí) y «Especialidades propuestas»
// (/sistema/especialidades/propuestas: las que escribieron los usuarios). Cada pestaña lleva su número, con la búsqueda
// aplicada. Las dos leen el mismo catálogo (lib/usuarios/especialidades.ts) y lo dibujan con PantallaDeCatalogo.
// Server Component: exige la sesión raíz (cada página la pasa por aquí).

import Subtabs from "@/components/sistema/subtabs";
import PantallaDeCatalogo from "@/components/sistema/catalogo/PantallaDeCatalogo";
import type { OrigenDelCatalogo } from "@/lib/catalogos/catalogo-de-perfil";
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

export type VistaDeEspecialidades = "sistema" | "propuestas";

const VISTAS: Record<
  VistaDeEspecialidades,
  { href: string; etiqueta: string; pestana: string; origenes: OrigenDelCatalogo[]; subtitulo: string; ninguna: string }
> = {
  sistema: {
    href: "/sistema/especialidades",
    etiqueta: "Especialidades del sistema",
    pestana: "Del sistema",
    origenes: ["panel", "base"],
    subtitulo:
      "Las especialidades base de DataForGood y las que creaste aquí; las personas las eligen en «¿En qué te especializas?» al registrarse y en su cuenta. Puedes crear especialidades y editar o borrar las que no son base: al editar una, cambia también en los perfiles que la tienen; al borrarla, esos perfiles quedan sin especialidad. Con «Temáticas» eliges el grupo de cada especialidad: un supervisor solo recibe campañas nuevas de las temáticas marcadas. Sin grupo, no recibe campañas nuevas.",
    ninguna: "Todavía no hay especialidades del sistema.",
  },
  propuestas: {
    href: "/sistema/especialidades/propuestas",
    etiqueta: "Especialidades propuestas",
    pestana: "Propuestas",
    origenes: ["usuario"],
    subtitulo:
      "Las que escribieron las personas en «¿En qué te especializas?» al registrarse o en su cuenta. Ya se sugieren a todos desde que se guardaron. Puedes editarlas (cambia también en los perfiles que la tienen) o borrarlas (esos perfiles quedan sin especialidad), y con «Temáticas» elegir su grupo como en las del sistema.",
    ninguna: "Nadie ha propuesto una especialidad.",
  },
};

export default async function PantallaDeEspecialidades({ vista, q }: { vista: VistaDeEspecialidades; q: string }) {
  await exigirSesionRoot();
  const [especialidades, grupos, catalogo] = await Promise.all([
    especialidadesDelPanel.listarDelPanel(q),
    gruposDeEspecialidades(),
    tematicasParaAsignar(),
  ]);
  const actual = VISTAS[vista];
  const pestanas = (Object.values(VISTAS) as (typeof VISTAS)[VistaDeEspecialidades][]).map((v) => ({
    href: v.href,
    // Corta, como «Tablero» y «Listado» de Usuarios: a 390 px «Especialidades …» se partía a media palabra.
    etiqueta: v.pestana,
    cantidad: especialidades.filter((e) => v.origenes.includes(e.origen)).length,
  }));

  return (
    <PantallaDeCatalogo
      cabecera={<Subtabs etiquetaAria="Secciones de especialidades" pestanas={pestanas} apariencia="carpeta" />}
      tematicas={{ porElemento: grupos, catalogo, asignar: asignarTematicasAEspecialidad }}
      titulo={actual.etiqueta}
      subtitulo={actual.subtitulo}
      q={q}
      elementos={especialidades}
      soloOrigenes={actual.origenes}
      conAlta={vista === "sistema"}
      conCampanas={false}
      maximo={LARGO_MAXIMO_DE_ESPECIALIDAD}
      textos={{
        nuevo: "Nueva especialidad",
        placeholder: "Ej. Ingeniería agrícola",
        ayuda: "Se sugiere desde ya al registrarse y en la cuenta. Letras, espacios y . , - / ( ).",
        buscar: "Buscar especialidad",
        sustantivo: "especialidad",
        sinElDato: "sin especialidad",
        ninguna: actual.ninguna,
      }}
      acciones={{ crear: crearEspecialidadDelPanel, editar: editarEspecialidad, borrar: borrarEspecialidadDelPanel }}
    />
  );
}
