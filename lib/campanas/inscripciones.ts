// Inscripción a una campaña para aportar (2026-10-15, a pedido del usuario): la persona acepta una sola
// vez el acuerdo de confirmación y el de uso del aporte (lib/aportes/consentimiento.ts). Antes se
// aceptaban en una ventana en cada aporte. POST /api/aportes exige la inscripción y guarda su hora en
// aportes.consentimiento_en. Tabla campana_inscripciones (lib/db-schema.ts). La usan
// POST /api/campanas/[id]/inscripcion, GET /api/campanas?id= (viewer.inscrito) y POST /api/aportes.
// Sin cuenta (/c/[token]) no hay inscripción.

import { pool } from "@/lib/db";
import { registrarAuditoria } from "@/lib/auditoria";
import { errorDeConsentimiento } from "@/lib/aportes/consentimiento";
import { estaBaneadoDeCampana } from "@/lib/campanas/baneos";
import { actualizarMisiones } from "@/lib/gamificacion/misiones";
import { claveDeTematica, MAXIMO_DE_INTERESES } from "@/lib/tematicas/analizar";
import { resolverIntereses } from "@/lib/tematicas/catalogo";
import { tematicaDeCampana } from "@/lib/supervision/por-supervisar";

export type ResultadoDeInscripcion = { ok: true; tematica: string } | { ok: false; status: 400 | 403 | 404; error: string };

function incluyeInteres(intereses: string[], tematica: string): boolean {
  const clave = claveDeTematica(tematica);
  return intereses.some((nombre) => claveDeTematica(nombre) === clave);
}

async function interesDelCatalogo(tematica: string): Promise<string | null> {
  const resultado = await resolverIntereses([tematica]);
  return resultado.ok ? resultado.intereses[0] ?? null : null;
}

export async function sugerirInteresDeLaCampana(tematica: string, intereses: string[]): Promise<string | null> {
  if (!tematica || intereses.length >= MAXIMO_DE_INTERESES || incluyeInteres(intereses, tematica)) return null;
  return interesDelCatalogo(tematica);
}

/** Agrega únicamente la temática de la campaña en la que la persona ya aceptó los acuerdos. */
export async function agregarInteresDeLaInscripcion(campanaId: number, usuarioId: number, tematicaElegida: string) {
  const { rows } = await pool.query<{ tematica: string; tag?: string; intereses: string[] }>(
    `SELECT c.tematica, c.tag, u.intereses
     FROM campana_inscripciones i JOIN campanas c ON c.id = i.campana_id
     JOIN usuarios u ON u.id = i.usuario_id
     WHERE i.campana_id = $1 AND i.usuario_id = $2`,
    [campanaId, usuarioId],
  );
  const inscrita = rows[0];
  if (!inscrita) return { ok: false, status: 403, error: "Primero acepta los acuerdos de la campaña." } as const;

  const tematica = tematicaDeCampana(inscrita);
  if (claveDeTematica(tematica) !== claveDeTematica(tematicaElegida)) {
    return { ok: false, status: 409, error: "La temática de la campaña cambió." } as const;
  }
  if (incluyeInteres(inscrita.intereses, tematica)) return { ok: true } as const;
  const nombre = await interesDelCatalogo(tematica);
  if (!nombre) return { ok: false, status: 409, error: "Esta temática ya no está disponible para agregarla." } as const;

  const guardada = await pool.query(
    `UPDATE usuarios SET intereses = intereses || to_jsonb($2::text), updated_at = NOW()
     WHERE id = $1 AND NOT (intereses ? $2) AND jsonb_array_length(intereses) < $3`,
    [usuarioId, nombre, MAXIMO_DE_INTERESES],
  );
  if (guardada.rowCount) return { ok: true } as const;

  const perfil = await pool.query<{ intereses: string[] }>(`SELECT intereses FROM usuarios WHERE id = $1`, [usuarioId]);
  if (incluyeInteres(perfil.rows[0]?.intereses ?? [], nombre)) return { ok: true } as const;
  return { ok: false, status: 409, error: `Puedes guardar hasta ${MAXIMO_DE_INTERESES} intereses.` } as const;
}

/** Hora en que la persona aceptó los acuerdos de la campaña, o null si no está inscrita. */
export async function inscripcionDe(campanaId: number | string, usuarioId: number | string): Promise<Date | null> {
  const { rows } = await pool.query<{ aceptada_en: Date }>(
    `SELECT aceptada_en FROM campana_inscripciones WHERE campana_id = $1 AND usuario_id = $2`,
    [campanaId, usuarioId],
  );
  return rows[0]?.aceptada_en ?? null;
}

/** Inscribe a la persona con los dos acuerdos aceptados. Inscribirse otra vez no cambia nada. */
export async function inscribir(entrada: {
  campanaId: number;
  usuarioId: number;
  acuerdos: Record<string, unknown>;
}): Promise<ResultadoDeInscripcion> {
  const error = errorDeConsentimiento(entrada.acuerdos);
  if (error) return { ok: false, status: 400, error };

  const { rows } = await pool.query<{ creator_id: number; status: string; tematica: string; tag?: string }>(
    `SELECT creator_id, status, tematica, tag FROM campanas WHERE id = $1`,
    [entrada.campanaId],
  );
  const campana = rows[0];
  if (!campana || campana.status === "borrador") return { ok: false, status: 404, error: "Campaña no encontrada" };
  if (Number(campana.creator_id) === entrada.usuarioId) {
    return { ok: false, status: 403, error: "No puedes aportar en una campaña que creaste" };
  }
  if (campana.status !== "activa" && campana.status !== "pausada") {
    return { ok: false, status: 400, error: "Esta campaña no está recibiendo aportes" };
  }
  if (await estaBaneadoDeCampana(entrada.campanaId, entrada.usuarioId)) {
    return { ok: false, status: 403, error: "No puedes aportar en esta campaña porque estás baneado de ella" };
  }

  const guardada = await pool.query(
    `INSERT INTO campana_inscripciones (campana_id, usuario_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [entrada.campanaId, entrada.usuarioId],
  );
  if (guardada.rowCount) {
    await registrarAuditoria({
      actor: { tipo: "usuario", id: entrada.usuarioId },
      accion: "campana.inscribirse",
      objetivo: { tipo: "campana", id: entrada.campanaId },
    });
    await actualizarMisiones(entrada.usuarioId, [], { presente: true });
  }
  return { ok: true, tematica: tematicaDeCampana(campana) };
}
