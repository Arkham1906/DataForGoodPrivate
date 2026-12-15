// Pendientes del SuperUsuario (2026-11-24, a pedido del usuario): una sola fuente para la pantalla /sistema/pendientes,
// el recuadro azul del menú lateral del panel (lib/sistema/aviso-del-menu.ts) y el número del botón "Pendientes" de la barra superior.
// Cada pendiente por separado, con su espera y su urgencia (lib/pendientes/tipos.ts):
//   - Supervisión: campañas en revisión sin supervisor o a su cargo (las de /supervisar), decisiones de datos abiertos
//     de esas campañas, las tomadas por otro supervisor sin dictamen tras 3 días y, si no hay ningún supervisor, asignar uno.
//   - Moderación: reportes pendientes (un renglón, con el más antiguo) y cada apelación por resolver.
//   (Hasta el 2026-12-01 también "Aportes sin revisar": campañas con aportes de más de 7 días en revisión. Se quitó a
//   pedido del usuario: el SuperUsuario no revisa aportes; los revisa el creador o su revisor.)
//   - Temáticas y subtemáticas propuestas, cada una.
// lib/sistema/resumen.ts toma de aquí los reportes pendientes de la tarjeta de Moderación de /sistema ("Requiere atención",
// que los agrupaba por `tipo`, se quitó el 2026-12-13).

import { pool } from "@/lib/db";
import { listarApelacionesDelPanel } from "@/lib/apelaciones/apelaciones";
import { listarTickets } from "@/lib/tickets/consultas";
import { tituloDeDecision } from "@/lib/apelaciones/reglas";
import { contarReportesPendientes } from "@/lib/reportes/reportes";
import { alcancesDeSupervisores, campanaEnAlcance } from "@/lib/supervision/alcance-tematico";
import { claveDeTematica } from "@/lib/tematicas/analizar";
import {
  DIAS_PARA_PRONTO,
  DIAS_PARA_URGENTE,
  diasDesde,
  haceCuanto,
  ordenarPendientes,
  plural,
  urgenciaPorEspera,
  type Pendiente,
  type Urgencia,
} from "@/lib/pendientes/tipos";

const nombre = (name: string) => `«${name.trim()}»`;
const iso = (fecha: Date | string | null | undefined) => (fecha ? new Date(fecha).toISOString() : undefined);
const alMenosPronto = (u: Urgencia): Urgencia => (u === "normal" ? "pronto" : u);

