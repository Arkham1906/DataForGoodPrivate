// Pantalla de Especialidades del panel en dos pestañas (2026-12-13, a pedido del usuario, «como en Usuarios»):
// «Especialidades del sistema» (/sistema/especialidades: las base y las creadas aquí) y «Especialidades propuestas»
// (/sistema/especialidades/propuestas: las que escribieron los usuarios). Cada pestaña lleva su número, con la búsqueda
// aplicada. Las dos leen el mismo catálogo (lib/usuarios/especialidades.ts) y lo dibujan con PantallaDeCatalogo.
// Server Component: exige la sesión raíz (cada página la pasa por aquí).
// Filtros (2026-12-14, a pedido del usuario: «agrega filtros a especialidades»), como en organizaciones y supervisores:
// ?origen= (solo en «Del sistema»: base o creada aquí), ?uso= (con o sin personas, con o sin supervisores activos) y
// ?tematicas= (con o sin grupo, sin grupo pero con supervisores —que no reciben campañas nuevas— o el id de una
// temática del grupo), y ?orden= con el «Ordenar por» de siempre. Se aplican aquí sobre la lista ya leída; los números
// de las pestañas solo cuentan la búsqueda. Supervisores por especialidad: alcancesDeSupervisores()
// (lib/supervision/alcance-tematico.ts: con el rol, correo verificado, sin baja ni sanción que bloquee).

