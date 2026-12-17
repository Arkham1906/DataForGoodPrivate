import assert from "node:assert/strict";
import { test } from "node:test";
import { cantidadDeAportes, paginasVisibles, opcionesDePagina } from "../lib/campanas/paginacion.ts";

test("mantiene siete números y centra la página cuando hay tres anteriores", () => {
  assert.deepEqual(paginasVisibles(1, 20), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(paginasVisibles(2, 20), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(paginasVisibles(5, 20), [2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(paginasVisibles(7, 20), [4, 5, 6, 7, 8, 9, 10]);
});
test("ajusta la ventana en el final y cuando hay menos de siete páginas", () => {
  assert.deepEqual(paginasVisibles(10, 10), [4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(paginasVisibles(2, 3), [1, 2, 3]);
  assert.deepEqual(paginasVisibles(1, 0), []);
});
test("una URL no puede superar el límite ni elegir cantidades fuera de los múltiplos permitidos", () => {
  for (const valor of [null, "", "0", "-4", "41", "1000", "5", "4.5", "Infinity"]) assert.equal(cantidadDeAportes(valor), 4);
  assert.equal(cantidadDeAportes("4"), 4);
  assert.equal(cantidadDeAportes("12"), 12);
  assert.equal(cantidadDeAportes("40"), 40);
});

test("el selector permite ir directamente a 100 y se ajusta cuando los filtros reducen el total", () => {
  assert.deepEqual(opcionesDePagina(125, "100"), [100]);
  assert.deepEqual(opcionesDePagina(50, "100"), []);
  assert.deepEqual(opcionesDePagina(3, ""), [1, 2, 3]);
  assert.deepEqual(opcionesDePagina(0, ""), []);
});
test("el selector limita la lista inicial y permite buscar más allá sin construir miles de opciones", () => {
  assert.equal(opcionesDePagina(1000000, "").length, 200);
  assert.deepEqual(opcionesDePagina(1000000, "1000000"), [1000000]);
  for (const entrada of ["0", "-1", "1.5", "abc", "Infinity"]) assert.deepEqual(opcionesDePagina(100, entrada), []);
});
