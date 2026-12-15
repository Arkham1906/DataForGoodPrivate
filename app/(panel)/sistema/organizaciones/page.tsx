// Pantalla /sistema/organizaciones (2026-10-26): catálogo de organizaciones del perfil. Empezó con
// las que ya usaban las campañas y crece con las que escriben los usuarios en /bienvenida y /cuenta.
// El SuperUsuario crea, edita y borra: renombrar las cambia en los perfiles
// y en las campañas (campanas.organizer); borrar las quita de los perfiles y las campañas conservan
// su texto.
// Desde el 2026-11-29 (a pedido del usuario) las que escriben las personas esperan revisión en la pestaña
// "Por revisar" (/sistema/organizaciones/por-revisar); aquí, la pestaña Catálogo, solo salen las aprobadas.
// Tablero está en /sistema/organizaciones/dashboard.
// Server Component. Acceso: sesión raíz. Datos: lib/usuarios/organizaciones.ts. Búsqueda con ?q=.
// Filtros (2026-12-14, a pedido del usuario: «agregar filtros al catálogo de organizaciones»): ?origen= (de un
// usuario, creada aquí o base) y ?uso= (con o sin personas, con o sin campañas, sin uso) en la barra, y ?orden= (más
// nuevas por defecto, más antiguas, A-Z, más personas o más campañas) con el «Ordenar por» de siempre
// (ui/SelectorDeOrden, a pedido del usuario: «tomar el que ya existe»). Se aplican aquí sobre la lista ya leída.
// Acciones: lib/usuarios/acciones-organizaciones.ts. Dibujo: components/sistema/catalogo.

import type { Metadata } from "next";

import PantallaDeCatalogo from "@/components/sistema/catalogo/PantallaDeCatalogo";
import PestanasDeOrganizaciones from "@/components/sistema/PestanasDeOrganizaciones";
import type { ListaDeFiltro } from "@/components/sistema/FiltrosEnLaUrl";
import type { ElementoDelPanel } from "@/lib/catalogos/catalogo-de-perfil";
import { opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { LARGO_MAXIMO_DE_ORGANIZACION } from "@/lib/perfil-opciones";
import { organizacionesDelPanel } from "@/lib/usuarios/organizaciones";
import {
  borrarOrganizacionDelPanel,
  crearOrganizacionDelPanel,
  editarOrganizacion,
} from "@/lib/usuarios/acciones-organizaciones";

export const metadata: Metadata = { title: "Listado de organizaciones" };
export const dynamic = "force-dynamic";

const ORIGENES = ["usuario", "panel", "base"] as const;
const USOS = ["con-personas", "sin-personas", "con-campanas", "sin-campanas", "sin-uso"] as const;
const ORDENES = ["antiguas", "nombre", "personas", "campanas"] as const;

const FILTROS: ListaDeFiltro[] = [
  {
    clave: "origen",
    etiqueta: "Origen",
    todas: "Origen: todos",
    opciones: [
      { valor: "usuario", etiqueta: "De un usuario" },
      { valor: "panel", etiqueta: "Creada aquí" },
      { valor: "base", etiqueta: "Sistema" },
    ],
  },
  {
    clave: "uso",
    etiqueta: "Uso",
    todas: "Uso: todas",
    opciones: [
      { valor: "con-personas", etiqueta: "Con personas" },
      { valor: "sin-personas", etiqueta: "Sin personas" },
      { valor: "con-campanas", etiqueta: "Con campañas" },
      { valor: "sin-campanas", etiqueta: "Sin campañas" },
      { valor: "sin-uso", etiqueta: "Sin personas ni campañas" },
    ],
  },
];

const OPCIONES_DE_ORDEN = [
  { value: "", label: "Más nuevas" },
  { value: "antiguas", label: "Más antiguas" },
  { value: "nombre", label: "Nombre (A-Z)" },
  { value: "personas", label: "Más personas" },
  { value: "campanas", label: "Más campañas" },
];

const USO: Record<(typeof USOS)[number], (o: ElementoDelPanel) => boolean> = {
  "con-personas": (o) => o.personas > 0,
  "sin-personas": (o) => o.personas === 0,
  "con-campanas": (o) => o.campanas > 0,
  "sin-campanas": (o) => o.campanas === 0,
  "sin-uso": (o) => o.personas === 0 && o.campanas === 0,
};

const porNombre = new Intl.Collator("es", { sensitivity: "base" }).compare;

/** Sin `orden`, el de listarDelPanel(): las nuevas primero y las base al final, por nombre. */
const ORDEN: Record<(typeof ORDENES)[number], (a: ElementoDelPanel, b: ElementoDelPanel) => number> = {
  antiguas: (a, b) => a.creadaEl.localeCompare(b.creadaEl) || porNombre(a.nombre, b.nombre),
  nombre: (a, b) => porNombre(a.nombre, b.nombre),
  personas: (a, b) => b.personas - a.personas || porNombre(a.nombre, b.nombre),
  campanas: (a, b) => b.campanas - a.campanas || porNombre(a.nombre, b.nombre),
};

export default async function OrganizacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; origen?: string; uso?: string; orden?: string }>;
}) {
  await exigirSesionRoot();
  const { q = "", ...filtros } = await searchParams;
  const origen = opcionDeLaUrl(filtros.origen, ORIGENES);
  const uso = opcionDeLaUrl(filtros.uso, USOS);
  const orden = opcionDeLaUrl(filtros.orden, ORDENES);
  // Las que esperan revisión tienen su propia pestaña.
  const aprobadas = (await organizacionesDelPanel.listarDelPanel(q))
    .filter((o) => o.aprobada && (!origen || o.origen === origen) && (!uso || USO[uso](o)));
  if (orden) aprobadas.sort(ORDEN[orden]);

  return (
    <PantallaDeCatalogo
      cabecera={<PestanasDeOrganizaciones />}
      titulo="Organizaciones"
      subtitulo="Lo que las personas responden en «¿Perteneces a alguna organización?» al registrarse y en su cuenta, y lo que escriben los creadores en sus campañas. Aquí están las aprobadas, que se sugieren a todos; lo que escribe una persona espera tu decisión en la pestaña «Por revisar». Al editar una, cambia también en los perfiles y las campañas que la tienen; al borrarla, esos perfiles quedan sin organización y las campañas conservan su texto."
      q={q}
      elementos={aprobadas}
      filtros={FILTROS}
      filtrando={Boolean(origen || uso)}
      ordenes={OPCIONES_DE_ORDEN}
      conCampanas
      maximo={LARGO_MAXIMO_DE_ORGANIZACION}
      textos={{
        nuevo: "Nueva organización",
        placeholder: "Ej. Colectivo Ambiental de Tepic",
        ayuda: "Queda aprobada: se sugiere desde ya al registrarse, en la cuenta y al crear campañas.",
        buscar: "Buscar organización",
        sustantivo: "organización",
        sinElDato: "sin organización",
        ninguna: "Todavía no hay organizaciones aprobadas.",
      }}
      acciones={{ crear: crearOrganizacionDelPanel, editar: editarOrganizacion, borrar: borrarOrganizacionDelPanel }}
    />
  );
}
