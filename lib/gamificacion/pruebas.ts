// Herramientas de prueba de las misiones (2026-12-04). SOLO SERVIDOR y SOLO para quien prueba el módulo: están apagadas
// salvo que el entorno tenga PRUEBAS_DE_GAMIFICACION=1. Actúan únicamente sobre la cuenta con la sesión abierta.
//   reiniciar: borra las misiones diarias y semanales vigentes de la persona (con lo que dieron: el objeto sorpresa y su
//     lugar en el avatar) y las vuelve a armar con el sorteo normal. No devuelve la EXP ya ganada.
//   sorpresa: pone una misión sorpresa al azar esta semana (entre las que aún no ganó), con su aviso.
//   quitarSorpresas: borra todas las sorpresas de la persona y sus objetos, para repetir el flujo desde cero.
//   retoReiniciar: borra el reto de hoy, lo que hizo la persona en él y la recompensa que le dio (v2, 2026-12-06).
//     retoConfirmar: da por confirmado el reto de hoy (racha de retos y medalla Retador, sin tocar aportes).
//     retoCerrarPodio: cierra ya el podio de hoy en vez de esperar a las 12:00 del día siguiente. retoPaso: cumple la misión de
//     ahora sin aportar (no cuenta para el podio). retoVencer: acaba el reloj del reto.

import { pool } from "@/lib/db";
import { notificar } from "@/lib/notificaciones/notificaciones";
import { actualizarMisiones } from "./misiones";
import { avanzarReto } from "./reto-del-dia";
import { cerrarPodioAhora } from "./reto-podio";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import { GRUPO_DE_LA_SORPRESA } from "./misiones-sorpresa";
import { TEXTOS } from "./textos";
import { evaluarProgresoDe } from "./evaluacion";
import { entregarObjetosDeMisiones, mantenerPotenciadores } from "./inventario";
import { actualizarRacha } from "./racha";
import { borrarPerfilDeGamificacion } from "./baja-de-cuenta";
import { etapaVisual, proximoCambioDeEtapa } from "./avatar-figura";
import { rutaDePantalla } from "./pantallas-de-progreso";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import type { CambioDeRacha } from "./celebraciones-tipos";

// Panel flotante (2026-12-05): rango, EXP, potenciador, protector, racha, medallas, avatar, semana de bienvenida y
// restablecer la cuenta. Los marcados «atajo» fuerzan el resultado sin cumplir los requisitos: las cifras quedan
// por debajo de lo que piden (con «Restablecer» se vuelve a un estado limpio).

export const ACCIONES_DE_PRUEBA = [
  "reiniciar", "semanalesCompletar", "sorpresa", "quitarSorpresas",
  "retoReiniciar", "retoPaso", "retoVencer", "retoConfirmar", "retoCerrarPodio",
  "rangoSubir", "rangoReiniciar", "avatarEtapa",
  "expSumar",
  "potenciadorGanar", "potenciadorGuardar", "potenciadorTerminar",
  "protectorGanar", "protectorGastar",
  "rachaMasUno",
  "medallaSubir", "primerosPasos",
  "objetosTodos", "objetosQuitar",
  "bienvenidaEmpezar", "bienvenidaTerminar", "bienvenidaCelebracion",
  "restablecer",
] as const;
export type AccionDePrueba = (typeof ACCIONES_DE_PRUEBA)[number];

/** Lo que devuelve una prueba: el mensaje y, si cambió la racha, el cambio para su celebración. */
export type ResultadoDePrueba = { mensaje: string; racha?: CambioDeRacha | null };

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

