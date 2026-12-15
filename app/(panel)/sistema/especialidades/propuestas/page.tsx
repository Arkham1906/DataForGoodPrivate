// Pantalla /sistema/especialidades/propuestas (2026-12-13, a pedido del usuario): pestaña «Especialidades propuestas»
// de Especialidades, con las que escribieron las personas en «¿En qué te especializas?» (/bienvenida y /cuenta;
// origen 'usuario'). No esperan aprobación: se sugieren a todos desde que se guardan. Se editan, borran y se les
// asignan temáticas igual que en «Especialidades del sistema» (/sistema/especialidades).
// Server Component. Acceso: sesión raíz (la exige PantallaDeEspecialidades). Búsqueda con ?q=.

import type { Metadata } from "next";

import PantallaDeEspecialidades, {
  type ParametrosDeEspecialidades,
} from "@/components/sistema/catalogo/PantallaDeEspecialidades";

export const metadata: Metadata = { title: "Especialidades propuestas" };
export const dynamic = "force-dynamic";

export default async function EspecialidadesPropuestasPage({
  searchParams,
}: {
  searchParams: Promise<ParametrosDeEspecialidades>;
}) {
  return <PantallaDeEspecialidades vista="propuestas" parametros={await searchParams} />;
}
