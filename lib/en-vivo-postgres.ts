// Cambios de contenido desde Postgres (2026-10-19): triggers en las tablas que se ven en pantalla
// mandan NOTIFY dfg_cambios con el nombre de la tabla, y una conexión propia con LISTEN los pasa a
// publicarCambio() (lib/en-vivo.ts). Así cualquier escritura (route handler, server action, tarea de
// cada minuto o un UPDATE a mano) actualiza las pantallas abiertas sin tocar cada acción.
//
// pg_notify junta los avisos iguales de una misma transacción: un UPDATE de 100 filas avisa una vez.
// Solo corre en Node (lo llama instrumentation-node.ts al arrancar).

import { Client } from "pg";
import { pool } from "@/lib/db";
import { publicarCambio, publicarCelebracion } from "@/lib/en-vivo";

const CANAL = "dfg_cambios";
/** Señal de celebración por persona (2026-12-05): payload = usuario_id. */
const CANAL_DE_CELEBRACIONES = "dfg_celebrar";

/** Tablas cuyo contenido se ve en alguna pantalla. No van las de sesiones, bitácora ni notificaciones. */
const TABLAS_CON_AVISO = [
  "campanas",
  "campana_estadisticas",
  "campana_datos_abiertos",
  "campana_especial",
  "campana_tipos",
  "campana_checklists",
  "checklist_opciones",
  "aporte_respuestas",
  "aportes",
  "archivos",
  "campana_revisores",
  "campana_supervisores",
  "invitaciones_supervision_campana",
  "invitaciones_campana_custodia",
  "campana_inscripciones",
  "campana_baneados",
  "campana_enlaces",
  "campanas_guardadas",
  "sanciones",
  // Apelaciones (2026-11-22): la bandeja del SuperUsuario y /mis-apelaciones.
  "apelaciones",
  // Tickets de supervisión (2026-11-24): la bandeja del SuperUsuario y lo que ve el supervisor.
  "tickets",
  "reportes",
  "dispositivos_bloqueados",
  "lista_negra_correos",
  "tematicas",
  "especialidades",
  // Grupo de temáticas de cada especialidad (2026-11-28): cambia lo que ve un supervisor.
  "especialidad_tematicas",
  "organizaciones",
  "etiquetas",
  "campana_etiquetas",
  "usuario_etiquetas",
  "usuario_roles",
  // Invitaciones a supervisar (2026-12-09): /usuarios/[id]/roles ve al momento si la aceptó o la rechazó.
  "invitaciones_supervisor",
  "medallas",
  "medallas_usuario",
  // Gamificación (2026-11-02): lo que muestran /inicio y /progreso.
  "usuario_progreso",
  "potenciadores",
  "racha_dias",
  "mision_instancias",
];

/**
 * Función y triggers que avisan de los cambios. En `usuarios` solo avisan los cambios que se ven
 * (nombre, ubicación, ícono, XP, baja; los roles avisan desde usuario_roles): no cada inicio de sesión
 * ni cada código enviado.
 * Lo llama ensureCoreSchema() después de crear todas las tablas.
 */
export async function ensureAvisosDeCambios(): Promise<void> {
  await pool.query(`
    CREATE OR REPLACE FUNCTION dfg_avisar_cambio() RETURNS trigger AS $$
    BEGIN
      PERFORM pg_notify('${CANAL}', TG_TABLE_NAME);
      RETURN NULL;
    END;
    $$ LANGUAGE plpgsql;
  `);
  for (const tabla of TABLAS_CON_AVISO) {
    await pool.query(
      `CREATE OR REPLACE TRIGGER dfg_avisar_cambio AFTER INSERT OR UPDATE OR DELETE ON ${tabla}
       FOR EACH ROW EXECUTE FUNCTION dfg_avisar_cambio()`,
    );
  }
  await ensureSenalesDeCelebracion();
  await pool.query(`
    CREATE OR REPLACE TRIGGER dfg_avisar_cambio AFTER INSERT OR DELETE ON usuarios
      FOR EACH ROW EXECUTE FUNCTION dfg_avisar_cambio();
    CREATE OR REPLACE TRIGGER dfg_avisar_cambio_visible AFTER UPDATE ON usuarios
      FOR EACH ROW WHEN (
        OLD.nombre IS DISTINCT FROM NEW.nombre OR OLD.apellidos IS DISTINCT FROM NEW.apellidos
        OR OLD.state IS DISTINCT FROM NEW.state
        OR OLD.city IS DISTINCT FROM NEW.city OR OLD.avatar IS DISTINCT FROM NEW.avatar
        OR OLD.avatar_foto IS DISTINCT FROM NEW.avatar_foto OR OLD.xp_total IS DISTINCT FROM NEW.xp_total
        OR OLD.level IS DISTINCT FROM NEW.level OR OLD.email_verificado IS DISTINCT FROM NEW.email_verificado
        OR OLD.baja_solicitada_en IS DISTINCT FROM NEW.baja_solicitada_en OR OLD.eliminada_en IS DISTINCT FROM NEW.eliminada_en
      ) EXECUTE FUNCTION dfg_avisar_cambio();
  `);
}

