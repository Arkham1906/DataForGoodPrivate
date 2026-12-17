import test from "node:test";
import assert from "node:assert/strict";

import {
  estadoTrasAsignarCampanaEnCustodia,
  errorDeCampanaEnCustodia,
  errorDeDestinatarioDeCustodia,
} from "../lib/campanas/custodia-reglas.ts";

const ELEGIBLE = {
  id: 8,
  tienePermisoDeCreador: true,
  cuentaActiva: true,
  bloqueada: false,
};

test("se transfiere cualquier campaña que siga en custodia, incluso si finalizó", () => {
  assert.equal(errorDeCampanaEnCustodia("2026-12-16T12:00:00Z"), null);
  assert.match(errorDeCampanaEnCustodia(null), /no está en custodia/);
});

test("reasignar una campaña finalizada no la reabre", () => {
  assert.equal(estadoTrasAsignarCampanaEnCustodia("finalizada"), "finalizada");
  assert.equal(estadoTrasAsignarCampanaEnCustodia("activa"), "pausada");
  assert.equal(estadoTrasAsignarCampanaEnCustodia("en_revision"), "pausada");
});

test("el destinatario debe ser distinto del responsable y del creador original", () => {
  assert.equal(errorDeDestinatarioDeCustodia(ELEGIBLE, 4, 2), null);
  assert.match(errorDeDestinatarioDeCustodia(ELEGIBLE, 8, 2), /responsable actual/);
  assert.match(errorDeDestinatarioDeCustodia(ELEGIBLE, 4, 8), /creador original/);
});

test("el destinatario necesita cuenta activa, sin bloqueo y permiso de creador", () => {
  assert.match(errorDeDestinatarioDeCustodia(null, 4, 2), /no existe/);
  assert.match(errorDeDestinatarioDeCustodia({ ...ELEGIBLE, cuentaActiva: false }, 4, 2), /cuenta activa/);
  assert.match(errorDeDestinatarioDeCustodia({ ...ELEGIBLE, bloqueada: true }, 4, 2), /cuenta activa/);
  assert.match(errorDeDestinatarioDeCustodia({ ...ELEGIBLE, tienePermisoDeCreador: false }, 4, 2), /permiso de creador/);
});
