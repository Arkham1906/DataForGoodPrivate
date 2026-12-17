// /api/aportes/[id] — detalle, revisión, edición y borrado de un aporte.
// Cada cambio de estado actualiza también los contadores de la campaña.

import { NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { columnasDeArchivo, registrarArchivo } from "@/lib/aportes/tabla-archivos";
import { columnaDeChecklists, columnaDeRespuestas, guardarRespuestas } from "@/lib/campanas/tabla-checklists";
import { getSessionUser } from "@/lib/session";
import { hasRootSession } from "@/lib/rootSession";
import { registrarAuditoria } from "@/lib/auditoria";
import { errorDeRespuestas, respuestasValidas, seccionesDelTipo, seccionesDesdeFila } from "@/lib/campanas/checklist";
import { bloqueoEnCampanaDelAporte, marcarInapropiado, quitarMarcaInapropiado } from "@/lib/aportes/sanciones-anonimas";
import { recalcularContadores } from "@/lib/aportes/comun";
import { borrarArchivo, type SavedUpload } from "@/lib/minio";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { avisarAvanceDeCampana } from "@/lib/notificaciones/socializacion";
import { ESTADOS_SIN_DECISION, tieneDecision } from "@/lib/aportes/decision";
import { calificacionDesde } from "@/lib/aportes/calificacion";
import { actualizarMisiones } from "@/lib/gamificacion/misiones";
import { revisarRetoDelAporte } from "@/lib/gamificacion/reto-podio";
import { recompensarAporteAceptado } from "@/lib/gamificacion/recompensas";
import { enviarAvisos, evaluarProgresoDe } from "@/lib/gamificacion/evaluacion";
import { LARGO_MAXIMO_TITULO_DEL_TEXTO, normalizarFormatosDeDocumento, type TipoDeArchivo } from "@/lib/aportes/archivo";
import { archivoDelTexto, cuerpoDemasiadoGrande, errorDeArchivo, guardarArchivoDelAporte, LARGO_MAXIMO_DESCRIPCION } from "@/lib/aportes/comun";
import { leerFormulario } from "@/lib/formulario";
import { archivarAporteEliminado } from "@/lib/aportes/archivar-eliminado";
import { estaTerminada } from "@/lib/campanas/terminada";
import { OTRO_MOTIVO } from "@/lib/reportes/motivos";

// Una sola instancia (dominio.md § 5): el creador y el revisor aceptado deciden igual, aceptado o rechazado.
const ALLOWED_STATUS = new Set(["aceptado", "rechazado"]);

function mapAporte(row: Record<string, unknown>) {
  return {
    id: String(row.id ?? ""),
    campaignId: String(row.campaign_id ?? ""),
    campaignName: String(row.campaign_name ?? ""),
    userId: row.user_id != null ? String(row.user_id) : null,
    participantName: String(row.participant_name ?? "Anónimo"),
    participantEmail: row.participant_email ? String(row.participant_email) : undefined,
    description: String(row.description ?? ""),
    fileType: String(row.file_type ?? "foto"),
    fileMimeType: row.file_mime_type ? String(row.file_mime_type) : undefined,
    fileSizeBytes: row.file_size_bytes != null ? Number(row.file_size_bytes) : undefined,
    sinArchivo: !row.file_path,
    caracteristicas: Array.isArray(row.caracteristicas) ? row.caracteristicas : [],
    calificacion: row.status === "aceptado" && !(row.reporte_origen === "supervision" && row.reporte_estado !== "descartado")
      ? calificacionDesde(row.calificacion) ?? undefined : undefined,
    status: String(row.status ?? "pendiente"),
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : undefined,
    reviewedAt: row.reviewed_at ? new Date(String(row.reviewed_at)).toISOString() : undefined,
    contenidoVersion: Number(row.contenido_version ?? 1),
    submittedAt: row.submitted_at ? new Date(String(row.submitted_at)).toISOString() : new Date().toISOString(),
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : undefined,
    firstPassBy: row.first_pass_by ? String(row.first_pass_by) : undefined,
    firstPassByUserId: row.first_pass_by_user_id != null ? String(row.first_pass_by_user_id) : undefined,
    inapropiado: row.inapropiado === true,
    archivoBorrado: row.archivo_borrado_en != null,
    // EXP que dejó el aporte (RF-GAM-15, 87, 88): null = aún no se procesa; 0 = no aplica. Solo a quien aportó.
    expOtorgada: row.exp_otorgada != null ? Number(row.exp_otorgada) : null,
  };
}

/** "Reportar aporte". Lo ven los revisores y el creador si lo hizo él; quien aportó nunca. */
function mapReporte(row: Record<string, unknown>) {
  return row.reporte_en
    ? {
        motivo: String(row.reporte_motivo ?? ""),
        revisor: String(row.reporte_revisor || "Un revisor"),
        en: new Date(String(row.reporte_en)).toISOString(),
      }
    : null;
}

async function loadAporteWithCampaign(id: string) {
  const result = await pool.query(
    `SELECT a.*, ${columnasDeArchivo("a")}, ${columnaDeRespuestas("a")},     c.creator_id AS campaign_creator_id, c.name AS campaign_name, c.collection_mode AS campaign_collection_mode, c.status AS campaign_status,
    c.custodia_root_en AS campaign_custodia_root_en, ${columnaDeChecklists("c", "campaign_checklist_secciones")},
            COALESCE((SELECT ct.formatos FROM campana_tipos ct WHERE ct.campana_id = c.id AND ct.tipo = 'documento'), '[]'::jsonb) AS formatos_de_documento,
            rs.created_at AS reporte_en, NULLIF(CONCAT_WS(' — ', rs.motivo, rs.descripcion), '') AS reporte_motivo,
            TRIM(CONCAT(ru.nombre, ' ', ru.apellidos)) AS reporte_revisor, rs.reportado_por AS reporte_por_id,
            rs.estado AS reporte_estado, rs.origen AS reporte_origen, rs.aporte_estado_anterior AS reporte_estado_anterior
      FROM aportes a
      JOIN campanas c ON c.id = a.campaign_id
      -- "Reportar aporte": uno por aporte (2026-11-07). Toma el de origen 'supervision' y, si no hay, uno de
      -- los que dejó antes "Reportar a quien aportó" (origen 'usuario').
      LEFT JOIN LATERAL (
        SELECT r.* FROM reportes r
        WHERE r.tipo = 'aporte' AND r.aporte_id = a.id
        ORDER BY (r.origen = 'supervision') DESC, r.created_at
        LIMIT 1
      ) rs ON TRUE
      LEFT JOIN usuarios ru ON ru.id = rs.reportado_por
      WHERE a.id = $1
      LIMIT 1`,
    [id]
  );
  return result.rowCount ? result.rows[0] : null;
}

// GET: detalle de un aporte. Lo ven quien aportó, el creador y los revisores aceptados.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    const rootSession = await hasRootSession();
    if (!user && !rootSession) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });

    const row = await loadAporteWithCampaign(id);
    if (!row) return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 });

    const enCustodia = row.campaign_custodia_root_en != null;
    const esRootEnCustodia = enCustodia && rootSession;
    if (enCustodia && !esRootEnCustodia) {
      return NextResponse.json({ error: "La campaña está en custodia del SuperUsuario." }, { status: 403 });
    }

    const isOwner = user != null && Number(row.user_id) === Number(user.id);
    const isCampaignCreator = user != null && Number(row.campaign_creator_id) === Number(user.id);
    const reviewerResult = user ? await pool.query(
      `SELECT 1 FROM campana_revisores WHERE campana_id = $1 AND usuario_id = $2 AND estado = 'aceptado' LIMIT 1`,
      [row.campaign_id, user.id]
    ) : { rowCount: 0 };
    const isReviewer = (reviewerResult.rowCount ?? 0) > 0;
    if (!esRootEnCustodia && !isOwner && !isCampaignCreator && !isReviewer) {
      return NextResponse.json({ error: "No tienes permiso para ver este aporte" }, { status: 403 });
    }
    const canReview = esRootEnCustodia
      ? !tieneDecision(String(row.status)) && row.reporte_estado !== "pendiente"
      : !isOwner && (isCampaignCreator || isReviewer);
    const reporteBloqueaEdicion = row.reporte_origen === "supervision" && (row.reporte_estado !== "descartado" || !row.reporte_estado_anterior);
    const puedeEditar = isOwner && row.campaign_status !== "finalizada" && !reporteBloqueaEdicion && row.correccion_creador == null &&
      (row.status === "pendiente" || row.status === "espera_final" || row.status === "rechazado");

    // Al creador, si el dispositivo de un aporte anónimo ya está bloqueado en su campaña.
    const bloqueoId =
      isCampaignCreator && row.user_id == null && row.anonimo_id ? await bloqueoEnCampanaDelAporte(Number(row.id)) : null;

    // El revisor (que no es el creador ni quien aportó) no recibe el correo del participante.
    // La EXP del aporte, solo a quien aportó (RF-GAM-77, 88).
    const { participantEmail, expOtorgada, ...aporte } = mapAporte(row);
    return NextResponse.json({
      data: {
        ...aporte,
        canReview,
        ...((isOwner || isReviewer) && row.correccion_creador != null ? { correccionCreador: row.correccion_creador } : {}),
        ...(isCampaignCreator ? {
          puedeCorregirDecision: !isOwner && row.campaign_status !== "finalizada" &&
            row.first_pass_by_user_id != null && row.correccion_creador == null &&
            (row.status === "aceptado" || row.status === "rechazado") && row.reporte_estado !== "pendiente",
          correccionCreador: row.correccion_creador ?? null,
        } : {}),
        ...(isOwner ? {
          puedeEditar,
          puedeEliminar: !estaTerminada(row.campaign_status),
          reporteBloqueaEdicion,
          checklistSecciones: seccionesDelTipo(seccionesDesdeFila({
            checklist_secciones: row.campaign_checklist_secciones,
            collection_mode: row.campaign_collection_mode,
          }), String(row.file_type)),
          formatosDeDocumento: normalizarFormatosDeDocumento(row.formatos_de_documento),
        } : {}),
        ...(isOwner ? { expOtorgada } : {}),
        ...(isOwner || isCampaignCreator ? { participantEmail } : {}),
        ...(isCampaignCreator ? { dispositivoBloqueadoId: bloqueoId != null ? String(bloqueoId) : null } : {}),
        // "Reportar a supervisión": el revisor lo ve siempre; el creador, solo si lo hizo él (2026-10-30). El
        // de un revisor no se lo muestra (2026-10-15).
        ...(isReviewer || (user && isCampaignCreator && Number(row.reporte_por_id) === Number(user.id))
          ? { reporte: mapReporte(row) }
          : {}),
        // Si lo reportó un revisor, el creador solo sabe que ya está reportado (sin quién ni por qué), para
        // no ofrecerle un botón que termina en 409 (2026-10-31).
        ...(isCampaignCreator && !isReviewer
          ? { reportadoASupervision: row.reporte_en != null && Number(row.reporte_por_id) !== Number(user.id) }
          : {}),
        // Con la campaña finalizada, reportar ya no rechaza el aporte (rechazarPorReporte).
        ...(canReview ? { campanaFinalizada: row.campaign_status === "finalizada" } : {}),
      },
    });
  } catch (error) {
    console.error("Error obteniendo aporte", error);
    return NextResponse.json({ error: "No se pudo obtener el aporte" }, { status: 500 });
  }
}