async function deSupervision(): Promise<Pendiente[]> {
  const { rows } = await pool.query<{
    tipo: "supervisar" | "reasignar" | "datos" | "sin_supervisores";
    id: number;
    name: string;
    desde: Date | null;
    supervisor_id: number | null;
    supervisado_por_root: boolean;
    creator_id: number | null;
    tematica: string;
  }>(
    `SELECT 'supervisar' AS tipo, id, name, COALESCE(en_revision_desde, updated_at) AS desde,
            supervisor_id, supervisado_por_root, creator_id, COALESCE(NULLIF(tematica, ''), tag, '') AS tematica
       FROM campanas
      WHERE status = 'en_revision'
        AND (supervisado_por_root OR supervisor_id IS NULL
             OR COALESCE(en_revision_desde, updated_at) <= NOW() - make_interval(days => $1))
     UNION ALL
     SELECT 'datos', c.id, c.name, c.updated_at, NULL, false, NULL, ''
       FROM campana_datos_abiertos d JOIN campanas c ON c.id = d.campana_id
      WHERE d.estado = 'pendiente' AND (c.supervisado_por_root OR c.supervisor_id IS NULL)
     UNION ALL
     SELECT 'reasignar', c.id, c.name, salida.created_at, NULL, true, NULL, ''
       FROM campanas c
       JOIN LATERAL (
         SELECT a.accion, a.created_at FROM audit_log a
          WHERE a.objetivo_tipo = 'campana' AND a.objetivo_id = c.id::text
            AND a.accion IN ('supervision.dejar_campana', 'supervision.retirar_rol', 'supervision.cambiar', 'supervision.tomar', 'supervision.asignar')
          ORDER BY a.id DESC LIMIT 1
       ) salida ON salida.accion IN ('supervision.dejar_campana', 'supervision.retirar_rol')
      WHERE c.supervisado_por_root AND c.supervisor_id IS NULL AND c.status <> 'en_revision'
     UNION ALL
     SELECT 'sin_supervisores', 0, '', NULL, NULL, false, NULL, ''
      WHERE NOT EXISTS (SELECT 1 FROM usuario_roles WHERE rol = 'supervisor')`,
    [DIAS_PARA_PRONTO],
  );
  const libres = rows.filter((r) => r.tipo === "supervisar" && r.supervisor_id == null && !r.supervisado_por_root);
  const alcances = libres.length ? await alcancesDeSupervisores() : null;
  return rows.map((r): Pendiente => {
    const dias = diasDesde(r.desde);
    if (r.tipo === "sin_supervisores") {
      return {
        clave: "sin-supervisores",
        tipo: "sin_supervisores",
        seccion: "supervision",
        texto: "Asignar al menos un supervisor",
        href: "/usuarios",
        urgencia: "urgente",
        detalle: "No hay ninguno: todas las campañas nuevas te esperan a ti",
      };
    }
    if (r.tipo === "supervisar") {
      const tomadaPorOtro = r.supervisor_id != null && !r.supervisado_por_root;
      const sinSupervisorElegible = !tomadaPorOtro && !r.supervisado_por_root && alcances != null &&
        ![...alcances].some(([id, alcance]) => id !== r.creator_id && campanaEnAlcance(r.tematica, { propias: alcance.tematicas.map(claveDeTematica) }));
      const vencida = dias >= DIAS_PARA_URGENTE;
      return {
        clave: `supervisar-${r.id}`,
        tipo: "supervisar",
        seccion: "supervision",
        texto: sinSupervisorElegible
          ? `Atender ${nombre(r.name)}: sin supervisor elegible`
          : tomadaPorOtro
            ? `Dar seguimiento a ${nombre(r.name)}: sin dictamen`
            : dias >= DIAS_PARA_PRONTO
              ? `Resolver la revisión de ${nombre(r.name)}`
              : `Supervisar ${nombre(r.name)}`,
        href: `/sistema/campanas/${r.id}`,
        urgencia: sinSupervisorElegible || vencida ? "urgente" : alMenosPronto(urgenciaPorEspera(dias)),
        detalle: sinSupervisorElegible
          ? `En revisión desde ${haceCuanto(dias)}; ningún supervisor activo puede tomarla. Requiere intervención del SuperUsuario.`
          : tomadaPorOtro
            ? `Un supervisor la tomó, pero sigue en revisión desde ${haceCuanto(dias)}. Revisa el retraso.`
            : `En revisión desde ${haceCuanto(dias)}: no recibe aportes hasta que se acepte`,
        desde: iso(r.desde),
      };
    }
    if (r.tipo === "reasignar") {
      return {
        clave: `reasignar-${r.id}`,
        tipo: "supervisar",
        seccion: "supervision",
        texto: `Reasignar la supervisión de ${nombre(r.name)}`,
        href: `/sistema/campanas/${r.id}`,
        urgencia: alMenosPronto(urgenciaPorEspera(dias)),
        detalle: "La persona que la supervisaba se retiró. El SuperUsuario tiene la supervisión temporal.",
        desde: iso(r.desde),
      };
    }
    return {
      clave: `datos-${r.id}`,
      tipo: "datos",
      seccion: "supervision",
      texto: `Decidir los datos abiertos de ${nombre(r.name)}`,
      href: `/sistema/campanas/${r.id}`,
      urgencia: urgenciaPorEspera(dias),
      detalle: `Finalizada ${haceCuanto(dias)}`,
      desde: iso(r.desde),
    };
  });
}

async function deModeracion(): Promise<Pendiente[]> {
  const [reportes, apelaciones] = await Promise.all([contarReportesPendientes(), listarApelacionesDelPanel("pendientes")]);
  const lista: Pendiente[] = apelaciones.map((a) => {
    const dias = diasDesde(a.creadaEn);
    return {
      clave: `apelacion-${a.id}`,
      tipo: "apelaciones",
      seccion: "moderacion",
      texto: `Responder la apelación de ${a.persona.nombre}: ${tituloDeDecision(a.decision)}`,
      href: "/reportes-y-apelaciones?tipo=apelacion",
      urgencia: alMenosPronto(urgenciaPorEspera(dias)),
      detalle: `La envió ${haceCuanto(dias)}`,
      desde: iso(a.creadaEn),
    };
  });
  if (reportes.reportes > 0) {
    const dias = diasDesde(reportes.masViejo);
    lista.push({
      clave: "reportes",
      tipo: "reportes",
      cantidad: reportes.reportes,
      casos: reportes.casos,
      seccion: "moderacion",
      texto: `Resolver ${plural(reportes.reportes, "reporte", "reportes")} en ${plural(reportes.casos, "caso", "casos")}`,
      // En Reportes de conducta desde el 2026-12-14 (antes /supervisar/reportes, del Modo supervisor).
      href: "/reportes-y-apelaciones?tipo=contenido",
      urgencia: alMenosPronto(urgenciaPorEspera(dias)),
      detalle: `El más antiguo llegó ${haceCuanto(dias)}`,
      desde: iso(reportes.masViejo),
    });
  }
  return lista;
}

