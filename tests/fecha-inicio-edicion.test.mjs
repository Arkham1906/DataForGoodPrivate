import test from "node:test";
import assert from "node:assert/strict";

import { cambioLaFechaDeInicio } from "../lib/campanas/fecha-de-inicio-edicion.ts";

test("conservar una fecha de inicio pasada no cuenta como cambio", () => {
  assert.equal(cambioLaFechaDeInicio("2026-11-30", "2026-11-30"), false);
});

test("una fecha nueva se valida aunque la fecha guardada también esté en el pasado", () => {
  assert.equal(cambioLaFechaDeInicio("2026-11-30", "2026-12-17"), true);
});

test("quitar una fecha existente también se considera un cambio", () => {
  assert.equal(cambioLaFechaDeInicio("2026-11-30", ""), true);
});