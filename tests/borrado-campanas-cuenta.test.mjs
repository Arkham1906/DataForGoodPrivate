import test from "node:test";
import assert from "node:assert/strict";

import {
  CONFIRMACION_DE_BORRADO_MASIVO,
  resumirCampanasParaBorrado,
} from "../lib/campanas/borrado-de-cuenta-reglas.ts";

test("el resumen separa campañas borrables, protegidas y ya en custodia", () => {
  const resumen = resumirCampanasParaBorrado([
    { id: "10", canDelete: true },
    { id: "11", canDelete: false },
    { id: "12", canDelete: false, custodiaRoot: { en: "2026-12-16T12:00:00Z" } },
  ]);

  assert.deepEqual(resumen, {
    campanaIds: ["10", "11"],
    eliminables: 1,
    protegidas: 1,
  });
});

test("el borrado masivo exige la frase de confirmación del diálogo", () => {
  assert.equal(CONFIRMACION_DE_BORRADO_MASIVO, "BORRAR CAMPAÑAS");
});