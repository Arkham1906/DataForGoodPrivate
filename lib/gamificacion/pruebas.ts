// Herramientas de prueba de las misiones (2026-12-04). SOLO SERVIDOR y SOLO para quien prueba el módulo: están apagadas
// salvo que el entorno tenga PRUEBAS_DE_GAMIFICACION=1. Actúan únicamente sobre la cuenta con la sesión abierta.
//   reiniciar: borra las misiones diarias y semanales vigentes de la persona (con lo que dieron: el objeto sorpresa y su
//     lugar en el avatar) y las vuelve a armar con el sorteo normal. No devuelve la EXP ya ganada.
//   sorpresa: pone una misión sorpresa al azar esta semana (entre las que aún no ganó), con su aviso.
//   quitarSorpresas: borra todas las sorpresas de la persona y sus objetos, para repetir el flujo desde cero.
//   retoReiniciar: borra el reto de hoy (el de todos, se vuelve a sortear), lo que hizo la persona en él y el potenciador
//     que le dio. retoConfirmar / retoRechazar: dan por aceptados o rechazados los aportes del reto terminado de hoy (patch 14).
//     retoCerrarPodio: cierra ya el podio de hoy en vez de esperar a las 12:00 del día siguiente. retoPaso: cumple el siguiente paso del reto en curso sin aportar. retoVencer: acaba el reloj del reto.

import { pool } from "@/lib/db";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { actualizarMisiones } from "./misiones";
import { avanzarReto } from "./reto-del-dia";
import { cerrarPodioAhora } from "./reto-podio";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import { GRUPO_DE_LA_SORPRESA } from "./misiones-sorpresa";
import { TEXTOS } from "./textos";

export type AccionDePrueba = "reiniciar" | "sorpresa" | "quitarSorpresas" | "retoReiniciar" | "retoPaso" | "retoVencer" | "retoConfirmar" | "retoRechazar" | "retoCerrarPodio";
export const ACCIONES_DE_PRUEBA: readonly AccionDePrueba[] = ["reiniciar", "sorpresa", "quitarSorpresas", "retoReiniciar", "retoPaso", "retoVencer", "retoConfirmar", "retoRechazar", "retoCerrarPodio"];

export function pruebasHabilitadas(): boolean {
  return process.env.PRUEBAS_DE_GAMIFICACION === "1";
}

type Cliente = { query: typeof pool.query };

/** Borra instancias y deshace lo que entregaron las sorpresas (objeto y casilla del avatar). */
async function borrarInstancias(client: Cliente, usuarioId: number, filtro: string, parametros: unknown[] = []) {
  const { rows } = await client.query<{ id: string }>(`SELECT i.id::text AS id FROM mision_instancias i JOIN misiones m ON m.id = i.mision_id WHERE i.usuario_id = $1 AND ${filtro}`, [usuarioId, ...parametros]);
  if (rows.length === 0) return;
  const ids = rows.map((r) => r.id);
  const objetos = await client.query<{ objeto_id: number }>(
    `DELETE FROM usuario_objetos WHERE usuario_id = $1 AND clave_idempotencia = ANY($2::text[]) RETURNING objeto_id`,
    [usuarioId, ids.map((id) => `sorpresa:${id}`)],
  );
  const quitados = objetos.rows.map((o) => o.objeto_id);
  if (quitados.length > 0) {
    for (const casilla of ["cabeza_id", "cuello_id", "espalda_id", "mano_id", "compania_id"]) {
      await client.query(`UPDATE usuario_avatar SET ${casilla} = NULL WHERE usuario_id = $1 AND ${casilla} = ANY($2::int[])`, [usuarioId, quitados]);
    }
  }
  await client.query(`DELETE FROM mision_instancias WHERE id = ANY($1::bigint[])`, [ids]);
}

