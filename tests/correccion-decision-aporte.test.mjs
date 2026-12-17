import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

function cargarModulo(ruta, dependencias) {
  const fuente = fs.readFileSync(path.join(process.cwd(), ruta), "utf8");
  const js = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(`(function(require, exports) { ${js}\n})`, { console: { error() {} }, Date, setTimeout })(
    (nombre) => {
      if (!(nombre in dependencias)) throw new Error(`Dependencia sin simular: ${nombre}`);
      return dependencias[nombre];
    }, exports,
  );
  return exports;
}

test("retirar una aceptación crea un ajuste negativo y baja EXP y contadores una sola vez", async () => {
  const consultas = [];
  let insertado = false;
  const client = { async query(sql, args = []) {
    consultas.push({ sql, args });
    if (sql.includes("SELECT m.id::text AS id")) return { rows: [{ id: "91", usuario_id: 7, exp: 34, calificacion: 5,
      file_type: "foto", campaign_id: 12, campana_nombre: "Ejemplo", tematica: "Educación", enviado: "2026-12-01" }] };
    if (sql.includes("INSERT INTO exp_movimientos")) {
      if (insertado) return { rows: [] };
      insertado = true;
      return { rows: [{ id: "92" }] };
    }
    if (sql.includes("SELECT id FROM tematicas")) return { rows: [{ id: 3 }] };
    return { rows: [], rowCount: 1 };
  } };
  const mod = cargarModulo("lib/gamificacion/recompensas.ts", {
    "@/lib/db": { pool: {} }, "@/lib/fecha-de-tepic": { ZONA_DE_CAMPANAS: "America/Mazatlan" },
    "@/lib/aportes/calificacion": { calificacionDesde: (n) => n }, "@/lib/sanciones": { SQL_SANCION_BLOQUEANTE: "false" },
    "@/lib/tematicas/analizar": { claveDeTematica: () => "educacion" },
    "./exp-reglas": {}, "./parametros": {}, "./evaluacion": {}, "./inventario": {},
  });
  const primera = await mod.descontarAportePorReporte(client, 8, "correccion_creador");
  const segunda = await mod.descontarAportePorReporte(client, 8, "correccion_creador");
  assert.equal(primera.exp, 34);
  assert.equal(segunda, null);
  const ajustes = consultas.filter((q) => q.sql.includes("INSERT INTO exp_movimientos"));
  assert.equal(ajustes[0].args[1], -34);
  assert.equal(ajustes[0].args[6], "correccion_creador:8");
  assert.equal(consultas.filter((q) => q.sql.includes("UPDATE usuario_progreso")).length, 1);
  const contadores = consultas.filter((q) => q.sql.includes("UPDATE usuario_contadores"));
  assert.deepEqual(contadores.map((q) => q.args.slice(1).join(":")), ["tipo:foto", "campana:12", "tematica:3"]);
});