/** Pestaña de /sistema/tematicas de una temática según su origen (2026-12-13: Del sistema, Propuestas, Creadas aquí). */
function rutaDeTematicas(origen: string | null): string {
  return origen === "usuario" ? "/sistema/tematicas/propuestas" : origen === "panel" ? "/sistema/tematicas/creadas" : "/sistema/tematicas";
}

async function deCatalogo(): Promise<Pendiente[]> {
  // Organizaciones que escribieron las personas (2026-11-29): también esperan su revisión.
  // `origen`: el de la temática (o la de la subtemática), para llevar a su pestaña de /sistema/tematicas (2026-12-13).
  const { rows } = await pool.query<{
    tipo: "tematica" | "subtematica" | "organizacion";
    id: number;
    nombre: string;
    de: string | null;
    origen: string | null;
    desde: Date | null;
  }>(
    `SELECT 'tematica' AS tipo, id, nombre, NULL AS de, origen, created_at AS desde FROM tematicas WHERE NOT aprobada AND NOT oculta
     UNION ALL
     SELECT 'subtematica', e.id, e.nombre, t.nombre, t.origen, e.created_at FROM etiquetas e JOIN tematicas t ON t.id = e.tematica_id
      WHERE NOT e.aprobada
     UNION ALL
     SELECT 'organizacion', id, nombre, NULL, NULL, created_at FROM organizaciones WHERE NOT aprobada`,
  );
  return rows.map((r) => {
    const dias = diasDesde(r.desde);
    return {
      clave: `${r.tipo}-${r.id}`,
      tipo: r.tipo === "tematica" ? "tematicas" : r.tipo === "subtematica" ? "subtematicas" : "organizaciones",
      seccion: "catalogo",
      texto:
        r.tipo === "tematica"
          ? `Revisar la temática propuesta ${nombre(r.nombre)}`
          : r.tipo === "subtematica"
            ? `Revisar la subtemática propuesta ${nombre(r.nombre)} de ${r.de ?? "su temática"}`
            : `Investigar y revisar la organización ${nombre(r.nombre)}`,
      href: r.tipo === "organizacion" ? "/sistema/organizaciones/por-revisar" : rutaDeTematicas(r.origen),
      urgencia: urgenciaPorEspera(dias),
      detalle: `Propuesta ${haceCuanto(dias)}`,
      desde: iso(r.desde),
    };
  });
}

/** Tickets de supervisores (2026-11-24): cada uno, con lo que pidió; esperan su decisión final. */
async function deTickets(): Promise<Pendiente[]> {
  const tickets = await listarTickets("pendientes");
  return tickets.map((t) => {
    const dias = diasDesde(t.creadoEn);
    const sobre = t.persona ? t.persona.nombre : t.campana ? nombre(t.campana.nombre) : "";
    return {
      clave: `ticket-${t.id}`,
      tipo: "tickets",
      seccion: "tickets",
      texto: `Decidir el reporte de ${t.supervisor.nombre}: ${t.pedido.toLowerCase()}${sobre ? ` para ${sobre}` : ""}`,
      href: "/reportes-y-apelaciones",
      urgencia: alMenosPronto(urgenciaPorEspera(dias)),
      detalle: `Lo pidió ${haceCuanto(dias)}; no se aplica hasta que lo apruebes`,
      desde: iso(t.creadoEn),
    };
  });
}

/** Los pendientes del SuperUsuario, de lo más urgente a lo menos. Puede lanzar: quien la llama decide qué mostrar. */
export async function pendientesDelPanel(): Promise<Pendiente[]> {
  const grupos = await Promise.all([deTickets(), deSupervision(), deModeracion(), deCatalogo()]);
  return ordenarPendientes(grupos.flat());
}
