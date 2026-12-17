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

function escenario({ autorizado = true, aporte = { campaign_id: 8, user_id: 31 }, reportes = [] } = {}) {
  const consultas = [];
  const client = {
    async query(sql, args = []) {
      consultas.push({ sql, args });
      if (sql.includes("SELECT campaign_id, user_id FROM aportes")) {
        return { rows: aporte ? [aporte] : [], rowCount: aporte ? 1 : 0 };
      }
      if (sql.includes("SELECT id, ticket_id FROM reportes")) return { rows: reportes, rowCount: reportes.length };
      if (sql.includes("UPDATE reportes")) return { rows: reportes.filter((r) => r.ticket_id === null), rowCount: reportes.length };
      return { rows: [], rowCount: 1 };
    },
    release() {},
  };
  const sanciones = [];
  const auditoria = [];
  const notificaciones = [];
  const revalidated = [];
  const sancionAplicada = { sancionId: 55, tipo: "BANEO_DE_CAMPANA", aviso: null, consecuencia: null, bloqueo: { id: 55, tipo: "BANEO_DE_CAMPANA", dias: null } };
  const modulo = cargarModulo("lib/aportes/sancionar-como-root.ts", {
    "next/cache": { revalidatePath: (...args) => revalidated.push(args) },
    "@/lib/db": { pool: { connect: async () => client } },
    "@/lib/auditoria": { registrarAuditoria: async (...args) => auditoria.push(args) },
    "@/lib/rootSession": { hasRootSession: async () => autorizado },
    "@/lib/moderacion/sancionar": {
      errorDeSancionPedida: (pedida, detalle) => detalle.length < 20 ? "Motivo insuficiente." : null,
      sancionarEnTransaccion: async (...args) => {
        sanciones.push(args);
        return { ok: true, sancion: sancionAplicada };
      },
      detalleDeAuditoria: (_sancion, motivo) => ({ motivo }),
      avisarSancion: async (...args) => notificaciones.push(args),
    },
  });
  return { modulo, client, consultas, sanciones, auditoria, notificaciones, revalidated };
}

test("sanciona a la cuenta asociada al aporte, registra la acción, avisa y resuelve reportes no ticketados", async () => {
  const caso = escenario({ reportes: [{ id: 72, ticket_id: null }] });
  const resultado = await caso.modulo.sancionarAportadorComoSuperUsuario("14", {
    tipo: "BANEO_DE_CAMPANA",
    detalle: "Baneo global por abuso reiterado",
  });

  assert.equal(resultado.ok, true);
  assert.equal(caso.sanciones.length, 1);
  assert.equal(caso.sanciones[0][1].usuarioId, 31);
  assert.equal(caso.sanciones[0][1].firma, "SuperUsuario");
  assert.equal(caso.auditoria[0][0].accion, "sancion.aplicar");
  assert.equal(Array.from(caso.auditoria[0][0].detalle.reportes).join(","), "72");
  assert.equal(caso.auditoria[0][0].detalle.aporte, 14);
  assert.equal(caso.auditoria[0][0].detalle.campana, 8);
  assert.equal(caso.auditoria[0][1], caso.client);
  assert.equal(caso.notificaciones[0][0], 31);
  assert.ok(caso.consultas.some((q) => q.sql === "COMMIT"));
  assert.ok(caso.revalidated.some(([ruta]) => ruta === "/sanciones"));
});

test("no autoriza sin sesión raíz y no permite sancionar un aporte sin cuenta", async () => {
  const sinSesion = escenario({ autorizado: false });
  const resultadoSinSesion = await sinSesion.modulo.sancionarAportadorComoSuperUsuario("14", {
    tipo: "STRIKE",
    detalle: "Motivo suficientemente largo",
  });
  assert.equal(resultadoSinSesion.ok, false);
  assert.equal(resultadoSinSesion.error, "No autorizado.");
  assert.equal(sinSesion.consultas.length, 0);

  const anonimo = escenario({ aporte: { campaign_id: 8, user_id: null } });
  const resultado = await anonimo.modulo.sancionarAportadorComoSuperUsuario("14", {
    tipo: "STRIKE",
    detalle: "Motivo suficientemente largo",
  });
  assert.match(resultado.error, /cuenta que pueda sancionarse/);
  assert.equal(anonimo.sanciones.length, 0);
});

test("pasa al flujo compartido el tipo y la duración de suspensión elegidos", async () => {
  const caso = escenario();
  const resultado = await caso.modulo.sancionarAportadorComoSuperUsuario("14", {
    tipo: "SUSPENSION_TEMPORAL",
    dias: 7,
    detalle: "Suspensión por reincidencia en aportes abusivos",
  });

  assert.equal(resultado.ok, true);
  assert.equal(caso.sanciones[0][1].pedida.tipo, "SUSPENSION_TEMPORAL");
  assert.equal(caso.sanciones[0][1].pedida.dias, 7);
});

test("rechaza datos inválidos y solicitudes ticketadas antes de aplicar la sanción", async () => {
  const caso = escenario({ reportes: [{ id: 72, ticket_id: 90 }] });
  assert.match(
    (await caso.modulo.sancionarAportadorComoSuperUsuario("14", { tipo: "STRIKE", detalle: "corto" })).error,
    /Motivo insuficiente/,
  );
  assert.match(
    (await caso.modulo.sancionarAportadorComoSuperUsuario("14", { tipo: "STRIKE", detalle: "Motivo suficientemente largo" })).error,
    /Reportes de conducta/,
  );
  assert.match(
    (await caso.modulo.sancionarAportadorComoSuperUsuario("0", { tipo: "STRIKE", detalle: "Motivo suficientemente largo" })).error,
    /no encontrado/,
  );
  assert.equal(caso.sanciones.length, 0);
});
