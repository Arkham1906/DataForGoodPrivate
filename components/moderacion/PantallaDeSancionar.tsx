// Contenido de la pantalla de dar un aviso (escala de lib/usuarios/escala-de-avisos.ts) o banear (2026-10-13):
// /supervisar/sanciones/[usuarioId] y /supervision/sanciones/[usuarioId]; antes /usuarios/[id]/sancion del panel.
// Server Component; la página de cada zona comprueba antes la sesión (exigirModerador). Datos: obtenerUsuario().
// Formulario en FormularioDeSancion. Con ?reportes=<clave> ("campana-116" o "aporte-55", desde la bandeja de
// reportes) la sanción confirma los reportes pendientes de esa campaña o aporte contra la persona
// (reportesPendientesContra). Un supervisor no se sanciona a sí mismo ni ve el correo de la persona.

import { notFound } from "next/navigation";

import { Aviso, Identidad, Tarjeta, Volver } from "@/components/sistema/ui";
import { pool } from "@/lib/db";
import { obtenerUsuario } from "@/lib/usuarios/directorio";
import { reportesPendientesContra, supervisorPuedeVerClaveDeReportes } from "@/lib/reportes/reportes";
import { leerClaveDeReportes } from "@/lib/reportes/motivos";
import type { Moderador } from "@/lib/moderacion/moderador";
import { nombreDeReporte, rutasDeModeracion, type ZonaDeModeracion } from "@/lib/moderacion/rutas";
import { AVISOS_PARA_BANEO } from "@/lib/usuarios/escala-de-avisos";
import FormularioDeSancion from "./FormularioDeSancion";

/** Título de la pestaña: "Sancionar a <nombre>". */
export async function tituloDeSancionar(usuarioId: string): Promise<string> {
  const u = await obtenerUsuario(usuarioId);
  return u ? `Sancionar a ${u.nombre}` : "Sancionar";
}

