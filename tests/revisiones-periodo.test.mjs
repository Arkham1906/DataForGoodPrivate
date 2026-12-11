import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(pathToFileURL(resolve(raiz, `${specifier.slice(2)}.ts`)).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { limitesDelPeriodo, periodoDesde } = await import("../lib/periodo.ts");

test("los periodos del tablero del revisor usan días calendario exactos", () => {
  const hoy = "2026-12-11";
  assert.deepEqual(limitesDelPeriodo(periodoDesde({ periodo: "7d" }, "mes"), hoy), {
    desde: "2026-12-05",
    hasta: hoy,
  });
  assert.deepEqual(limitesDelPeriodo(periodoDesde({ periodo: "30d" }, "mes"), hoy), {
    desde: "2026-11-12",
    hasta: hoy,
  });
  assert.deepEqual(limitesDelPeriodo(periodoDesde({ periodo: "90d" }, "mes"), hoy), {
    desde: "2026-09-13",
    hasta: hoy,
  });
});