function escenario(estadoInicial, fallaRecompensa = false, fallaDescuento = false) {
  const estado = { status: estadoInicial, exp: estadoInicial === "aceptado" ? 34 : 0, meta: estadoInicial === "aceptado" ? 1 : 0,
    correccion_creador: null, calificacion: estadoInicial === "aceptado" ? 5 : null, rejection_reason: estadoInicial === "rechazado" ? "Motivo anterior" : null };
  let respaldo;
  const fila = () => ({ id: 8, campaign_id: 12, user_id: 7, status: estado.status, calificacion: estado.calificacion,
    rejection_reason: estado.rejection_reason, reviewed_at: new Date("2026-12-01"), updated_at: new Date("2026-12-02"),
    contenido_version: 1, first_pass_by_user_id: 9, correccion_creador: estado.correccion_creador,
    creator_id: 1, campaign_status: "activa", campaign_name: "Ejemplo", submitted_at: new Date("2026-12-01") });
  const client = { async query(sql, args = []) {
    if (sql === "BEGIN") respaldo = structuredClone(estado);
    if (sql === "ROLLBACK") Object.assign(estado, respaldo);
    if (sql.includes("SELECT campaign_id FROM aportes")) return { rows: [{ campaign_id: 12 }] };
    if (sql.includes("FROM aportes a JOIN campanas c")) return { rows: [fila()] };
    if (sql.includes("SELECT exp_otorgada FROM aportes")) return { rows: [{ exp_otorgada: estado.exp }] };
    if (sql.includes("FROM reportes")) return { rowCount: 0, rows: [] };
    if (sql.includes("UPDATE aportes SET status")) {
      estado.status = args[1]; estado.rejection_reason = args[2]; estado.calificacion = args[3]; estado.correccion_creador = JSON.parse(args[4]);
    }
    return { rows: [], rowCount: 1 };
  }, release() {} };
  const notificaciones = [];
  const mod = cargarModulo("app/api/aportes/[id]/corregir/route.ts", {
    "next/server": { NextResponse: { json: (body, options = {}) => ({ body, status: options.status ?? 200 }) } },
    "@/lib/db": { pool: { connect: async () => client } }, "@/lib/session": { getSessionUser: async () => ({ id: 1 }) },
    "@/lib/aportes/calificacion": { calificacionDesde: (n) => Number.isInteger(n) && n >= 1 && n <= 5 ? n : null },
    "@/lib/aportes/comun": { recalcularContadores: async () => { estado.meta = estado.status === "aceptado" ? 1 : 0; } },
    "@/lib/gamificacion/misiones": { actualizarMisiones: async () => {} },
    "@/lib/gamificacion/reto-podio": { revisarRetoDelAporte: async () => {} },
    "@/lib/gamificacion/recompensas": {
      descontarAportePorReporte: async () => { if (fallaDescuento) throw new Error("Fallo de descuento"); estado.exp -= 34; return { usuarioId: 7, exp: 34 }; },
      recompensarCorreccionDelCreador: async () => { if (fallaRecompensa) throw new Error("Fallo de EXP"); estado.exp += 34; return []; },
    },
    "@/lib/gamificacion/evaluacion": { enviarAvisos: async () => {} },
    "@/lib/notificaciones/notificaciones": { notificar: async (n) => { notificaciones.push(n); } },
    "@/lib/auditoria": { registrarAuditoria: async () => {} },
  });
  const llamar = (status) => mod.POST({ json: async () => ({ status, motivo: "Corrección justificada", calificacion: 5,
    updatedAt: "2026-12-02T00:00:00.000Z", contenidoVersion: 1 }) }, { params: Promise.resolve({ id: "8" }) });
  return { estado, notificaciones, llamar };
}

test("retirar aceptación actualiza meta, EXP y estado y no permite otro cambio", async () => {
  const caso = escenario("aceptado");
  assert.equal((await caso.llamar("rechazado")).status, 200);
  assert.deepEqual([caso.estado.status, caso.estado.meta, caso.estado.exp], ["rechazado", 0, 0]);
  assert.equal((await caso.llamar("aceptado")).status, 409);
  assert.equal(caso.notificaciones.length, 2);
});

test("aceptar rechazo actualiza meta y EXP; un fallo de recompensa revierte todo", async () => {
  const bien = escenario("rechazado");
  assert.equal((await bien.llamar("aceptado")).status, 200);
  assert.deepEqual([bien.estado.status, bien.estado.meta, bien.estado.exp], ["aceptado", 1, 34]);
  const falla = escenario("rechazado", true);
  assert.equal((await falla.llamar("aceptado")).status, 500);
  assert.deepEqual([falla.estado.status, falla.estado.meta, falla.estado.exp, falla.estado.correccion_creador], ["rechazado", 0, 0, null]);
});

test("un fallo al descontar EXP también revierte estado y meta", async () => {
  const falla = escenario("aceptado", false, true);
  assert.equal((await falla.llamar("rechazado")).status, 500);
  assert.deepEqual([falla.estado.status, falla.estado.meta, falla.estado.exp, falla.estado.correccion_creador], ["aceptado", 1, 34, null]);
});
