// Pantalla /reportes-y-apelaciones del panel (2026-12-05, a pedido del usuario: "son más como una conversación,
// mézclalos"): en una sola bandeja, los reportes de supervisores (antes /tickets: sanciones y decisiones de datos
// abiertos que pidió un supervisor y esperan tu decisión final) y las apelaciones (antes /apelaciones: personas que
// apelan una sanción de su cuenta o un baneo en una campaña). Cada caso se ve como conversación y se responde ahí
// mismo (lista.tsx). Las reglas no cambiaron: una respuesta por caso, final.
// Pendientes (los más viejos primero) o resueltos (?vista=resueltos, los más recientes primero); búsqueda (?q=) y
// tipo (?tipo=sancion|datos_abiertos|apelacion). /tickets y /apelaciones redirigen aquí.
// Server Component. Acceso: sesión raíz. Datos: listarTickets() (lib/tickets/consultas.ts) y
// listarApelacionesDelPanel() (lib/apelaciones/apelaciones.ts). Es una pestaña de Usuarios (PestanasDeUsuarios).
// En pantalla se llama «Reportes de conducta» desde el 2026-12-14 (a pedido del usuario; antes «Reportes y apelaciones»).
// Solo cambió el texto visible: la ruta, los archivos y las tablas siguen igual.
// Desde el 2026-12-14 (a pedido del usuario: sin «Modo supervisor», «una sola bandeja» con todo lo que espera la
// decisión del SuperUsuario) también lleva los reportes que hacen las personas sobre campañas y aportes (antes
// /supervisar/reportes), debajo de la conversación y con el tipo «contenido» (?tipo=contenido para verlos solos). Se
// arman con casosDeReportes() y se dibujan con ListaDeReportes (components/moderacion), con sus mismas acciones.

import type { Metadata } from "next";

import { casosDeReportes } from "@/components/moderacion/PantallaDeReportes";
import ListaDeReportes from "@/components/moderacion/ListaDeReportes";
import FiltrosEnLaUrl from "@/components/sistema/FiltrosEnLaUrl";
import { TituloDeSeccion } from "@/components/sistema/ui";
import PestanasDeUsuarios from "@/components/sistema/PestanasDeUsuarios";
import { Aviso, Encabezado, formatearNumero } from "@/components/sistema/ui";
import { listarApelacionesDelPanel } from "@/lib/apelaciones/apelaciones";
import { DIAS_PARA_APELAR } from "@/lib/apelaciones/reglas";
import { busquedaDeLaUrl, coincideConLaBusqueda, cuantosDeCuantos, opcionDeLaUrl } from "@/lib/filtros-en-la-url";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { listarTickets } from "@/lib/tickets/consultas";
import { formatearFecha } from "@/lib/usuarios/directorio";
import ListaDeReportesYApelaciones, { type CasoParaPanel } from "./lista";

export const metadata: Metadata = { title: "Reportes de conducta" };
export const dynamic = "force-dynamic";

const TIPOS = ["sancion", "datos_abiertos", "apelacion", "contenido"] as const;

const plural = (n: number, uno: string, varios: string) => `${formatearNumero(n)} ${n === 1 ? uno : varios}`;

