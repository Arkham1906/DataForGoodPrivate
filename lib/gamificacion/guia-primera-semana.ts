// Guía de la primera semana (2026-12-05; lienzo «9. Semana de bienvenida», tableros D y E). Arma los 5 pasos a partir
// de las misiones de inicio vigentes (obtenerMisiones) y les pone su frase y su acción. Las acciones apuntan a lo que
// la persona ya hizo: la campaña que guardó (para inscribirse) o en la que se inscribió (para aportar); con
// temáticas de interés que tengan campañas activas, el primer paso abre «Campañas para ti»; sin ellas, Explorar.

import { pool } from "@/lib/db";
import { MISIONES_DEL_CATALOGO } from "./catalogos";
import { obtenerSemanaDeBienvenida } from "./bienvenida";
import { imagenDeListon, imagenDeMedalla } from "./recursos";
import { TEXTOS } from "./textos";
import { posicionEnLaGuia, type GuiaDePrimeraSemana, type PasoDeLaGuia } from "./guia-tipos";
import type { GrupoDeMisiones } from "./misiones";

const T = TEXTOS.guia;

type Campana = { id: number; nombre: string } | null;

function expDe(clave: string): number {
  const r = MISIONES_DEL_CATALOGO.find((m) => m.clave === clave)?.recompensa;
  return r && "cantidad" in r ? r.cantidad : 0;
}

/** null si no hay misiones de inicio vigentes (fuera de la semana de bienvenida). Nunca lanza. */
export async function obtenerGuia(usuarioId: number | string, inicio: GrupoDeMisiones): Promise<GuiaDePrimeraSemana | null> {
  if (inicio.misiones.length === 0) return null;
  try {
    const [destinosR, medallaR, semana] = await Promise.all([
      pool.query<{ guardada: Campana; inscrita: Campana; para_ti: boolean }>(
        `SELECT
           (SELECT json_build_object('id', c.id, 'nombre', c.name)
              FROM campanas_guardadas g JOIN campanas c ON c.id = g.campana_id
             WHERE g.usuario_id = $1 AND c.status = 'activa'
               AND NOT EXISTS (SELECT 1 FROM campana_inscripciones ci WHERE ci.campana_id = c.id AND ci.usuario_id = $1)
             ORDER BY g.created_at DESC LIMIT 1) AS guardada,
           (SELECT json_build_object('id', c.id, 'nombre', c.name)
              FROM campana_inscripciones ci JOIN campanas c ON c.id = ci.campana_id
             WHERE ci.usuario_id = $1 AND c.status = 'activa'
             ORDER BY ci.aceptada_en DESC LIMIT 1) AS inscrita,
           EXISTS (SELECT 1 FROM usuarios u, campanas c
                    WHERE u.id = $1 AND c.status = 'activa'
                      AND lower(c.tematica) IN (SELECT lower(t) FROM jsonb_array_elements_text(COALESCE(u.intereses, '[]'::jsonb)) t)) AS para_ti`,
        [usuarioId],
      ),
      pool.query<{ nivel: number }>(
        `SELECT mu.nivel_actual AS nivel FROM medallas_usuario mu JOIN medallas m ON m.id = mu.medalla_id
          WHERE mu.usuario_id = $1 AND m.clave = 'primeros_pasos' AND mu.nivel_actual > 0`,
        [usuarioId],
      ),
      obtenerSemanaDeBienvenida(usuarioId),
    ]);
    const { guardada, inscrita, para_ti: paraTi } = destinosR.rows[0] ?? { guardada: null, inscrita: null, para_ti: false };
    const explorar = paraTi ? { texto: T.paraTi, href: "/campanas?pestana=paraTi" } : { texto: T.explorar, href: "/campanas" };
    const campanaParaAportar = inscrita ?? guardada;

    const accionDe = (clave: string): PasoDeLaGuia["accion"] => {
      switch (clave) {
        case "i_inscripcion":
          return guardada ? { texto: T.verCampana(guardada.nombre), href: `/campanas/${guardada.id}` } : explorar;
        case "i_dos_dias":
          return { texto: T.racha, href: "/progreso#resumen-racha" };
        case "i_primer_aporte":
          return campanaParaAportar
            ? { texto: T.aportarA(campanaParaAportar.nombre), href: `/campanas/${campanaParaAportar.id}/aportar` }
            : explorar;
        case "i_primer_aceptado":
          return { texto: T.misAportes, href: "/mis-aportes" };
        default:
          return explorar;
      }
    };

    const pasos: PasoDeLaGuia[] = [...inicio.misiones]
      .sort((a, b) => posicionEnLaGuia(a.clave) - posicionEnLaGuia(b.clave))
      .map((m) => ({
        id: m.id,
        clave: m.clave,
        nombre: m.nombre,
        completada: m.completada,
        progreso: m.progreso,
        objetivo: m.objetivo,
        exp: expDe(m.clave),
        porQue: T.porQue[m.clave] ?? "",
        accion: accionDe(m.clave),
      }));
    const actual = pasos.findIndex((p) => !p.completada);
    const medalla = medallaR.rows.length > 0
      ? { imagen: imagenDeMedalla("primeros_pasos", 1, "Huellas", 128), liston: imagenDeListon("oro", 128) }
      : null;
    return {
      pasos,
      actual: actual === -1 ? null : actual,
      expRecibida: pasos.filter((p) => p.completada).reduce((s, p) => s + p.exp, 0),
      expTotal: pasos.reduce((s, p) => s + p.exp, 0),
      semana,
      medalla,
    };
  } catch (error) {
    console.error(`Error armando la guía de la primera semana del usuario ${usuarioId}`, error);
    return null;
  }
}