/**
 * Señal de celebración (2026-12-05): cada escritura que deja una celebración pendiente avisa a su persona, venga de
 * donde venga (aceptar un aporte, una tarea periódica, el panel de pruebas). Las celebraciones siguen guardadas en sus
 * tablas; la señal solo le dice al navegador que vuelva a leerlas (components/layout/ActualizacionEnVivo.tsx).
 *   - rango_ascensos y medalla_ascensos: cada nivel nuevo.
 *   - mision_instancias: misión completada, objeto entregado o por decidir, sorpresa que aparece.
 *   - reto_participaciones: el reto termina o vence.
 * pg_notify junta los avisos iguales de una transacción y solo sale al confirmarla.
 */
async function ensureSenalesDeCelebracion(): Promise<void> {
  await pool.query(`
    CREATE OR REPLACE FUNCTION dfg_senal_de_celebracion() RETURNS trigger AS $$
    BEGIN
      PERFORM pg_notify('${CANAL_DE_CELEBRACIONES}', NEW.usuario_id::text);
      RETURN NULL;
    END;
    $$ LANGUAGE plpgsql;
    CREATE OR REPLACE TRIGGER dfg_celebrar AFTER INSERT ON rango_ascensos
      FOR EACH ROW EXECUTE FUNCTION dfg_senal_de_celebracion();
    CREATE OR REPLACE TRIGGER dfg_celebrar AFTER INSERT ON medalla_ascensos
      FOR EACH ROW EXECUTE FUNCTION dfg_senal_de_celebracion();
    CREATE OR REPLACE TRIGGER dfg_celebrar AFTER INSERT ON mision_instancias
      FOR EACH ROW WHEN (NEW.recompensa->>'tipo' = 'sorpresa') EXECUTE FUNCTION dfg_senal_de_celebracion();
    CREATE OR REPLACE TRIGGER dfg_celebrar_cambio AFTER UPDATE ON mision_instancias
      FOR EACH ROW WHEN (
        (OLD.completada_en IS NULL AND NEW.completada_en IS NOT NULL)
        OR OLD.recompensa_resultado IS DISTINCT FROM NEW.recompensa_resultado
        OR OLD.recompensa_entregada_en IS DISTINCT FROM NEW.recompensa_entregada_en
      ) EXECUTE FUNCTION dfg_senal_de_celebracion();
    CREATE OR REPLACE TRIGGER dfg_celebrar_cambio AFTER UPDATE ON reto_participaciones
      FOR EACH ROW WHEN (OLD.estado IS DISTINCT FROM NEW.estado AND NEW.estado IN ('terminado', 'vencido'))
      EXECUTE FUNCTION dfg_senal_de_celebracion();
  `);
}

/**
 * Abre la conexión con LISTEN y la mantiene: si se cae (Postgres reinició), reintenta a los 5 s.
 * La marca en globalThis evita dos conexiones si Next recarga el módulo en desarrollo.
 */
export function escucharCambiosDeLaBase(): void {
  const marca = globalThis as typeof globalThis & { __escuchaDeCambios?: boolean };
  if (marca.__escuchaDeCambios) return;
  marca.__escuchaDeCambios = true;

  const conectar = async () => {
    const cliente = new Client({ connectionString: process.env.POSTGRES_URL || process.env.DATABASE_URL });
    let reintentando = false;
    const reintentar = (error?: unknown) => {
      if (reintentando) return;
      reintentando = true;
      if (error) console.error("Se perdió la escucha de cambios de la base; reintentando en 5 s", error);
      cliente.end().catch(() => undefined);
      setTimeout(() => void conectar(), 5_000).unref();
    };
    cliente.on("notification", (mensaje) => {
      if (mensaje.channel === CANAL) publicarCambio(mensaje.payload ?? "");
      else if (mensaje.channel === CANAL_DE_CELEBRACIONES && mensaje.payload) publicarCelebracion(mensaje.payload);
    });
    cliente.on("error", reintentar);
    cliente.on("end", () => reintentar());
    try {
      await cliente.connect();
      await cliente.query(`LISTEN ${CANAL}`);
      await cliente.query(`LISTEN ${CANAL_DE_CELEBRACIONES}`);
      // Lo que cambió mientras no se escuchaba: que las pantallas abiertas se pongan al día.
      publicarCambio("reconexion");
    } catch (error) {
      reintentar(error);
    }
  };
  void conectar();
}