// El creador y el revisor aceptado deciden un aporte pendiente. La corrección excepcional va por otra ruta.
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    const rootSession = await hasRootSession();
    if (!user && !rootSession) return NextResponse.json({ error: "Debes iniciar sesion" }, { status: 401 });

    const row = await loadAporteWithCampaign(id);
    if (!row) return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 });

    const enCustodia = row.campaign_custodia_root_en != null;
    const esRootEnCustodia = enCustodia && rootSession;
    if (enCustodia && !esRootEnCustodia) {
      return NextResponse.json({ error: "Solo el SuperUsuario puede revisar aportes de una campaña en custodia." }, { status: 403 });
    }
    if (!enCustodia && !user) {
      return NextResponse.json({ error: "El SuperUsuario solo revisa aportes de campañas en custodia." }, { status: 403 });
    }

    const isCampaignCreator = user != null && Number(row.campaign_creator_id) === Number(user.id);
    const reviewerResult = user ? await pool.query(
      `SELECT 1 FROM campana_revisores WHERE campana_id = $1 AND usuario_id = $2 AND estado = 'aceptado' LIMIT 1`,
      [row.campaign_id, user.id]
    ) : { rowCount: 0 };
    const isReviewer = (reviewerResult.rowCount ?? 0) > 0;
    const isOwner = user != null && row.user_id != null && Number(row.user_id) === Number(user.id);
    if (isOwner) {
      return NextResponse.json({ error: "No puedes revisar tu propio aporte" }, { status: 403 });
    }
    if (!esRootEnCustodia && !isCampaignCreator && !isReviewer) {
      return NextResponse.json({ error: "Solo el creador o un revisor aceptado puede revisar este aporte" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const status = String(body.status ?? "").trim().toLowerCase();
    const versionEsperada = Number(body.contenidoVersion);
    if (!Number.isInteger(versionEsperada) || versionEsperada < 1) {
      return NextResponse.json({ error: "Vuelve a cargar el aporte antes de decidir" }, { status: 400 });
    }
    if (!ALLOWED_STATUS.has(status)) {
      return NextResponse.json({ error: "status debe ser aceptado o rechazado" }, { status: 400 });
    }

    const rejectionReason = body.rejectionReason ?? body.rejection_reason ?? null;
    // De 1 a 5 estrellas (2026-10-31; antes bien, muy_bueno o excelente). Solo al aceptar
    // (2026-11-07, a pedido del usuario): un aporte rechazado no se califica y queda en NULL.
    const calificacion = status === "aceptado" ? calificacionDesde(body.calificacion) : null;
    if (status === "aceptado" && calificacion === null) {
      return NextResponse.json({ error: "calificacion debe ser un número entero de 1 a 5 (estrellas)" }, { status: 400 });
    }
    const comoRevisor = !esRootEnCustodia && isReviewer && !isCampaignCreator;
    // Una decisión no se cambia mediante la revisión ordinaria. El UPDATE lo vuelve
    // a comprobar, por si el creador y el revisor deciden a la vez.
    if (tieneDecision(String(row.status))) {
      return NextResponse.json({ error: "Este aporte ya tiene una decisión" }, { status: 409 });
    }
    if (row.reporte_estado === "pendiente") {
      return NextResponse.json({ error: "Este aporte tiene un reporte pendiente de supervisión" }, { status: 409 });
    }
    const motivoDeRechazo = String(rejectionReason ?? "").trim();
    if (status === "rechazado" && !motivoDeRechazo) {
      return NextResponse.json({ error: "rejectionReason es obligatorio al rechazar" }, { status: 400 });
    }
    if (status === "rechazado" && motivoDeRechazo === OTRO_MOTIVO) {
      return NextResponse.json(
        { error: "Escribe el motivo del rechazo en lugar de enviar la opción «Otro»" },
        { status: 400 },
      );
    }
    // Casilla "Contenido inapropiado" al rechazar: solo para aportes sin cuenta.
    const inapropiado = body.inapropiado === true;
    if (inapropiado && (status !== "rechazado" || row.user_id != null)) {
      return NextResponse.json({ error: "Solo un aporte anónimo rechazado se puede marcar como inapropiado" }, { status: 400 });
    }

    // first_pass_by guarda qué revisor decidió (el creador ve su nombre). Nunca sale del body.
    const nuevoEstado = status;
    const firstPassBy = esRootEnCustodia
      ? "SuperUsuario"
      : comoRevisor ? `${user!.nombre} ${user!.apellidos}`.trim() : row.first_pass_by ?? null;

    // El cambio y el recálculo de contadores van juntos, con la campaña bloqueada. La recompensa de gamificación
    // (EXP, contadores, bono, rango y medallas) va en la misma transacción, con su propio SAVEPOINT: si falla, la
    // aceptación se guarda igual y la recompensa se reintenta (lib/gamificacion/recompensas.ts).
    const client = await pool.connect();
    let result;
    let avisosDeProgreso: Awaited<ReturnType<typeof recompensarAporteAceptado>> = [];
    try {
      await client.query("BEGIN");
      await client.query(`SELECT 1 FROM campanas WHERE id = $1 FOR NO KEY UPDATE`, [row.campaign_id]);
      const estadoCustodia = await client.query<{ custodia_root_en: Date | null }>(
        `SELECT custodia_root_en FROM campanas WHERE id = $1`,
        [row.campaign_id],
      );
      if ((estadoCustodia.rows[0]?.custodia_root_en != null) !== esRootEnCustodia) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "La campaña cambió de estado de custodia. Recárgala antes de decidir." }, { status: 409 });
      }
      // El tope de aportes anónimos (lib/campanas/tope-anonimos.ts) no se revisa aquí: el pendiente ocupa su lugar desde
      // que se envió (lib/campanas/aportes-anonimos.ts) y aceptarlo no cambia la cuenta.
      result = await client.query(
        `UPDATE aportes SET
          status = $2,
          rejection_reason = $3,
          calificacion = $4,
          first_pass_by = $5,
          first_pass_by_user_id = $6,
          reviewed_at = NOW(),
          updated_at = NOW()
        WHERE id = $1 AND status = ANY($7::text[]) AND contenido_version = $8
        RETURNING *, ${columnasDeArchivo()}, ${columnaDeRespuestas()}`,
        [
          id,
          nuevoEstado,
          nuevoEstado === "rechazado" ? String(rejectionReason).trim() : null,
          calificacion,
          firstPassBy,
          esRootEnCustodia ? null : comoRevisor ? user!.id : row.first_pass_by_user_id,
          ESTADOS_SIN_DECISION,
          versionEsperada,
        ]
      );
      if (result.rowCount === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "El aporte cambió mientras lo revisabas. Recárgalo antes de decidir." }, { status: 409 });
      }
      await recalcularContadores(row.campaign_id, client);
      if (nuevoEstado === "aceptado" && row.user_id != null) avisosDeProgreso = await recompensarAporteAceptado(client, id);
      if (esRootEnCustodia) {
        await registrarAuditoria({
          actor: { tipo: "superusuario" },
          accion: "aporte.decidir_custodia",
          objetivo: { tipo: "campana", id: row.campaign_id },
          detalle: {
            aporteId: Number(id),
            estado: nuevoEstado,
            motivo: nuevoEstado === "rechazado" ? String(rejectionReason).trim() : null,
            calificacion,
          },
        }, client);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }

    // Un aporte aceptado tarde suma al periodo en que se envió (RF-GAM-41).
    if (nuevoEstado === "aceptado" && row.user_id != null) await actualizarMisiones(row.user_id, [row.submitted_at]);
    // Reto del día: con los 3 aportes aceptados el reto queda confirmado para el podio; con uno rechazado, no (patch 14).
    if (row.user_id != null) await revisarRetoDelAporte(row.user_id, id);
    // Aceptar es la decisión final: se quita la marca de inapropiado que pudo poner alguien antes.
    if (nuevoEstado === "aceptado") await quitarMarcaInapropiado(Number(id));
    // Si con este aporte la campaña pasó un hito de su meta, se avisa a quienes participan (en segundo plano).
    if (nuevoEstado === "aceptado") avisarAvanceDeCampana(row.campaign_id);
    const bloqueoGlobal = inapropiado && user ? (await marcarInapropiado(Number(id), Number(user.id))).bloqueoGlobal : false;

    // La decisión (del creador o del revisor) llega al participante. Un aporte anónimo no tiene a quién avisar.
    if (row.user_id != null && nuevoEstado !== String(row.status)) {
      const enlace = `/mis-aportes/${row.campaign_id}/${id}`;
      await notificar(
        nuevoEstado === "aceptado"
          ? {
              usuarioId: row.user_id,
              tipo: "aporte_aceptado",
              titulo: "Aporte aceptado",
              mensaje: `Tu aporte en "${row.campaign_name}" fue aceptado.`,
              campanaId: row.campaign_id,
              enlace,
              metadata: { aporteId: String(id) },
            }
          : {
              usuarioId: row.user_id,
              tipo: "aporte_rechazado",
              titulo: "Aporte rechazado",
              mensaje: `Tu aporte en "${row.campaign_name}" fue rechazado. Motivo: ${String(rejectionReason).trim()}`,
              campanaId: row.campaign_id,
              enlace,
              metadata: { aporteId: String(id), motivo: String(rejectionReason).trim() },
            },
      );
    }

    // Rango y medallas nuevos, después del aviso de la aceptación (RF-GAM-49, 61, 62).
    await enviarAvisos(avisosDeProgreso);
    // Sello de Confianza (2026-12-10): quien decide como revisor suma, acepte o rechace. Nunca lanza.
    if (comoRevisor && user) await evaluarProgresoDe(user.id);

    // Se relee: la marca de inapropiado pudo cambiar después del UPDATE.
    const final = inapropiado || nuevoEstado === "aceptado" ? (await loadAporteWithCampaign(id)) ?? result.rows[0] : result.rows[0];
    return NextResponse.json({
      message: bloqueoGlobal
        ? "Aporte actualizado. Ese dispositivo juntó varios aportes inapropiados y quedó bloqueado en toda la plataforma."
        : "Aporte actualizado",
      data: mapAporte(final),
    });
  } catch (error) {
    console.error("Error revisando aporte", error);
    return NextResponse.json({ error: "No se pudo actualizar el aporte" }, { status: 500 });
  }
}

