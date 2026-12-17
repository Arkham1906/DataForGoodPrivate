import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";

function cargarModulo(ruta, dependencias) {
  const source = fs.readFileSync(path.join(process.cwd(), ruta), "utf8");
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(`(function(require, exports) { ${javascript}\n})`, { console })(
    (specifier) => {
      if (!(specifier in dependencias)) throw new Error(`Dependencia no esperada: ${specifier}`);
      return dependencias[specifier];
    },
    exports,
  );
  return exports;
}

const motivosDeReporte = cargarModulo("lib/reportes/motivos.ts", {});
const motivosDeRechazo = cargarModulo("lib/aportes/motivos-de-rechazo.ts", {
  "@/lib/reportes/motivos": motivosDeReporte,
});

test("ofrece contenido inapropiado y exige texto propio al elegir Otro", () => {
  assert.ok(motivosDeRechazo.MOTIVOS_DE_RECHAZO.includes("Contenido inapropiado"));
  assert.ok(motivosDeRechazo.MOTIVOS_DE_RECHAZO.includes("Otro"));
  assert.ok(motivosDeReporte.MOTIVOS_DE_REPORTE_DE_APORTE.includes("Otro"));
  assert.equal(motivosDeRechazo.resolverMotivoDeRechazo("Otro", "   "), null);
  assert.equal(motivosDeRechazo.resolverMotivoDeRechazo("Otro", "  Motivo propio  "), "Motivo propio");
});

test("conserva los motivos y la redacción libre existentes", () => {
  assert.equal(motivosDeRechazo.resolverMotivoDeRechazo("Datos incompletos", ""), "Datos incompletos");
  assert.equal(motivosDeRechazo.resolverMotivoDeRechazo("Datos incompletos", "Detalle propio"), "Detalle propio");
  assert.equal(motivosDeRechazo.resolverMotivoDeRechazo("", "Detalle propio"), "Detalle propio");
  assert.equal(motivosDeRechazo.resolverMotivoDeRechazo("Motivo desconocido", ""), null);
});
