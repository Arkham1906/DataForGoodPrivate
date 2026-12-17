import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

function cargarModulo(ruta, dependencias) {
  const fuente = fs.readFileSync(path.join(process.cwd(), ruta), "utf8");
  const js = ts.transpileModule(fuente, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(`(function(require, exports) { ${js}\n})`, { console: { error() {} } })(
    (nombre) => {
      if (!(nombre in dependencias)) throw new Error(`Dependencia sin simular: ${nombre}`);
      return dependencias[nombre];
    },
    exports,
  );
  return exports;
}

function escenario({ estadoCampana = "activa", estadoAporte = "aceptado", conCuenta = true, autorizado = true } = {}) {
  const estado = {
    estadoCampana,
    estadoAporte,
    motivo: null,
    calificacion: estadoAporte === "aceptado" ? 5 : null,
    revisor: "Revisor original",
    enviado: new Date("2026-12-10T12:00:00.000Z"),
  };
  const consultas = [];
  let respaldo;
  const client = {
    async query(sql, args = []) {
      consultas.push({ sql, args });
      if (sql === "BEGIN") respaldo = structuredClone(estado);
      if (sql === "ROLLBACK") Object.assign(estado, respaldo);
      if (sql.includes("SELECT id, name, status FROM campanas")) {
        return { rows: [{ id: 12, name: "Campaña de prueba", status: estado.estadoCampana }] };
      }
      if (sql.includes("SELECT user_id, status, rejection_reason, calificacion")) {
        return {
          rows: [{
            user_id: conCuenta ? 31 : null,
            status: estado.estadoAporte,
            rejection_reason: null,
            calificacion: estado.calificacion,
            first_pass_by: estado.revisor,
            first_pass_by_user_id: 8,
            reviewed_at: new Date("2026-12-11T12:00:00.000Z"),
            submitted_at: estado.enviado,
          }],
        };
      }
      if (sql.includes("UPDATE aportes SET")) {
        if (estado.estadoAporte !== "aceptado") return { rowCount: 0, rows: [] };
        estado.estadoAporte = "rechazado";
        estado.motivo = args[1];
        estado.calificacion = null;
        estado.revisor = "SuperUsuario";
        return { rowCount: 1, rows: [] };
      }
      return { rowCount: 1, rows: [] };
    },
    release() {},
  };
  const audit = [];
  const notifications = [];
  const missionUpdates = [];
  const retoUpdates = [];
  const descuentoCalls = [];
  const contadorCalls = [];
  const revalidated = [];
  const mod = cargarModulo("lib/aportes/rechazar-como-root.ts", {
    "next/cache": { revalidatePath: (...args) => revalidated.push(args) },
    "@/lib/aportes/comun": { recalcularContadores: async (...args) => contadorCalls.push(args) },
    "@/lib/auditoria": { registrarAuditoria: async (...args) => audit.push(args) },
    "@/lib/campanas/pausa": { MAXIMO_MOTIVO_DE_SUPERVISION: 500 },
    "@/lib/campanas/terminada": { estaTerminada: (estado) => estado === "finalizada" },
    "@/lib/db": { pool: { connect: async () => client } },
    "@/lib/gamificacion/misiones": { actualizarMisiones: async (...args) => missionUpdates.push(args) },
    "@/lib/gamificacion/recompensas": {
      descontarAportePorReporte: async (...args) => {
        descuentoCalls.push(args);
        return { usuarioId: 31, exp: 34, enviadoEn: estado.enviado };
      },
    },
    "@/lib/gamificacion/reto-podio": { revisarRetoDelAporte: async (...args) => retoUpdates.push(args) },
    "@/lib/notificaciones/notificaciones": { notificar: async (n) => notifications.push(n) },
    "@/lib/rootSession": { hasRootSession: async () => autorizado },
  });
  return { estado, consultas, audit, notifications, missionUpdates, retoUpdates, descuentoCalls, contadorCalls, revalidated, client, mod };
}

test("el SuperUsuario revoca una aceptación sin borrar el aporte, conserva la decisión previa y descuenta EXP", async () => {
  const caso = escenario();
  const resultado = await caso.mod.rechazarAporteComoSuperUsuario("14", "Motivo comprobado");

  assert.equal(resultado.ok, true);
  assert.equal(caso.estado.estadoAporte, "rechazado");
  assert.equal(caso.estado.motivo, "Motivo comprobado");
  assert.equal(caso.estado.calificacion, null);
  assert.equal(caso.estado.revisor, "SuperUsuario");
  assert.ok(caso.consultas.find((q) => q.sql.includes("UPDATE aportes SET")).sql.includes("revisiones ="));
  assert.ok(caso.consultas.findIndex((q) => q.sql.includes("SELECT id, name, status FROM campanas")) <
    caso.consultas.findIndex((q) => q.sql.includes("SELECT user_id, status, rejection_reason, calificacion")));
  assert.equal(caso.contadorCalls[0][0], 12);
  assert.equal(caso.descuentoCalls[0][1], 14);
  assert.equal(caso.descuentoCalls[0][2], "superusuario");
  assert.equal(caso.audit[0][0].accion, "aporte.rechazar_superusuario");
  assert.equal(caso.audit[0][0].detalle.revisorAnterior, "Revisor original");
  assert.equal(caso.audit[0][0].detalle.descuentoExp, 34);
  assert.equal(caso.audit[0][1], caso.client);
  assert.equal(caso.notifications[0].tipo, "aporte_rechazado");
  assert.match(caso.notifications[0].mensaje, /Motivo comprobado/);
  assert.match(caso.notifications[0].mensaje, /34 EXP/);
  assert.equal(caso.missionUpdates[0][0], 31);
  assert.equal(caso.missionUpdates[0][1][0].toISOString(), caso.estado.enviado.toISOString());
  assert.equal(caso.missionUpdates[0][2].permitirBajar, true);
  assert.equal(caso.retoUpdates[0][0], 31);
  assert.equal(caso.retoUpdates[0][1], 14);
});

test("no permite revocar en campaña finalizada, si ya no está aceptado, ni sin sesión raíz", async () => {
  const finalizada = escenario({ estadoCampana: "finalizada" });
  assert.match((await finalizada.mod.rechazarAporteComoSuperUsuario("14", "Motivo")).error, /finalizada/);
  assert.equal(finalizada.estado.estadoAporte, "aceptado");
  assert.equal(finalizada.consultas.some((q) => q.sql.includes("UPDATE aportes SET")), false);

  const rechazado = escenario({ estadoAporte: "rechazado" });
  assert.match((await rechazado.mod.rechazarAporteComoSuperUsuario("14", "Motivo")).error, /aceptado/);

  const sinSesion = escenario({ autorizado: false });
  const sinAutorizacion = await sinSesion.mod.rechazarAporteComoSuperUsuario("14", "Motivo");
  assert.equal(sinAutorizacion.ok, false);
  assert.equal(sinAutorizacion.error, "No autorizado.");
  assert.equal(sinSesion.consultas.length, 0);
});

test("exige un motivo y rechaza ids no válidos antes de abrir la transacción", async () => {
  const caso = escenario();
  assert.match((await caso.mod.rechazarAporteComoSuperUsuario("14", "   ")).error, /motivo/i);
  assert.match((await caso.mod.rechazarAporteComoSuperUsuario("0", "Motivo")).error, /no encontrado/i);
  assert.equal(caso.consultas.length, 0);
});
