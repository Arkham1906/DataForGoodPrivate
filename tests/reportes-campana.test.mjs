import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, beforeEach } from "node:test";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const modulos = {
  "@/lib/db": "export const pool = { query: (...args) => globalThis.consultaReporte(...args) };",
  "@/lib/auditoria": "export const registrarAuditoria = async (dato) => globalThis.auditoriasReporte.push(dato);",
  "@/lib/notificaciones/avisos-a-supervisores": "export const avisarReporteASupervisores = (dato) => globalThis.avisosReporte.push(dato);",
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (modulos[specifier]) return { url: `data:text/javascript,${encodeURIComponent(modulos[specifier])}`, shortCircuit: true };
    if (specifier.startsWith("@/")) return nextResolve(pathToFileURL(resolve(raiz, `${specifier.slice(2)}.ts`)).href, context);
    return nextResolve(specifier, context);
  },
});
const { reportarCampana, estadoDeReportePropio } = await import("../lib/reportes/reportes.ts");
let consultas;
let campana;
let duplicado;
beforeEach(() => {
  consultas = [];
  campana = { creator_id: 10, status: "activa" };
  duplicado = false;
  globalThis.auditoriasReporte = [];
  globalThis.avisosReporte = [];
  globalThis.consultaReporte = async (sql, parametros) => {
    consultas.push({ sql, parametros });
    if (sql.includes("FROM campanas WHERE")) return { rows: campana ? [campana] : [] };
    if (sql.includes("INSERT INTO reportes")) return { rowCount: duplicado ? 0 : 1, rows: duplicado ? [] : [{ id: 31 }] };
    throw new Error(`Consulta inesperada: ${sql}`);
  };
});
const entrada = { campanaId: 12, usuarioId: 20, motivo: "Spam o publicidad", descripcion: "" };

test("un reporte de campaña normal se envía al supervisor y avisa a los responsables", async () => {
  assert.deepEqual(await reportarCampana(entrada), { ok: true });
  assert.equal(consultas.length, 2);
  assert.equal(consultas[1].parametros.length, 5);
  assert.equal(globalThis.avisosReporte.length, 1);
  assert.equal(globalThis.auditoriasReporte[0].accion, "campana.reportar");
});
test("rechaza una campaña propia, borrador o inexistente antes de insertar", async () => {
  for (const datos of [null, { ...campana, creator_id: 20 }, { ...campana, status: "borrador" }]) {
    campana = datos;
    consultas = [];
    const resultado = await reportarCampana(entrada);
    assert.equal(resultado.ok, false);
    assert.equal(consultas.length, 1);
  }
});
test("no acepta un reporte vacío, motivo ajeno al catálogo o ID inválido", async () => {
  for (const datos of [{ motivo: "", descripcion: "  " }, { motivo: "No existe" }, { campanaId: NaN }]) {
    assert.equal((await reportarCampana({ ...entrada, ...datos })).status, 400);
  }
  assert.equal(consultas.length, 0);
});
test("no duplica reportes ni emite una nueva auditoría", async () => {
  duplicado = true;
  assert.equal((await reportarCampana(entrada)).status, 409);
  assert.equal(globalThis.auditoriasReporte.length, 0);
});
test("recupera el estado propio resuelto o pendiente para no volver a ofrecer el envío", async () => {
  for (const estado of ["pendiente", "descartado", "sancionado"]) {
    globalThis.consultaReporte = async (_, parametros) => {
      assert.deepEqual(parametros, [12, 20]);
      return { rows: [{ estado, origen: "usuario" }] };
    };
    assert.deepEqual(await estadoDeReportePropio({ tipo: "campana", id: 12 }, 20), { estado, origen: "usuario" });
  }
});