async function pruebaDeMisiones(usuarioId: number, accion: AccionDePrueba): Promise<string> {
  if (accion === "retoReiniciar") {
    const fecha = hoyEnTepic();
    await pool.query(
      `DELETE FROM potenciadores WHERE clave_idempotencia IN (SELECT 'reto:r' || id FROM reto_participaciones WHERE usuario_id = $1 AND fecha = $2)`,
      [usuarioId, fecha],
    );
    await pool.query(`DELETE FROM reto_participaciones WHERE usuario_id = $1 AND fecha = $2`, [usuarioId, fecha]);
    return "Tu reto de hoy se borró: puedes volver a empezarlo.";
  }
  if (accion === "retoPaso") {
    await avanzarReto(usuarioId, "forzar");
    return "Reto de ahora cumplido (si había un reto en curso).";
  }
  if (accion === "retoConfirmar") {
    const { rowCount } = await pool.query(
      `UPDATE reto_participaciones SET confirmado_en = NOW()
        WHERE usuario_id = $1 AND fecha = $2 AND estado IN ('en_curso', 'terminado') AND confirmado_en IS NULL`,
      [usuarioId, hoyEnTepic()],
    );
    return rowCount ? "Reto de hoy confirmado (cuenta para la racha de retos)." : "No hay un reto de hoy sin confirmar.";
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
  if (accion === "semanalesCompletar") {
    // Atajo (2026-12-17): completa los retos semanales de esta semana sin la sorpresa, para ver el dragón. No da su EXP.
    await actualizarMisiones(usuarioId);
    const { rowCount } = await pool.query(
      `UPDATE mision_instancias i SET progreso = i.objetivo, completada_en = NOW()
         FROM misiones m
        WHERE m.id = i.mision_id AND i.usuario_id = $1 AND m.periodicidad = 'semanal' AND m.grupo IS DISTINCT FROM $2
          AND i.periodo_inicio <= NOW() AND i.periodo_fin > NOW() AND i.completada_en IS NULL`,
      [usuarioId, GRUPO_DE_LA_SORPRESA],
    );
    return rowCount ? `Atajo: ${rowCount} ${rowCount === 1 ? "reto semanal completado" : "retos semanales completados"}. El dragón ya vuela contigo.` : "Los retos semanales de esta semana ya estaban completos.";
  }
  if (accion === "reiniciar") {
    await borrarInstancias(pool, usuarioId, `m.periodicidad IN ('diaria', 'semanal') AND i.periodo_inicio <= NOW() AND i.periodo_fin > NOW()`);
    await actualizarMisiones(usuarioId);
    return "Retos de hoy y de esta semana reiniciados.";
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

// ─────────────────────────── Panel de pruebas (2026-12-05) ───────────────────────────

const pasoDeDia = (dia: string, delta: number) => {
  const f = new Date(`${dia}T12:00:00Z`);
  f.setUTCDate(f.getUTCDate() + delta);
  return f.toISOString().slice(0, 10);
};

/** Atajo: registra los rangos indicados como alcanzados (con sus recompensas) sin cumplir los requisitos. */
async function subirRangosHasta(usuarioId: number, destino: number): Promise<string> {
  const { rows: actual } = await pool.query<{ rango: number }>(`SELECT rango_actual AS rango FROM usuario_progreso WHERE usuario_id = $1`, [usuarioId]);
  const desde = actual[0]?.rango ?? 1;
  const { rows: rangos } = await pool.query<{
    numero: number; nombre: string; req_exp: number; req_aportes: number; req_excelentes: number;
    req_excepcionales: number; req_racha: number; req_misiones: number;
  }>(`SELECT numero, nombre, req_exp, req_aportes, req_excelentes, req_excepcionales, req_racha, req_misiones
        FROM rangos WHERE numero > $1 AND numero <= $2 ORDER BY numero`, [desde, destino]);
  if (rangos.length === 0) return "Ya estás en el último rango.";
  for (const r of rangos) {
    const recompensas: Record<string, unknown>[] = [];
    if (etapaVisual(r.numero) > etapaVisual(r.numero - 1)) recompensas.push({ tipo: "etapa_avatar", etapa: etapaVisual(r.numero) });
    recompensas.push({ tipo: "insignia", rango: r.numero });
    const objeto = await pool.query<{ id: number; nombre: string }>(`SELECT id, nombre FROM objetos WHERE rango_exclusivo = $1 AND activo`, [r.numero]);
    if (objeto.rows[0]) recompensas.push({ tipo: "coleccionable", objetoId: objeto.rows[0].id, nombre: objeto.rows[0].nombre });
    const requisitos = { exp: r.req_exp, aportes: r.req_aportes, excelentes: r.req_excelentes, excepcionales: r.req_excepcionales, racha: r.req_racha, misiones: r.req_misiones };
    await pool.query(
      `INSERT INTO rango_ascensos (usuario_id, rango, requisitos, recompensas) VALUES ($1, $2, $3::jsonb, $4::jsonb)
       ON CONFLICT (usuario_id, rango) DO NOTHING`,
      [usuarioId, r.numero, JSON.stringify(requisitos), JSON.stringify(recompensas)],
    );
  }
  const final = rangos[rangos.length - 1];
  await pool.query(`UPDATE usuario_progreso SET rango_actual = GREATEST(rango_actual, $2), actualizado_en = NOW() WHERE usuario_id = $1`, [usuarioId, final.numero]);
  await notificar({
    usuarioId,
    tipo: "rango_ascenso",
    titulo: TEXTOS.avisos.rangoTitulo,
    mensaje: TEXTOS.avisos.rango(final.numero, final.nombre),
    enlace: rutaDePantalla("trayectoria") ?? "/progreso",
    metadata: { rango: final.numero, rangos: rangos.map((r) => r.numero) },
  });
  // Entrega los coleccionables de rango y revisa medallas, como tras un ascenso normal.
  await evaluarProgresoDe(usuarioId);
  return `Atajo: subiste al rango ${final.numero} (${final.nombre}).`;
}

/**
 * Como si completaras una misión difícil (2026-12-05): una instancia ya cerrada de una semanal difícil con el objeto como
 * recompensa, y la entrega real de objetos. Así salen su celebración y, con el inventario lleno, la ventana para decidir.
 * Queda en el historial de misiones como completada. Hoy las difíciles están dadas de baja (3 dic): se usa una aunque esté
 * inactiva, solo como origen del objeto.
 */
async function ganarObjetoDeMision(usuarioId: number, objeto: "potenciador" | "protector"): Promise<string> {
  const { rows } = await pool.query<{ id: number; objetivo: number }>(
    `SELECT id, COALESCE((condicion->>'objetivo')::int, 1) AS objetivo FROM misiones
      WHERE periodicidad = 'semanal' AND recompensa->>'tipo' = 'sorteo' ORDER BY activa DESC, id LIMIT 1`,
  );
  const mision = rows[0];
  if (!mision) return "No hay un reto difícil en el catálogo.";
  await pool.query(
    `INSERT INTO mision_instancias (usuario_id, mision_id, periodo_inicio, periodo_fin, objetivo, progreso, completada_en, recompensa)
     VALUES ($1, $2, NOW() - interval '2 minutes', NOW() - interval '1 minute', $3, $3, NOW(), $4::jsonb)`,
    [usuarioId, mision.id, mision.objetivo, JSON.stringify({ tipo: objeto })],
  );
  const porDecidir = await entregarObjetosDeMisiones(usuarioId, { presente: true });
  return porDecidir.length > 0
    ? `Ganaste un ${objeto}, pero no cabe: sale la ventana para decidir.`
    : `Ganaste un ${objeto} con un reto difícil de prueba.`;
}

async function insertarPotenciador(usuarioId: number, estado: "espera" | "guardado"): Promise<void> {
  await pool.query(
    `INSERT INTO potenciadores (usuario_id, estado, origen, obtenido_en, clave_idempotencia)
     VALUES ($1, $2, 'prueba', NOW(), $3)`,
    [usuarioId, estado, `prueba:potenciador:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`],
  );
}

async function enTransaccion(fn: (client: Cliente) => Promise<void>): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await fn(client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function pruebaDelPanel(usuarioId: number, accion: AccionDePrueba, opciones: { medalla?: string }): Promise<ResultadoDePrueba> {
  switch (accion) {
    case "rangoSubir": {
      const { rows } = await pool.query<{ rango: number }>(`SELECT rango_actual AS rango FROM usuario_progreso WHERE usuario_id = $1`, [usuarioId]);
      return { mensaje: await subirRangosHasta(usuarioId, (rows[0]?.rango ?? 1) + 1) };
    }
    case "avatarEtapa": {
      const { rows } = await pool.query<{ rango: number }>(`SELECT rango_actual AS rango FROM usuario_progreso WHERE usuario_id = $1`, [usuarioId]);
      const siguiente = proximoCambioDeEtapa(rows[0]?.rango ?? 1);
      if (!siguiente) return { mensaje: "El avatar ya está en su última etapa." };
      return { mensaje: await subirRangosHasta(usuarioId, siguiente) };
    }
    case "rangoReiniciar": {
      await pool.query(`DELETE FROM rango_ascensos WHERE usuario_id = $1`, [usuarioId]);
      await pool.query(`UPDATE usuario_progreso SET rango_actual = 1, actualizado_en = NOW() WHERE usuario_id = $1`, [usuarioId]);
      return { mensaje: "Volviste al rango 1. Con tu siguiente evaluación subes al rango que piden tus cifras reales." };
    }
    case "expSumar": {
      await enTransaccion(async (c) => {
        await c.query(
          `INSERT INTO exp_movimientos (usuario_id, tipo, exp, motivo, clave_idempotencia)
           VALUES ($1, 'ajuste_admin', 100, 'Prueba: +100 EXP', $2)`,
          [usuarioId, `prueba:exp:${Date.now()}`],
        );
        await c.query(`UPDATE usuario_progreso SET exp_total = exp_total + 100, actualizado_en = NOW() WHERE usuario_id = $1`, [usuarioId]);
      });
      await evaluarProgresoDe(usuarioId);
      return { mensaje: "+100 EXP (ajuste). Si ya cumplías lo demás, subes de rango." };
    }
    case "potenciadorGanar":
      return { mensaje: await ganarObjetoDeMision(usuarioId, "potenciador") };
    case "potenciadorGuardar": {
      await insertarPotenciador(usuarioId, "guardado");
      return { mensaje: "Potenciador guardado (sin reto): se activa al volver a cargar con la app abierta." };
    }
    case "potenciadorTerminar": {
      const { rowCount } = await pool.query(
        `UPDATE potenciadores SET vence_en = NOW() - interval '1 second' WHERE usuario_id = $1 AND estado = 'activo'`,
        [usuarioId],
      );
      await mantenerPotenciadores(pool, usuarioId, true);
      return { mensaje: rowCount ? "Potenciador activo terminado; si había otro en espera, se activa." : "No hay un potenciador activo." };
    }
    case "protectorGanar":
      return { mensaje: await ganarObjetoDeMision(usuarioId, "protector") };
    case "protectorGastar": {
      // Atajo: gasta uno como si ayer no hubieras aportado, con su aviso; la racha no cambia.
      const { rows } = await pool.query<{ protectores: number; racha: number }>(
        `UPDATE usuario_progreso SET protectores = protectores - 1 WHERE usuario_id = $1 AND protectores > 0
         RETURNING protectores, racha_actual AS racha`,
        [usuarioId],
      );
      if (!rows[0]) return { mensaje: "No tienes protectores." };
      const ayer = pasoDeDia(hoyEnTepic(), -1);
      await pool.query(
        `INSERT INTO racha_eventos (usuario_id, tipo, dia, clave_idempotencia) VALUES ($1, 'protector_consumido', $2::date, $3)`,
        [usuarioId, ayer, `prueba:protector:${Date.now()}`],
      );
      await notificar({
        usuarioId,
        tipo: "protector_consumido",
        titulo: TEXTOS.inventario.protectorUsadoTitulo,
        mensaje: TEXTOS.inventario.protectorUsadoMensaje(ayer, rows[0].racha, rows[0].protectores),
        enlace: rutaDePantalla("resumen") ?? "/progreso",
        metadata: { dia: ayer },
      });
      return { mensaje: `Atajo: protector gastado (quedan ${rows[0].protectores}).` };
    }
    case "rachaMasUno": {
      // Agrega como confirmado el día anterior al inicio de la racha (o hoy, sin racha) y la recalcula.
      const hoy = hoyEnTepic();
      const { rows } = await pool.query<{ dia: string }>(
        `SELECT DISTINCT to_char(submitted_at AT TIME ZONE $2, 'YYYY-MM-DD') AS dia FROM aportes WHERE user_id = $1
         UNION SELECT to_char(dia, 'YYYY-MM-DD') FROM racha_dias WHERE usuario_id = $1 AND estado IN ('confirmado', 'protegido')`,
        [usuarioId, ZONA_DE_CAMPANAS],
      );
      const dias = new Set(rows.map((r) => r.dia));
      let fin = dias.has(hoy) ? hoy : dias.has(pasoDeDia(hoy, -1)) ? pasoDeDia(hoy, -1) : null;
      let nuevo = hoy;
      if (fin) {
        while (dias.has(pasoDeDia(fin, -1))) fin = pasoDeDia(fin, -1);
        nuevo = pasoDeDia(fin, -1);
      }
      await pool.query(
        `INSERT INTO racha_dias (usuario_id, dia, estado) VALUES ($1, $2::date, 'confirmado')
         ON CONFLICT (usuario_id, dia) DO UPDATE SET estado = 'confirmado', actualizado_en = NOW()`,
        [usuarioId, nuevo],
      );
      const racha = await actualizarRacha(usuarioId);
      await evaluarProgresoDe(usuarioId);
      return { mensaje: `Racha +1 (día ${nuevo} contado).`, racha };
    }
    case "medallaSubir": {
      const clave = opciones.medalla ?? "";
      const { rows } = await pool.query<{ id: number; nombre: string; nivel: number; total: number }>(
        `SELECT m.id, m.nombre, COALESCE(mu.nivel_actual, 0)::int AS nivel,
                (SELECT COUNT(*) FROM medalla_niveles n WHERE n.medalla_id = m.id)::int AS total
           FROM medallas m LEFT JOIN medallas_usuario mu ON mu.medalla_id = m.id AND mu.usuario_id = $1
          WHERE m.clave = $2 AND m.activa`,
        [usuarioId, clave],
      );
      const m = rows[0];
      if (!m) return { mensaje: "Elige una medalla." };
      if (m.nivel >= m.total) return { mensaje: `${m.nombre} ya está en su nivel máximo.` };
      const nivel = m.nivel + 1;
      await pool.query(
        `INSERT INTO medallas_usuario (usuario_id, medalla_id, nivel_actual, valor_actual, actualizado_en) VALUES ($1, $2, $3, 0, NOW())
         ON CONFLICT (usuario_id, medalla_id) DO UPDATE SET nivel_actual = EXCLUDED.nivel_actual, actualizado_en = NOW()`,
        [usuarioId, m.id, nivel],
      );
      await pool.query(`INSERT INTO medalla_ascensos (usuario_id, medalla_id, nivel) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [usuarioId, m.id, nivel]);
      const nombre = await pool.query<{ nombre: string }>(`SELECT nombre FROM medalla_niveles WHERE medalla_id = $1 AND nivel = $2`, [m.id, nivel]);
      await notificar({
        usuarioId,
        tipo: "medalla_nivel",
        titulo: TEXTOS.avisos.logroTitulo(m.nombre),
        mensaje: TEXTOS.avisos.medalla(nombre.rows[0]?.nombre ?? `Nivel ${nivel}`, ""),
        enlace: rutaDePantalla("medallas") ?? "/progreso",
        metadata: { medalla: clave, nivel },
      });
      return { mensaje: `Atajo: ${m.nombre} subió al nivel ${nivel}.` };
    }
    case "primerosPasos":
      return pruebaDelPanel(usuarioId, "medallaSubir", { medalla: "primeros_pasos" });
    case "objetosTodos": {
      const { rowCount } = await pool.query(
        `INSERT INTO usuario_objetos (usuario_id, objeto_id, clave_idempotencia)
         -- La clave lleva la cuenta (2026-12-17): clave_idempotencia es única en toda la tabla, así que sin ella solo
         -- la primera cuenta que usaba el panel recibía los objetos y las demás se quedaban con «0 objetos».
         SELECT $1::int, o.id, 'prueba:objeto:' || $1::int || ':' || o.id FROM objetos o
          WHERE o.activo AND NOT EXISTS (SELECT 1 FROM usuario_objetos u WHERE u.usuario_id = $1::int AND u.objeto_id = o.id)
         ON CONFLICT DO NOTHING`,
        [usuarioId],
      );
      return { mensaje: `${rowCount ?? 0} objetos desbloqueados.` };
    }
    case "objetosQuitar": {
      const { rows } = await pool.query<{ objeto_id: number }>(`DELETE FROM usuario_objetos WHERE usuario_id = $1 RETURNING objeto_id`, [usuarioId]);
      const ids = rows.map((r) => r.objeto_id);
      if (ids.length > 0) {
        for (const casilla of ["cabeza_id", "cuello_id", "espalda_id", "mano_id", "compania_id"]) {
          await pool.query(`UPDATE usuario_avatar SET ${casilla} = NULL WHERE usuario_id = $1 AND ${casilla} = ANY($2::int[])`, [usuarioId, ids]);
        }
      }
      return { mensaje: `${ids.length} objetos quitados (los de rango vuelven con «Subir un rango» o el siguiente ascenso).` };
    }
    case "bienvenidaEmpezar": {
      await pool.query(`DELETE FROM mision_instancias i USING misiones m WHERE m.id = i.mision_id AND i.usuario_id = $1 AND m.periodicidad = 'inicio'`, [usuarioId]);
      await pool.query(`UPDATE usuarios SET primer_inicio_sesion_en = date_trunc('second', NOW()), bienvenida_celebrada_en = NULL WHERE id = $1`, [usuarioId]);
      await pool.query(`DELETE FROM medalla_ascensos a USING medallas m WHERE m.id = a.medalla_id AND a.usuario_id = $1 AND m.clave = 'primeros_pasos'`, [usuarioId]);
      await pool.query(`DELETE FROM medallas_usuario u USING medallas m WHERE m.id = u.medalla_id AND u.usuario_id = $1 AND m.clave = 'primeros_pasos'`, [usuarioId]);
      await actualizarMisiones(usuarioId);
      return { mensaje: "Semana de bienvenida desde ahora: retos de inicio nuevos, celebración pendiente y sin Primeros Pasos." };
    }
    case "bienvenidaTerminar": {
      await pool.query(`UPDATE usuarios SET primer_inicio_sesion_en = NOW() - interval '7 days 1 second' WHERE id = $1`, [usuarioId]);
      return { mensaje: "Semana de bienvenida terminada." };
    }
    case "bienvenidaCelebracion": {
      await pool.query(`UPDATE usuarios SET bienvenida_celebrada_en = NULL WHERE id = $1`, [usuarioId]);
      return { mensaje: "La celebración de bienvenida vuelve a salir (solo dentro de la semana)." };
    }
    case "restablecer": {
      await enTransaccion(async (c) => {
        // El enfoque se conserva: sin él saldría la ventana obligatoria para elegirlo.
        const { rows } = await c.query<{ enfoque: string | null }>(`SELECT enfoque FROM usuarios WHERE id = $1`, [usuarioId]);
        await borrarPerfilDeGamificacion(c, usuarioId);
        await c.query(`UPDATE usuarios SET enfoque = $2 WHERE id = $1`, [usuarioId, rows[0]?.enfoque ?? null]);
        await c.query(`INSERT INTO usuario_progreso (usuario_id) VALUES ($1) ON CONFLICT DO NOTHING`, [usuarioId]);
      });
      return { mensaje: "Progreso de gamificación borrado: rango 1, 0 EXP, sin medallas, objetos ni racha. Tus aportes siguen." };
    }
    default:
      return { mensaje: await pruebaDeMisiones(usuarioId, accion) };
  }
}

export async function ejecutarPrueba(usuarioId: number, accion: AccionDePrueba, opciones: { medalla?: string } = {}): Promise<ResultadoDePrueba> {
  if (!pruebasHabilitadas()) throw new Error("Las herramientas de prueba están apagadas");
  return pruebaDelPanel(usuarioId, accion, opciones);
}

/** Medallas activas para el selector del panel. */
export async function medallasParaPruebas(): Promise<{ clave: string; nombre: string }[]> {
  const { rows } = await pool.query<{ clave: string; nombre: string }>(`SELECT clave, nombre FROM medallas WHERE activa AND clave IS NOT NULL ORDER BY orden NULLS LAST, id`);
  return rows;
}