import Subtabs from "@/components/sistema/subtabs";
import PantallaDeCatalogo from "@/components/sistema/catalogo/PantallaDeCatalogo";
import type { ListaDeFiltro } from "@/components/sistema/FiltrosEnLaUrl";
import type { ElementoDelPanel, OrigenDelCatalogo } from "@/lib/catalogos/catalogo-de-perfil";
import { opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import { alcancesDeSupervisores } from "@/lib/supervision/alcance-tematico";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { LARGO_MAXIMO_DE_ESPECIALIDAD, claveDeCatalogo } from "@/lib/perfil-opciones";
import { especialidadesDelPanel } from "@/lib/usuarios/especialidades";
import { gruposDeEspecialidades, tematicasParaAsignar } from "@/lib/usuarios/especialidad-tematicas";
import {
  asignarTematicasAEspecialidad,
  borrarEspecialidadDelPanel,
  crearEspecialidadDelPanel,
  editarEspecialidad,
} from "@/lib/usuarios/acciones-especialidades";

export type VistaDeEspecialidades = "sistema" | "propuestas";

/** Lo que llega en la URL (cada página pasa sus searchParams). */
export type ParametrosDeEspecialidades = { q?: string; origen?: string; uso?: string; tematicas?: string; orden?: string };

const ORIGENES = ["panel", "base"] as const;
const USOS = ["con-personas", "sin-personas", "con-supervisores", "sin-supervisores"] as const;
const GRUPOS = ["con-tematicas", "sin-tematicas", "sin-tematicas-con-supervisores"] as const;
const ORDENES = ["antiguas", "nombre", "personas", "supervisores", "tematicas"] as const;

const OPCIONES_DE_ORDEN = [
  { value: "", label: "Más nuevas" },
  { value: "antiguas", label: "Más antiguas" },
  { value: "nombre", label: "Nombre (A-Z)" },
  { value: "personas", label: "Más personas" },
  { value: "supervisores", label: "Más supervisores" },
  { value: "tematicas", label: "Más temáticas" },
];

const porNombre = new Intl.Collator("es", { sensitivity: "base" }).compare;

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
      "Las especialidades que trae DataForGood («Sistema») y las que creaste aquí; las personas las eligen en «¿En qué te especializas?» al registrarse y en su cuenta. Puedes crear especialidades y editar o borrar las que creaste aquí: al editar una, cambia también en los perfiles que la tienen; al borrarla, esos perfiles quedan sin especialidad. Con «Temáticas» eliges el grupo de cada especialidad: un supervisor solo recibe campañas nuevas de las temáticas marcadas. Sin grupo, no recibe campañas nuevas.",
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

export default async function PantallaDeEspecialidades({
  vista,
  parametros,
}: {
  vista: VistaDeEspecialidades;
  parametros: ParametrosDeEspecialidades;
}) {
  await exigirSesionRoot();
  const q = parametros.q ?? "";
  const [especialidades, grupos, catalogo, alcances] = await Promise.all([
    especialidadesDelPanel.listarDelPanel(q),
    gruposDeEspecialidades(),
    tematicasParaAsignar(),
    alcancesDeSupervisores(),
  ]);
  const actual = VISTAS[vista];

  // Supervisores activos por clave de especialidad.
  const supervisoresPorClave = new Map<string, number>();
  for (const a of alcances.values()) {
    if (!a.especialidad) continue;
    const clave = claveDeCatalogo(a.especialidad);
    supervisoresPorClave.set(clave, (supervisoresPorClave.get(clave) ?? 0) + 1);
  }
  const supervisores = (e: ElementoDelPanel) => supervisoresPorClave.get(claveDeCatalogo(e.nombre)) ?? 0;
  const tematicasDe = (e: ElementoDelPanel) => grupos[e.id]?.length ?? 0;

  // Las temáticas que están en el grupo de alguna especialidad de esta pestaña, de la A a la Z.
  const deLaVista = especialidades.filter((e) => actual.origenes.includes(e.origen));
  const enUso = new Set(deLaVista.flatMap((e) => (grupos[e.id] ?? []).map((t) => String(t.id))));
  const tematicasEnUso = catalogo.filter((t) => enUso.has(String(t.id)));

  const filtros: ListaDeFiltro[] = [
    ...(actual.origenes.length > 1
      ? [
          {
            clave: "origen",
            etiqueta: "Origen",
            todas: "Origen: todos",
            opciones: [
              { valor: "base", etiqueta: "Sistema" },
              { valor: "panel", etiqueta: "Creada aquí" },
            ],
          },
        ]
      : []),
    {
      clave: "uso",
      etiqueta: "Uso",
      todas: "Uso: todas",
      opciones: [
        { valor: "con-personas", etiqueta: "Con personas" },
        { valor: "sin-personas", etiqueta: "Sin personas" },
        { valor: "con-supervisores", etiqueta: "Con supervisores" },
        { valor: "sin-supervisores", etiqueta: "Sin supervisores" },
      ],
    },
    {
      clave: "tematicas",
      etiqueta: "Temáticas",
      todas: "Temáticas: todas",
      opciones: [
        { valor: "con-tematicas", etiqueta: "Con temáticas" },
        { valor: "sin-tematicas", etiqueta: "Sin temáticas" },
        { valor: "sin-tematicas-con-supervisores", etiqueta: "Sin temáticas y con supervisores" },
        ...tematicasEnUso.map((t) => ({ valor: String(t.id), etiqueta: `Con «${t.nombre}»` })),
      ],
    },
  ];

  const origen = actual.origenes.length > 1 ? opcionDeLaUrl(parametros.origen, ORIGENES) : "";
  const uso = opcionDeLaUrl(parametros.uso, USOS);
  const grupo = opcionDeLaUrl(parametros.tematicas, [...GRUPOS, ...tematicasEnUso.map((t) => String(t.id))]);
  const orden = opcionDeLaUrl(parametros.orden, ORDENES);

  const USO: Record<(typeof USOS)[number], (e: ElementoDelPanel) => boolean> = {
    "con-personas": (e) => e.personas > 0,
    "sin-personas": (e) => e.personas === 0,
    "con-supervisores": (e) => supervisores(e) > 0,
    "sin-supervisores": (e) => supervisores(e) === 0,
  };
  const delGrupo = (e: ElementoDelPanel): boolean => {
    if (grupo === "con-tematicas") return tematicasDe(e) > 0;
    if (grupo === "sin-tematicas") return tematicasDe(e) === 0;
    if (grupo === "sin-tematicas-con-supervisores") return tematicasDe(e) === 0 && supervisores(e) > 0;
    return (grupos[e.id] ?? []).some((t) => String(t.id) === grupo);
  };
  /** Sin `orden`, el de listarDelPanel(): las nuevas primero y las base al final, por nombre. */
  const ORDEN: Record<(typeof ORDENES)[number], (a: ElementoDelPanel, b: ElementoDelPanel) => number> = {
    antiguas: (a, b) => a.creadaEl.localeCompare(b.creadaEl) || porNombre(a.nombre, b.nombre),
    nombre: (a, b) => porNombre(a.nombre, b.nombre),
    personas: (a, b) => b.personas - a.personas || porNombre(a.nombre, b.nombre),
    supervisores: (a, b) => supervisores(b) - supervisores(a) || porNombre(a.nombre, b.nombre),
    tematicas: (a, b) => tematicasDe(b) - tematicasDe(a) || porNombre(a.nombre, b.nombre),
  };

  const filtradas = especialidades.filter(
    (e) => (!origen || e.origen === origen) && (!uso || USO[uso](e)) && (!grupo || delGrupo(e)),
  );
  if (orden) filtradas.sort(ORDEN[orden]);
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
      elementos={filtradas}
      filtros={filtros}
      filtrando={Boolean(origen || uso || grupo)}
      ordenes={OPCIONES_DE_ORDEN}
      anchoDeOrden="w-48"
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
