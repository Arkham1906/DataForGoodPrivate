// Comprueba el regreso por la jerarquía, también al abrir una campaña directamente desde la vista general.
import assert from "node:assert/strict";
import { test } from "node:test";
import { seleccionarCampana, seleccionAnterior, SELECCION_VACIA } from "../lib/gamificacion/mapa-de-aportes-navegacion.ts";

const campana = { id: 7, tematica: "Ambiente" };
const geo = { campanas: [{ ...campana, subtematica: "Ambiente::Agua" }] };

test("una campaña abierta directamente conserva el nodo padre para regresar", () => {
  const seleccion = seleccionarCampana(campana, geo);
  assert.deepEqual(seleccion, { tematica: "Ambiente", sub: "Ambiente::Agua", campana: 7, aporte: null });
  const sub = seleccionAnterior(seleccion, geo);
  assert.deepEqual(sub, { tematica: "Ambiente", sub: "Ambiente::Agua", campana: null, aporte: null });
  const tematica = seleccionAnterior(sub, geo);
  assert.deepEqual(tematica, { ...SELECCION_VACIA, tematica: "Ambiente" });
  assert.deepEqual(seleccionAnterior(tematica, geo), SELECCION_VACIA);
});

test("regresar desde un punto conserva su campaña y la subtemática", () => {
  const seleccion = seleccionarCampana(campana, geo);
  assert.deepEqual(seleccionAnterior({ ...seleccion, aporte: 12 }, geo), seleccion);
});

test("el regreso recupera el padre de una selección antigua sin subtemática", () => {
  assert.equal(seleccionAnterior({ ...SELECCION_VACIA, campana: 7 }, geo).sub, "Ambiente::Agua");
});

test("una campaña fuera del dibujo permite regresar a su temática y al inicio", () => {
  const sinNodo = { campanas: [] };
  const seleccion = seleccionarCampana(campana, sinNodo);
  assert.deepEqual(seleccionAnterior(seleccion, sinNodo), { ...SELECCION_VACIA, tematica: "Ambiente" });
  assert.deepEqual(seleccionAnterior(SELECCION_VACIA, sinNodo), SELECCION_VACIA);
});
