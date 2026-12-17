import test from "node:test";
import assert from "node:assert/strict";

import {
  campanasGestionablesPorCreador,
  MAXIMO_MOTIVO_DE_CUSTODIA,
  validarEntregaACustodia,
  validarReanudacionEnCustodia,
} from "../lib/campanas/custodia-reglas.ts";

test("Mis campañas excluye las campañas que están en custodia", () => {
  const gestionable = { id: 1, custodiaRoot: null };
  const abandonada = { id: 2, custodiaRoot: { en: "2026-12-16T12:00:00Z", motivo: "Ya no puedo gestionarla." } };

  assert.deepEqual(campanasGestionablesPorCreador([gestionable, abandonada]), [gestionable]);
});

test("solo permite entregar campañas activas o pausadas con motivo", () => {
  assert.equal(validarEntregaACustodia("activa", "Dejo de poder gestionarla."), null);
  assert.equal(validarEntregaACustodia("pausada", "  Necesito apoyo.  "), null);
  assert.match(validarEntregaACustodia("en_revision", "Motivo"), /activa o pausada/);
});

test("exige un motivo no vacío y limita su longitud", () => {
  assert.match(validarEntregaACustodia("activa", "  "), /Escribe el motivo/);
  assert.match(validarEntregaACustodia("activa", "x".repeat(MAXIMO_MOTIVO_DE_CUSTODIA + 1)), /no puede superar/);
  assert.equal(validarEntregaACustodia("activa", "x".repeat(MAXIMO_MOTIVO_DE_CUSTODIA)), null);
});

test("solo una campaña pausada en custodia puede reanudarse por el SuperUsuario", () => {
  assert.equal(validarReanudacionEnCustodia("pausada", "2026-12-16T12:00:00Z"), null);
  assert.match(validarReanudacionEnCustodia("pausada", null), /no está en custodia/);
  assert.match(validarReanudacionEnCustodia("activa", "2026-12-16T12:00:00Z"), /esté pausada/);
});
