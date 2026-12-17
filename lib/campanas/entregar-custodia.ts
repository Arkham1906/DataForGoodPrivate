// Entrega atómica de una campaña del creador a la custodia del SuperUsuario.

import { pool } from "@/lib/db";
import { registrarAuditoria } from "@/lib/auditoria";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { asegurarEnlaceVigente } from "@/lib/campanas/enlaces";
import { avisarCampanaEspecial } from "@/lib/notificaciones/campanas-por-interes";
import { errorDeReanudarAntesDeInicio, hasCampaignEnded, normalizeCampaignDate, normalizeCampaignTime } from "@/lib/campaign-date";
import { validarEntregaACustodia, validarReanudacionEnCustodia } from "@/lib/campanas/custodia-reglas";

export async function entregarCampanaACustodia(campanaId: number, creadorId: number, motivoSinProcesar: unknown) {
  const motivo = typeof motivoSinProcesar === "string" ? motivoSinProcesar.trim() : "";
  const client = await pool.connect();
  let anterior: { nombre: string; status: string; supervisorId: number | null } | undefined;

  try {
    await client.query("BEGIN");
    const { rows } = await client.query<{
      id: number;
      name: string;
      creator_id: number;
      status: string;
      supervisor_id: number | null;
      custodia_root_en: Date | null;
    }>(
      `SELECT id, name, creator_id, status, supervisor_id, custodia_root_en
         FROM campanas
        WHERE id = $1
        FOR UPDATE`,
      [campanaId],
    );
    const campana = rows[0];
    if (!campana || Number(campana.creator_id) !== creadorId) {
      await client.query("ROLLBACK");
      return { ok: false as const, status: 404, error: "No se encontró la campaña." };
    }
    if (campana.custodia_root_en) {
      await client.query("ROLLBACK");
      return { ok: false as const, status: 409, error: "La campaña ya está en custodia del SuperUsuario." };
    }

    const error = validarEntregaACustodia(campana.status, motivo);
    if (error) {
      await client.query("ROLLBACK");
      return { ok: false as const, status: 400, error };
    }

    anterior = {
      nombre: campana.name,
      status: campana.status,
      supervisorId: campana.supervisor_id == null ? null : Number(campana.supervisor_id),
    };

    await client.query(
      `UPDATE campanas
          SET status = 'pausada',
              pausa_por = CASE WHEN status = 'activa' THEN 'custodia' ELSE pausa_por END,
              pausa_motivo = CASE WHEN status = 'activa' THEN $2 ELSE pausa_motivo END,
              pausada_en = CASE WHEN status = 'activa' THEN NOW() ELSE pausada_en END,
              custodia_root_en = NOW(),
              custodia_root_motivo = $2,
              supervisor_id = NULL,
              supervisado_por_root = TRUE,
              ajustes_en = NULL,
              updated_at = NOW()
        WHERE id = $1 AND custodia_root_en IS NULL`,
      [campanaId, motivo],
    );

    await registrarAuditoria({
      actor: { tipo: "usuario", id: creadorId },
      accion: "campana.entregar_custodia",
      objetivo: { tipo: "campana", id: campanaId },
      detalle: {
        nombre: campana.name,
        estadoAnterior: campana.status,
        supervisorAnteriorId: campana.supervisor_id,
        motivo,
      },
    }, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }

  if (anterior?.supervisorId != null) {
    await notificar({
      usuarioId: anterior.supervisorId,
      tipo: "supervision_cambiada",
      titulo: "Ya no supervisas una campaña",
      mensaje: `«${anterior.nombre}» pasó a la custodia del SuperUsuario. Motivo: ${motivo}`,
      campanaId,
      enlace: `/campanas/${campanaId}`,
      metadata: { motivo },
    });
  }

  return { ok: true as const, mensaje: "La campaña quedó en custodia del SuperUsuario y está pausada." };
}

export async function reanudarCampanaEnCustodia(campanaId: number) {
  const client = await pool.connect();
  let campana: { name: string; creator_id: number; end_date: unknown; end_time: unknown; start_date: unknown; start_time: unknown; is_special: boolean } | undefined;

  try {
    await client.query("BEGIN");
    const resultado = await client.query<{
      name: string;
      creator_id: number;
      status: string;
      custodia_root_en: Date | null;
      end_date: unknown;
      end_time: unknown;
      start_date: unknown;
      start_time: unknown;
      is_special: boolean;
    }>(
      `SELECT c.name, c.creator_id, c.status, c.custodia_root_en, c.end_date, c.end_time, c.start_date, c.start_time,
              EXISTS (SELECT 1 FROM campana_especial ce WHERE ce.campana_id = c.id) AS is_special
         FROM campanas c
        WHERE c.id = $1
        FOR UPDATE`,
      [campanaId],
    );
    const fila = resultado.rows[0];
    if (!fila) {
      await client.query("ROLLBACK");
      return { ok: false as const, status: 404, error: "No se encontró la campaña." };
    }

    const error = validarReanudacionEnCustodia(fila.status, fila.custodia_root_en);
    if (error) {
      await client.query("ROLLBACK");
      return { ok: false as const, status: 409, error };
    }
    if (hasCampaignEnded(normalizeCampaignDate(fila.end_date), normalizeCampaignTime(fila.end_time))) {
      await client.query("ROLLBACK");
      return { ok: false as const, status: 400, error: "La fecha de cierre ya pasó: no se puede reanudar la campaña." };
    }
    const errorDeInicio = errorDeReanudarAntesDeInicio(fila.start_date, fila.start_time);
    if (errorDeInicio) {
      await client.query("ROLLBACK");
      return { ok: false as const, status: 400, error: errorDeInicio };
    }

    const actualizada = await client.query(
      `UPDATE campanas
          SET status = 'activa', updated_at = NOW()
        WHERE id = $1 AND status = 'pausada' AND custodia_root_en IS NOT NULL
        RETURNING id`,
      [campanaId],
    );
    if (actualizada.rowCount === 0) {
      await client.query("ROLLBACK");
      return { ok: false as const, status: 409, error: "La campaña cambió mientras tanto. Vuelve a cargar la página." };
    }

    campana = fila;
    await registrarAuditoria({
      actor: { tipo: "superusuario" },
      accion: "supervision.reanudar",
      objetivo: { tipo: "campana", id: campanaId },
      detalle: { nombre: fila.name, estadoAnterior: "pausada", estadoNuevo: "activa", enCustodia: true },
    }, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }

  await asegurarEnlaceVigente(campanaId);
  if (campana?.is_special) avisarCampanaEspecial(campanaId);
  if (campana) {
    await notificar({
      usuarioId: campana.creator_id,
      tipo: "campana_reanudada",
      titulo: "Tu campaña en custodia se reanudó",
      mensaje: `El SuperUsuario reanudó «${campana.name}». La campaña sigue en custodia y el SuperUsuario conserva su gestión y la revisión de los aportes.`,
      campanaId,
      enlace: `/mis-campanas/${campanaId}`,
    });
  }
  return { ok: true as const, mensaje: "Campaña reanudada; sigue en custodia del SuperUsuario." };
}