// El aportador edita un pendiente o corrige y reenvía un rechazo normal. El archivo es opcional:
// si no llega uno nuevo, se conserva el anterior. Los reportes de supervisión bloquean esta vía.
export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  let archivoSubido: string | null = null;
  let nuevoGuardado: SavedUpload | null = null;
  let confirmado = false;
  let client: PoolClient | null = null;
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
    if (cuerpoDemasiadoGrande(request)) return NextResponse.json({ error: "El archivo es demasiado grande" }, { status: 413 });

    const row = await loadAporteWithCampaign(id);
    if (!row) return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 });
    if (row.campaign_custodia_root_en) {
      return NextResponse.json({ error: "La campaña está en custodia del SuperUsuario; no puedes editar este aporte." }, { status: 403 });
    }
    if (Number(row.user_id) !== Number(user.id)) {
      return NextResponse.json({ error: "Solo quien envió el aporte puede editarlo" }, { status: 403 });
    }
    if (row.campaign_status === "finalizada") {
      return NextResponse.json({ error: "La campaña ya finalizó" }, { status: 409 });
    }
    if (row.correccion_creador != null) {
      return NextResponse.json({ error: "La corrección del creador cerró este aporte. Puedes enviar uno nuevo a la campaña." }, { status: 409 });
    }
    const reporteBloquea = row.reporte_origen === "supervision" && (row.reporte_estado !== "descartado" || !row.reporte_estado_anterior);
    if (reporteBloquea || !["pendiente", "espera_final", "rechazado"].includes(String(row.status))) {
      return NextResponse.json({ error: "Este aporte no se puede editar en su estado actual" }, { status: 409 });
    }
    const multipart = request.headers.get("content-type")?.includes("multipart/form-data") === true;
    const formulario = multipart ? await leerFormulario(request) : null;
    if (multipart && !formulario) return NextResponse.json({ error: "Formulario inválido" }, { status: 400 });
    const body = formulario ?? await request.json().catch(() => ({}));
    const campo = (nombre: string) => formulario ? formulario.get(nombre) : (body as Record<string, unknown>)[nombre];
    const description = String(campo("description") ?? "").trim();
    const tipo = String(row.file_type) as TipoDeArchivo;
    const maximo = tipo === "texto" ? LARGO_MAXIMO_TITULO_DEL_TEXTO : LARGO_MAXIMO_DESCRIPCION;
    if (!description || description.length > maximo) {
      return NextResponse.json({ error: `La descripción debe tener entre 1 y ${maximo} caracteres` }, { status: 400 });
    }
    const versionEsperada = Number(campo("contenidoVersion"));
    if (!Number.isInteger(versionEsperada) || versionEsperada < 1) {
      return NextResponse.json({ error: "Vuelve a cargar el aporte antes de editarlo" }, { status: 400 });
    }
    const reenviar = String(campo("reenviar")) === "true";
    if ((row.status === "rechazado") !== reenviar) {
      return NextResponse.json({ error: row.status === "rechazado" ? "Confirma el reenvío a revisión" : "Este aporte ya está en revisión" }, { status: 400 });
    }
    const crudas = formulario ? formulario.getAll("caracteristicas").map(String)
      : Array.isArray((body as Record<string, unknown>).caracteristicas)
        ? ((body as Record<string, unknown>).caracteristicas as unknown[]).map(String) : [];
    const secciones = seccionesDesdeFila({
      checklist_secciones: row.campaign_checklist_secciones,
      collection_mode: row.campaign_collection_mode,
    });
    const seccionesVisibles = seccionesDelTipo(secciones, tipo);
    const caracteristicas = respuestasValidas(crudas, seccionesVisibles);
    const errorCaracteristicas = errorDeRespuestas(caracteristicas, seccionesVisibles);
    if (errorCaracteristicas) return NextResponse.json({ error: errorCaracteristicas }, { status: 400 });
    const formatos = normalizarFormatosDeDocumento(row.formatos_de_documento);
    const archivo = formulario?.get("file");
    const texto = formulario?.get("texto");
    const reemplazo = archivo instanceof File && archivo.size > 0
      ? archivo
      : tipo === "texto" && texto != null
        ? archivoDelTexto(null, { texto: String(texto), titulo: description, tipos: ["texto"] })
        : null;
    if (reemplazo && !(reemplazo instanceof File) && !reemplazo.ok) {
      return NextResponse.json({ error: reemplazo.error }, { status: 400 });
    }
    const file = reemplazo instanceof File ? reemplazo : reemplazo?.archivo ?? null;
    if (tipo !== "texto" && row.archivo_borrado_en && !file) {
      return NextResponse.json({ error: "El archivo anterior ya no está disponible. Elige uno nuevo para reenviar." }, { status: 400 });
    }
    if (file) {
      const errorArchivo = errorDeArchivo(file, [tipo], formatos);
      if (errorArchivo) return NextResponse.json({ error: errorArchivo }, { status: 400 });
      const subida = await guardarArchivoDelAporte(file, row.campaign_id, [tipo], formatos);
      if (!subida.ok) return NextResponse.json({ error: subida.error }, { status: 400 });
      if (subida.archivo.tipo !== tipo || !subida.archivo.guardado) {
        if (subida.archivo.guardado) await borrarArchivo(subida.archivo.guardado.relativePath);
        return NextResponse.json({ error: "El archivo nuevo debe ser del mismo tipo que el aporte" }, { status: 400 });
      }
      archivoSubido = subida.archivo.guardado.relativePath;
      nuevoGuardado = subida.archivo.guardado;
    }
    const caracteresDelTexto = file instanceof File && file !== archivo ? Array.from(await file.text()).length : null;
    client = await pool.connect();
    await client.query("BEGIN");
    const campana = await client.query<{ status: string; custodia_root_en: Date | null }>(
      `SELECT status, custodia_root_en FROM campanas WHERE id = $1 FOR NO KEY UPDATE`,
      [row.campaign_id],
    );
    const actual = await client.query<{ status: string; contenido_version: number; archivo_id: number | null; file_path: string }>(
      `SELECT a.status, a.contenido_version, a.archivo_id, ${columnasDeArchivo("a")}
       FROM aportes a WHERE a.id = $1 FOR UPDATE`, [id]);
    const vigente = actual.rows[0];
    const reporte = await client.query<{ estado: string; aporte_estado_anterior: unknown }>(
      `SELECT estado, aporte_estado_anterior FROM reportes WHERE tipo = 'aporte' AND origen = 'supervision' AND aporte_id = $1
       LIMIT 1`, [id]);
    const bloqueado = reporte.rows[0] && (reporte.rows[0].estado !== "descartado" || !reporte.rows[0].aporte_estado_anterior);
    if (!vigente || campana.rows[0]?.custodia_root_en || campana.rows[0]?.status === "finalizada" || bloqueado ||
        Number(vigente.contenido_version) !== versionEsperada || vigente.status !== row.status) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "El aporte cambió mientras lo editabas. Recarga la página." }, { status: 409 });
    }
    const archivoId = nuevoGuardado ? await registrarArchivo(client, nuevoGuardado, file instanceof File ? file.name : null) : null;
    const result = await client.query(
      `UPDATE aportes SET description = $2, archivo_id = COALESCE($3, archivo_id),
       caracteres_texto = CASE WHEN $3::int IS NULL THEN caracteres_texto ELSE $8::int END,
       status = CASE WHEN $4 THEN 'pendiente' ELSE status END,
       revisiones = CASE WHEN $4 THEN COALESCE(revisiones, '[]'::jsonb) ||
         jsonb_build_array(jsonb_build_object('estado', status, 'motivo', rejection_reason,
           'revisor', first_pass_by, 'revisorId', first_pass_by_user_id, 'revisadoEn', reviewed_at,
           'enviadoEn', submitted_at)) ELSE revisiones END,
       rejection_reason = CASE WHEN $4 THEN NULL ELSE rejection_reason END,
       calificacion = CASE WHEN $4 THEN NULL ELSE calificacion END,
       first_pass_by = CASE WHEN $4 THEN NULL ELSE first_pass_by END,
       first_pass_by_user_id = CASE WHEN $4 THEN NULL ELSE first_pass_by_user_id END,
       reviewed_at = CASE WHEN $4 THEN NULL ELSE reviewed_at END,
       submitted_at = CASE WHEN $4 THEN NOW() ELSE submitted_at END,
       contenido_version = contenido_version + 1, updated_at = NOW()
       WHERE id = $1 AND user_id = $5 AND contenido_version = $6 AND status = $7
       RETURNING *, ${columnasDeArchivo()}`,
      [id, description, archivoId, reenviar, user.id, versionEsperada, row.status, caracteresDelTexto],
    );
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "El aporte cambió mientras lo editabas. Recarga la página." }, { status: 409 });
    }
    await guardarRespuestas(client, { id, campanaId: row.campaign_id, tipo }, caracteristicas);
    if (archivoId && vigente.archivo_id) await client.query(`DELETE FROM archivos WHERE id = $1`, [vigente.archivo_id]);
    if (reenviar) await recalcularContadores(row.campaign_id, client);
    await client.query("COMMIT");
    confirmado = true;
    if (archivoId && vigente.file_path) await borrarArchivo(vigente.file_path).catch((error) => console.error("No se pudo borrar el archivo anterior", error));
    result.rows[0].caracteristicas = caracteristicas;
    return NextResponse.json({ message: reenviar ? "Aporte reenviado a revisión" : "Aporte actualizado", data: mapAporte(result.rows[0]) });
  } catch (error) {
    if (client && !confirmado) await client.query("ROLLBACK").catch(() => {});
    console.error("Error editando aporte", error);
    return NextResponse.json({ error: "No se pudo editar el aporte" }, { status: 500 });
  } finally {
    client?.release();
    if (!confirmado && archivoSubido) await borrarArchivo(archivoSubido).catch((error) => console.error("No se pudo borrar el archivo descartado", error));
  }
}