export default async function ReportesYApelacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; q?: string; tipo?: string }>;
}) {
  await exigirSesionRoot();
  const params = await searchParams;
  const resueltos = params.vista === "resueltos";
  const [tickets, apelaciones, ticketsPendientes, apelacionesPendientes, contenido] = await Promise.all([
    listarTickets(resueltos ? "resueltos" : "pendientes"),
    listarApelacionesDelPanel(resueltos ? "resueltas" : "pendientes"),
    resueltos ? listarTickets("pendientes").then((l) => l.length) : null,
    resueltos ? listarApelacionesDelPanel("pendientes").then((l) => l.length) : null,
    // Reportes de campañas y aportes (antes en /supervisar/reportes), con la misma búsqueda.
    casosDeReportes("supervisar", { tipo: "root" }, resueltos ? "resueltos" : undefined, { q: params.q }),
  ]);
  const reportesPorResolver = ticketsPendientes ?? tickets.length;
  const apelacionesPorResolver = apelacionesPendientes ?? apelaciones.length;

  // Una sola lista: pendientes del más viejo al más nuevo; resueltos del más reciente al más viejo.
  const todos: { caso: CasoParaPanel; orden: number; texto: (string | null | undefined)[] }[] = [
    ...tickets.map(({ creadoEn, resueltoEn, ...t }) => ({
      caso: {
        clase: "reporte" as const,
        ...t,
        fechaTexto: formatearFecha(creadoEn),
        resueltoTexto: resueltoEn ? formatearFecha(resueltoEn) : null,
      },
      orden: (resueltos ? resueltoEn ?? creadoEn : creadoEn).getTime(),
      texto: [t.supervisor.nombre, t.persona?.nombre, t.campana?.nombre, t.pedido, t.motivo, t.respuesta],
    })),
    ...apelaciones.map((a) => ({
      caso: {
        clase: "apelacion" as const,
        id: a.id,
        estado: a.estado,
        decision: a.decision,
        decisionTexto: formatearFecha(new Date(a.decision.aplicadaEn)),
        motivo: a.motivo,
        respuesta: a.respuesta,
        fechaTexto: formatearFecha(a.creadaEn),
        resueltoTexto: a.resueltaEn ? formatearFecha(a.resueltaEn) : null,
        persona: a.persona,
        sigueVigente: a.sigueVigente,
      },
      orden: (resueltos ? a.resueltaEn ?? a.creadaEn : a.creadaEn).getTime(),
      texto: [a.persona.nombre, a.motivo, a.decision.motivo, a.decision.campana?.nombre, a.respuesta],
    })),
  ].sort((x, y) => (resueltos ? y.orden - x.orden : x.orden - y.orden));

  const q = busquedaDeLaUrl(params.q);
  const tipo = opcionDeLaUrl(params.tipo, TIPOS);
  const conConversacion = tipo !== "contenido";
  const conContenido = !tipo || tipo === "contenido";
  const casos = todos
    .filter(() => conConversacion)
    .filter(({ caso }) => !tipo || (caso.clase === "apelacion" ? tipo === "apelacion" : caso.tipo === tipo))
    .filter(({ texto }) => coincideConLaBusqueda(q, ...texto))
    .map(({ caso }) => caso);

  const contenidoPorResolver = contenido.pendientes.reportes;
  const porResolver = reportesPorResolver + apelacionesPorResolver + contenidoPorResolver;
  const casosDeContenido = conContenido ? contenido.casos : [];

  return (
    <div>
      <PestanasDeUsuarios />
      <Encabezado
        titulo="Reportes de conducta"
        descripcion={`Lo que espera tu decisión final, como conversación. Reportes de supervisores: las suspensiones, los baneos, los avisos que suspenden o banean y las decisiones de datos abiertos que pide un supervisor; no se aplican hasta que los apruebas. Apelaciones: las personas apelan una sanción de su cuenta o un baneo en una campaña, una sola vez y dentro de los ${DIAS_PARA_APELAR} días siguientes. Respondes ahí mismo y tu respuesta es final. Debajo, lo que reportan las personas sobre campañas y aportes: eliges una sanción para la persona reportada o descartas el reporte.`}
        subtitulo={
          porResolver === 0
            ? "Nada por resolver"
            : `Por resolver: ${plural(reportesPorResolver, "reporte de supervisor", "reportes de supervisores")}, ${plural(apelacionesPorResolver, "apelación", "apelaciones")} y ${plural(contenidoPorResolver, "reporte de campaña o aporte", "reportes de campañas y aportes")}`
        }
      />

      <FiltrosEnLaUrl
        tituloPanelMovil="Filtros de reportes de conducta"
        busqueda={{ etiqueta: "Buscar reportes de conducta", placeholder: "Buscar por supervisor, persona, campaña o motivo" }}
        listas={[
          {
            clave: "vista",
            etiqueta: "Estado",
            todas: "Estado: por resolver",
            opciones: [{ valor: "resueltos", etiqueta: "Resueltos" }],
          },
          {
            clave: "tipo",
            etiqueta: "Filtrar por tipo",
            todas: "Tipo: todos",
            opciones: [
              { valor: "sancion", etiqueta: "Reportes: sanciones" },
              { valor: "datos_abiertos", etiqueta: "Reportes: datos abiertos" },
              { valor: "apelacion", etiqueta: "Apelaciones" },
              { valor: "contenido", etiqueta: "Reportes de campañas y aportes" },
            ],
          },
        ]}
        className="mb-4"
      />

      {conConversacion && (
        <section className="mb-8">
          {conContenido && <TituloDeSeccion>Reportes de supervisores y apelaciones</TituloDeSeccion>}
          {todos.length === 0 ? (
            <Aviso tono="neutro">
              {resueltos
                ? "Todavía no se ha resuelto ningún reporte de supervisor ni apelación."
                : "No hay reportes de supervisores ni apelaciones por resolver."}
            </Aviso>
          ) : casos.length === 0 ? (
            <p className="py-7 text-13 text-system-600">Ninguno coincide con los filtros.</p>
          ) : (
            <>
              {casos.length < todos.length && (
                <p className="mb-3 text-12 text-system-500">{cuantosDeCuantos(casos.length, todos.length)} casos</p>
              )}
              <ListaDeReportesYApelaciones casos={casos} />
            </>
          )}
        </section>
      )}

      {conContenido && (
        // Lo que era /supervisar/reportes (2026-12-14): reportes de las personas contra el creador de una campaña o
        // contra quien envió un aporte, agrupados por caso.
        <section>
          {conConversacion && <TituloDeSeccion>Reportes de campañas y aportes</TituloDeSeccion>}
          {contenido.total === 0 ? (
            <Aviso tono="neutro">
              {resueltos ? "Todavía no se ha resuelto ningún reporte de campaña ni de aporte." : "No hay reportes de campañas ni de aportes por resolver."}
            </Aviso>
          ) : casosDeContenido.length === 0 ? (
            <p className="py-7 text-13 text-system-600">Ninguno coincide con la búsqueda.</p>
          ) : (
            <>
              {casosDeContenido.length < contenido.total && (
                <p className="mb-3 text-12 text-system-500">{cuantosDeCuantos(casosDeContenido.length, contenido.total)} casos</p>
              )}
              <ListaDeReportes zona="supervisar" grupos={casosDeContenido} />
            </>
          )}
          <Aviso tono="neutro" className="mt-5">
            Una campaña la reporta cualquier persona con cuenta que no la creó (va contra su creador); un aporte, quien
            creó la campaña o un revisor (va contra quien lo envió). La persona reportada no se entera ni sabe quién la
            reportó. Escala de avisos: 1.º mensaje, 2.º suspensión de 2 días, 3.º de 7 días, 4.º baneo y correo a la lista
            negra. Se muestran los últimos 300 casos resueltos.
          </Aviso>
        </section>
      )}
    </div>
  );
}