export async function ejecutarPrueba(usuarioId: number, accion: AccionDePrueba): Promise<string> {
  if (!pruebasHabilitadas()) throw new Error("Las herramientas de prueba están apagadas");
  if (accion === "retoReiniciar") {
    const fecha = hoyEnTepic();
    await pool.query(`DELETE FROM potenciadores WHERE clave_idempotencia LIKE $1`, [`reto:${fecha}:%`]);
    await pool.query(`DELETE FROM reto_dia WHERE fecha = $1`, [fecha]);
    return "Reto de hoy borrado: se vuelve a sortear al abrir Inicio.";
  }
  if (accion === "retoPaso") {
    await avanzarReto(usuarioId, "forzar");
    return "Siguiente paso del reto cumplido (si había uno en curso).";
  }
  if (accion === "retoConfirmar" || accion === "retoRechazar") {
    const columna = accion === "retoConfirmar" ? "confirmado_en" : "rechazado_en";
    const { rowCount } = await pool.query(
      `UPDATE reto_participaciones SET ${columna} = NOW() WHERE usuario_id = $1 AND fecha = $2 AND estado = 'terminado' AND confirmado_en IS NULL AND rechazado_en IS NULL`,
      [usuarioId, hoyEnTepic()],
    );
    return rowCount ? (accion === "retoConfirmar" ? "Reto de hoy confirmado (aportes aceptados)." : "Reto de hoy marcado con un aporte rechazado.") : "No hay un reto terminado sin revisar hoy.";
  }
  if (accion === "retoCerrarPodio") {
    await cerrarPodioAhora(hoyEnTepic());
    return "Podio de hoy cerrado ahora (en producción cierra a las 12:00 del día siguiente).";
  }
  if (accion === "retoVencer") {
    const { rowCount } = await pool.query(`UPDATE reto_participaciones SET vence_en = NOW() - interval '1 second' WHERE usuario_id = $1 AND estado = 'en_curso'`, [usuarioId]);
    return rowCount ? "Reloj del reto agotado." : "No hay un reto en curso.";
  }
  if (accion === "quitarSorpresas") {
    await borrarInstancias(pool, usuarioId, `m.grupo = $2`, [GRUPO_DE_LA_SORPRESA]);
    return "Sorpresas y objetos de sorpresa borrados.";
  }
  if (accion === "reiniciar") {
    await borrarInstancias(pool, usuarioId, `m.periodicidad IN ('diaria', 'semanal') AND i.periodo_inicio <= NOW() AND i.periodo_fin > NOW()`);
    await actualizarMisiones(usuarioId);
    return "Misiones de hoy y de esta semana reiniciadas.";
  }
  // Sorpresa: asegura la semana, quita la sorpresa sin completar de esta semana y pone otra al azar.
  await actualizarMisiones(usuarioId);
  await borrarInstancias(pool, usuarioId, `m.grupo = $2 AND i.completada_en IS NULL AND i.periodo_fin > NOW()`, [GRUPO_DE_LA_SORPRESA]);
  const { rows } = await pool.query<{ id: string; clave: string }>(
    `WITH semana AS (
       SELECT i.periodo_inicio, i.periodo_fin
         FROM mision_instancias i JOIN misiones m ON m.id = i.mision_id
        WHERE i.usuario_id = $1 AND m.periodicidad = 'semanal' AND i.periodo_inicio <= NOW() AND i.periodo_fin > NOW()
        LIMIT 1
     ), elegida AS (
       SELECT m.id, m.clave, (m.condicion->>'objetivo')::int AS objetivo
         FROM misiones m
        WHERE m.grupo = $2 AND m.activa
          AND NOT EXISTS (SELECT 1 FROM mision_instancias x WHERE x.usuario_id = $1 AND x.mision_id = m.id AND x.completada_en IS NOT NULL)
        ORDER BY random() LIMIT 1
     )
     INSERT INTO mision_instancias (usuario_id, mision_id, periodo_inicio, periodo_fin, objetivo, recompensa)
     SELECT $1, elegida.id, semana.periodo_inicio, semana.periodo_fin, elegida.objetivo, '{"tipo":"sorpresa"}'::jsonb
       FROM elegida, semana
     ON CONFLICT (usuario_id, mision_id, periodo_inicio) DO NOTHING
     RETURNING id::text AS id, (SELECT clave FROM elegida) AS clave`,
    [usuarioId, GRUPO_DE_LA_SORPRESA],
  );
  if (rows.length === 0) return "No hay sorpresa que poner: ya ganaste las 10 o falta la semana.";
  await notificar({
    usuarioId,
    tipo: "mision_sorpresa",
    titulo: TEXTOS.misiones.sorpresa.avisoTitulo,
    mensaje: TEXTOS.misiones.sorpresa.aviso,
    enlace: "/progreso/misiones",
  });
  return `Sorpresa puesta (${rows[0].clave}).`;
}