// DELETE: quien aportó puede eliminarlo hasta que termine la campaña. Desde el 2026-12-06 queda un registro en
// aportes_eliminados (quién, de qué campaña, tipo, estado, fechas y resumen) que solo ve el SuperUsuario en /aportes.
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  let client: PoolClient | undefined;

  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
    if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 });

    const { rows: [aporte] } = await pool.query<{ campaign_id: number; user_id: number | null }>(
      `SELECT campaign_id, user_id FROM aportes WHERE id = $1`,
      [id]
    );
    if (!aporte) return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 });

    if (aporte.user_id == null || String(aporte.user_id) !== String(user.id)) {
      return NextResponse.json({ error: "Solo quien envió el aporte puede eliminarlo" }, { status: 403 });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    const { rows: [campana] } = await client.query<{ status: string; custodia_root_en: Date | null }>(
      `SELECT status, custodia_root_en FROM campanas WHERE id = $1 FOR NO KEY UPDATE`,
      [aporte.campaign_id]
    );
    if (!campana) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 });
    }
    if (campana.custodia_root_en) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "La campaña está en custodia del SuperUsuario; no puedes eliminar este aporte." }, { status: 403 });
    }
    if (estaTerminada(campana.status)) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "No puedes eliminar aportes de una campaña finalizada" }, { status: 409 });
    }

    // Se lee el estado y el archivo vigentes bajo el mismo bloqueo que usan la revisión y la edición.
    const { rows: [vigente] } = await client.query<{ id: number; status: string; file_path: string; archivo_borrado_en: Date | null }>(
      `SELECT a.id, a.status, ${columnasDeArchivo("a")}
         FROM aportes a WHERE a.id = $1 AND a.user_id = $2 FOR UPDATE OF a`,
      [id, user.id]
    );
    if (!vigente) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Aporte no encontrado" }, { status: 404 });
    }

    await archivarAporteEliminado(client, id);
    await client.query(`DELETE FROM aportes WHERE id = $1`, [id]);
    if (vigente.status === "aceptado") {
      await client.query(
        `INSERT INTO audit_log (actor_tipo, actor_id, accion, objetivo_tipo, objetivo_id, detalle)
         VALUES ('usuario', $1, 'aporte.eliminar_aceptado', 'aporte', $2, $3::jsonb)`,
        [user.id, String(vigente.id), JSON.stringify({ campanaId: aporte.campaign_id })]
      );
    }
    await recalcularContadores(aporte.campaign_id, client);
    await client.query("COMMIT");

    if (vigente.status !== "aceptado" && vigente.file_path && !vigente.archivo_borrado_en) {
      await borrarArchivo(vigente.file_path).catch((error) => {
        console.error(`No se pudo borrar de MinIO el archivo del aporte ${id}`, error);
      });
    }

    return NextResponse.json({ message: "Aporte eliminado" });
  } catch (error) {
    await client?.query("ROLLBACK").catch(() => undefined);
    console.error("Error eliminando aporte", error);
    return NextResponse.json({ error: "No se pudo eliminar el aporte" }, { status: 500 });
  } finally {
    client?.release();
  }
}
