import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { estadoDeCaso, resultadoComunicable } from "../lib/reportes/presentacion.ts";

const raiz = fileURLToPath(new URL("..", import.meta.url));
registerHooks({ resolve(specifier, contexto, next) {
  const mocks = {
    "@/lib/db": "export const pool = { query: (...args) => globalThis.consultaAmonestaciones(...args) };",
    "@/lib/usuarios/tabla-roles": "export const condicionDeRol = () => 'TRUE';",
    "@/lib/sanciones": "export const SQL_SANCION_BLOQUEANTE = 'FALSE';",
  };
  if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
  if (specifier.startsWith("@/")) return next(pathToFileURL(resolve(raiz, `${specifier.slice(2)}.ts`)).href, contexto);
  return next(specifier, contexto);
} });
const { enviadosDelSupervisor } = await import("../lib/reportes/enviados.ts");
const { sqlReporteVisibleParaSupervisor } = await import("../lib/reportes/alcance.ts");

test("separa casos por atender, en espera y resueltos aunque tengan varios reportes", () => {
  assert.equal(estadoDeCaso({ reportes: [{ estado: "descartado" }, { estado: "pendiente" }] }), "pendiente");
  assert.equal(estadoDeCaso({ enTicket: true, reportes: [{ estado: "pendiente" }] }), "esperando");
  assert.equal(estadoDeCaso({ reportes: [{ estado: "descartado" }, { estado: "sancionado" }] }), "resuelto");
});
test("el resultado comunicable no publica notas ni detalles disciplinarios", () => {
  assert.equal(resultadoComunicable("pendiente"), null);
  assert.match(resultadoComunicable("sancionado"), /atendido/);
  assert.match(resultadoComunicable("descartado"), /descartado/);
});
test("los enviados se consultan por el usuario autenticado y no exponen información privada", async () => {
  globalThis.consultaAmonestaciones = async (sql, parametros) => {
    assert.deepEqual(parametros, [22]);
    assert.match(sql, /r\.reportado_por = \$1 AND r\.origen = 'supervisor'/);
    assert.doesNotMatch(sql, /nota_de_resolucion|reportado_id|respuesta/);
    return { rows: [{ id: 1, campana_id: 3, name: "Campaña", motivo: "Spam", descripcion: "Detalle", estado: "sancionado", created_at: new Date("2026-12-01T12:00:00Z"), resuelto_en: new Date("2026-12-02T12:00:00Z"), puede_abrir: false, nota_de_resolucion: "Privada" }] };
  };
  const [registro] = await enviadosDelSupervisor(22);
  assert.equal(registro.estado, "resuelto");
  assert.equal(registro.href, null);
  assert.equal(registro.responsable, "SuperUsuario");
  assert.equal(JSON.stringify(registro).includes("Privada"), false);
});
test("la consulta de recibidos exige asignación y excluye autoevaluación y reportes propios", () => {
  const sql = sqlReporteVisibleParaSupervisor("r", "c", "$2");
  assert.match(sql, /\$2::int IS NULL OR/);
  assert.match(sql, /c\.supervisor_id = \$2/);
  assert.match(sql, /r\.reportado_por IS DISTINCT FROM \$2/);
  assert.match(sql, /r\.reportado_id IS DISTINCT FROM \$2/);
  assert.match(sql, /r\.origen <> 'supervisor'/);
  assert.doesNotMatch(sql, /OR r\.tipo = 'campana'/);
});