export default async function PantallaDeSancionar({
  zona,
  moderador,
  usuarioId,
  reportes: reportesDe,
  campanaId,
  campanaCreadorId,
  aporteId,
}: {
  zona: ZonaDeModeracion;
  moderador: Moderador;
  usuarioId: string;
  reportes?: string;
  campanaId?: string;
  campanaCreadorId?: string;
  aporteId?: string;
}) {
  const rutas = rutasDeModeracion(zona);
  const plural = nombreDeReporte(zona, 2);
  const esAmonestacion = zona === "supervision";
  const u = await obtenerUsuario(usuarioId);
  if (!u) notFound();
  const esSuCuenta = moderador.tipo === "usuario" && moderador.usuarioId === Number(u.id);

  let contextoDirecto: {
    tipo: "participante" | "creador";
    campanaId: number;
    campana: string;
    aporteId: number | null;
  } | null = null;
  const contextoDeAporte = campanaId !== undefined || aporteId !== undefined;
  const contextoDeCreador = campanaCreadorId !== undefined;
  if (contextoDeAporte || contextoDeCreador) {
    if (
      zona !== "supervision" ||
      moderador.tipo !== "usuario" ||
      contextoDeAporte === contextoDeCreador ||
      reportesDe !== undefined ||
      (contextoDeAporte &&
        (!campanaId ||
          !/^[1-9]\d{0,8}$/.test(campanaId) ||
          (aporteId !== undefined && !/^[1-9]\d{0,8}$/.test(aporteId)))) ||
      (contextoDeCreador &&
        (!campanaCreadorId || !/^[1-9]\d{0,8}$/.test(campanaCreadorId) || aporteId !== undefined))
    ) {
      notFound();
    }

    if (contextoDeCreador) {
      const idCampana = Number(campanaCreadorId);
      const contexto = await pool.query<{ nombre: string }>(
        `SELECT c.name AS nombre
         FROM campanas c
         WHERE c.id = $1 AND c.supervisor_id = $2 AND c.creator_id = $3
           AND c.status <> 'borrador' AND c.custodia_root_en IS NULL
         LIMIT 1`,
        [idCampana, moderador.usuarioId, Number(u.id)],
      );
      if (contexto.rowCount === 0) notFound();
      contextoDirecto = { tipo: "creador", campanaId: idCampana, campana: contexto.rows[0].nombre, aporteId: null };
    } else {
      const idCampana = Number(campanaId);
      const idAporte = aporteId === undefined ? null : Number(aporteId);
      const contexto = await pool.query<{ nombre: string }>(
        `SELECT c.name AS nombre
         FROM campanas c
         WHERE c.id = $1 AND c.supervisor_id = $2 AND c.status IN ('activa', 'pausada', 'finalizada')
           AND EXISTS (
             SELECT 1 FROM aportes a
             WHERE a.campaign_id = c.id AND a.user_id = $3
               AND ($4::int IS NULL OR a.id = $4)
           )
         LIMIT 1`,
        [idCampana, moderador.usuarioId, u.id, idAporte],
      );
      if (contexto.rowCount === 0) notFound();
      contextoDirecto = { tipo: "participante", campanaId: idCampana, campana: contexto.rows[0].nombre, aporteId: idAporte };
    }
  }

  const rutaAlCancelar = contextoDirecto
    ? contextoDirecto.tipo === "creador"
      ? `/supervision/${contextoDirecto.campanaId}`
      : contextoDirecto.aporteId !== null
        ? `/supervision/${contextoDirecto.campanaId}/usuarios/${u.id}/aportes/${contextoDirecto.aporteId}`
        : `/supervision/${contextoDirecto.campanaId}/usuarios/${u.id}/aportes`
    : undefined;
  const clave = leerClaveDeReportes(reportesDe);
  if (clave && !(await supervisorPuedeVerClaveDeReportes(clave, moderador.tipo === "usuario" ? moderador.usuarioId : null))) {
    notFound();
  }
  const reportes = clave ? await reportesPendientesContra(clave, Number(u.id), moderador.tipo === "usuario" ? moderador.usuarioId : null) : null;

  return (
    <div>
      {clave ? (
        <Volver href={rutas.reportes}>Volver a {plural}</Volver>
      ) : contextoDirecto && rutaAlCancelar ? (
        <Volver href={rutaAlCancelar}>
          {contextoDirecto.tipo === "creador" ? "Volver a la campaña" : "Volver a los aportes"}
        </Volver>
      ) : (
        <Volver href={rutas.sanciones}>Volver a sanciones</Volver>
      )}

      <header className="mb-6">
        {/* El correo solo lo ve el SuperUsuario; un supervisor ve el rol. */}
        <Identidad
          nombre={u.nombre}
          detalle={moderador.tipo === "root" ? u.correo : u.rol}
          descripcion={
            contextoDirecto
              ? contextoDirecto.tipo === "creador"
                ? "Esta sanción se aplicará directamente al creador de la campaña. El SuperUsuario podrá consultarla e intervenir si corresponde."
                : "Esta sanción se aplicará directamente y aparecerá en Sanciones de esta supervisión."
              : moderador.tipo === "root"
                ? "Elige la sanción para esta cuenta: un aviso, una suspensión o un baneo."
                : "Elige la sanción para esta cuenta: un aviso, una suspensión o un baneo. Las suspensiones y los baneos van al SuperUsuario como reporte y se aplican solo si los aprueba."
          }
          riesgo={u.estado !== "ACTIVA"}
        />
        <p className="mt-2 text-12 text-system-600">
          Lleva {u.strikes} de {AVISOS_PARA_BANEO} avisos.
        </p>
        {contextoDirecto && (
          <p className="mt-2 text-12 text-system-600">
            Contexto: {contextoDirecto.tipo === "participante" && contextoDirecto.aporteId !== null ? `aporte #${contextoDirecto.aporteId} · ` : ""}
            campaña «{contextoDirecto.campana}».
          </p>
        )}
      </header>

      {clave && reportes ? (
        <Aviso
          tono="aviso"
          titulo={`Por ${reportes.reportes} ${nombreDeReporte(zona, reportes.reportes)} ${reportes.titulo}`}
          className="mb-4 max-w-xl"
        >
          {reportes.motivos.length > 0 ? `Motivos: ${reportes.motivos.join(" · ")}. ` : ""}
          Al aplicar la sanción, {esAmonestacion ? "esas amonestaciones quedan resueltas" : "esos reportes quedan resueltos"} con ella. {u.nombre} no sabrá quién lo reportó.
        </Aviso>
      ) : clave ? (
        <Aviso tono="neutro" className="mb-4 max-w-xl">
          Ya no quedan {plural} pendientes de ese caso contra {u.nombre}. Si aplicas una sanción, no quedará ligada a {esAmonestacion ? "ellas" : "ellos"}.
        </Aviso>
      ) : null}

      {esSuCuenta ? (
        <Aviso tono="neutro" className="max-w-xl">
          Es tu cuenta: no puedes darte un aviso ni banearte. Si hay {plural} contra ti, {esAmonestacion ? "las" : "los"} resuelve otro supervisor.
        </Aviso>
      ) : (
      <Tarjeta className="max-w-xl">
        <FormularioDeSancion
          zona={zona}
          usuarioId={u.id}
          usuario={u.nombre}
          avisos={u.strikes}
          baneada={u.estado === "BANEADA"}
          reportes={clave && reportes ? reportesDe : undefined}
          campanaId={contextoDirecto?.tipo === "participante" ? String(contextoDirecto.campanaId) : undefined}
          campanaCreadorId={contextoDirecto?.tipo === "creador" ? String(contextoDirecto.campanaId) : undefined}
          aporteId={contextoDirecto && contextoDirecto.aporteId !== null ? String(contextoDirecto.aporteId) : undefined}
          rutaAlCancelar={rutaAlCancelar}
        />
      </Tarjeta>
      )}
    </div>
  );
}
