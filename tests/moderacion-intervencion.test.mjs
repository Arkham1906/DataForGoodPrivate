import assert from "node:assert/strict";
import { test } from "node:test";

const { reportesAdmitenIntervencion } = await import("../lib/moderacion/reglas-intervencion.ts");

const reporteBase = {
  tipo: "campana",
  campana_id: 17,
  aporte_id: null,
  origen: "usuario",
  estado: "sancionado",
};

test("permite intervenir reportes recibidos resueltos del mismo caso", () => {
  assert.equal(reportesAdmitenIntervencion([reporteBase]), true);
  assert.equal(
    reportesAdmitenIntervencion([reporteBase, { ...reporteBase, origen: "supervision" }]),
    true,
  );
});

test("no permite reportes enviados al SuperUsuario, rechazos, pendientes ni casos mezclados", () => {
  const invalidos = [
    [{ ...reporteBase, origen: "supervisor" }],
    [{ ...reporteBase, origen: "rechazo" }],
    [{ ...reporteBase, estado: "pendiente" }],
    [reporteBase, { ...reporteBase, campana_id: 18 }],
    [reporteBase, { ...reporteBase, tipo: "aporte", aporte_id: 42 }],
  ];
  for (const reportes of invalidos) {
    assert.equal(reportesAdmitenIntervencion(reportes), false);
  }
  assert.equal(reportesAdmitenIntervencion([]), false);
});
