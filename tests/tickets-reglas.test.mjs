import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test } from "node:test";

const raiz = fileURLToPath(new URL("..", import.meta.url));
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(pathToFileURL(resolve(raiz, `${specifier.slice(2)}.ts`)).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { sancionVaComoTicket } = await import("../lib/tickets/reglas.ts");

test("una sanción al resolver reportes se aplica directamente, cualquiera que sea su efecto", () => {
  for (const tipo of ["STRIKE", "SUSPENSION_TEMPORAL", "BANEO_DE_CAMPANA"]) {
    assert.equal(sancionVaComoTicket(tipo, 3, true), false);
  }
});

test("una sanción directa desde una campaña asignada no pasa por tickets", () => {
  for (const tipo of ["STRIKE", "SUSPENSION_TEMPORAL", "BANEO_DE_CAMPANA"]) {
    assert.equal(sancionVaComoTicket(tipo, 3, false, true), false);
  }
});

test("las sanciones fuera de reportes conservan el flujo de tickets", () => {
  assert.equal(sancionVaComoTicket("STRIKE", 0), false);
  assert.equal(sancionVaComoTicket("STRIKE", 1), true);
  assert.equal(sancionVaComoTicket("SUSPENSION_TEMPORAL", 0), true);
  assert.equal(sancionVaComoTicket("BANEO_DE_CAMPANA", 0), true);
});
