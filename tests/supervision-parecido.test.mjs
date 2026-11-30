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

const { medirSimilitud, esCoincidenciaUtil, PESOS_DEL_INDICE } = await import("../lib/supervision/parecido.ts");

const campana = {
  tematica: "Medio ambiente",
  name: "Medición de agua potable",
  description: "Analizar calidad del agua potable en Tepic",
  proposito: "investigacion_cientifica",
  etiquetas: ["Agua potable"],
  dataTypes: ["foto", "texto"],
  locationState: "Nayarit",
  locationCity: "Tepic",
  startDate: "2026-11-01",
  endDate: "2026-12-01",
};

test("compartir solo temática y contexto no sugiere un duplicado", () => {
  const otra = {
    ...campana,
    name: "Rescate de aves silvestres",
    description: "Contar nidos y registrar especies locales",
    etiquetas: ["Fauna"],
  };
  const similitud = medirSimilitud(campana, otra);
  assert.equal(similitud.porAspecto.tematica, 100);
  assert.equal(similitud.porAspecto.titulo, 0);
  assert.equal(similitud.porAspecto.descripcion, 0);
  assert.equal(esCoincidenciaUtil(similitud), false);
});

test("un contenido casi idéntico se muestra con porcentaje alto", () => {
  const similitud = medirSimilitud(campana, { ...campana });
  assert.equal(similitud.indice, 100);
  assert.equal(esCoincidenciaUtil(similitud), true);
});

test("un texto idéntico sigue siendo parecido aunque cambie la temática", () => {
  const similitud = medirSimilitud(campana, { ...campana, tematica: "Educación", etiquetas: [] });
  assert.equal(similitud.porAspecto.tematica, 0);
  assert.ok(similitud.indice >= 60);
  assert.equal(esCoincidenciaUtil(similitud), true);
});

test("la subtemática y los datos de contexto afinan el porcentaje", () => {
  const distinta = { ...campana, etiquetas: ["Contaminación"], dataTypes: ["audio"], locationCity: "Xalisco" };
  const igual = medirSimilitud(campana, campana);
  const parcial = medirSimilitud(campana, distinta);
  assert.ok(igual.indice > parcial.indice);
  assert.equal(parcial.porAspecto.subtematica, 0);
  assert.equal(parcial.porAspecto.tipos, 0);
});

test("sin subtemáticas y con alcance nacional en ambas campañas, los dos aspectos coinciden", () => {
  const sinSubtematica = { ...campana, etiquetas: [], todoElPais: true, locationState: "", locationCity: "" };
  const similitud = medirSimilitud(sinSubtematica, { ...sinSubtematica, description: "Otro objetivo" });
  assert.equal(similitud.porAspecto.subtematica, 100);
  assert.equal(similitud.porAspecto.lugar, 100);
  assert.equal(similitud.subtematicaConDatos, false);
  assert.equal(similitud.indice, 75);
});

test("una subtemática vacía no basta para sugerir campañas con distinto contenido", () => {
  const sinSubtematica = { ...campana, etiquetas: [], todoElPais: true };
  const otra = { ...sinSubtematica, name: "Rescate de aves", description: "Contar nidos", startDate: "2027-01-01", endDate: "2027-02-01" };
  const similitud = medirSimilitud(sinSubtematica, otra);
  assert.equal(similitud.porAspecto.subtematica, 100);
  assert.equal(esCoincidenciaUtil(similitud), false);
});

test("un lugar nacional y uno local no coinciden; una subtemática ausente en una sola campaña tampoco", () => {
  const nacional = { ...campana, etiquetas: [], todoElPais: true };
  const local = { ...campana, todoElPais: false };
  const similitud = medirSimilitud(nacional, local);
  assert.equal(similitud.porAspecto.subtematica, 0);
  assert.equal(similitud.porAspecto.lugar, 0);
});

test("el propósito de catálogo suma al índice cuando coincide y no cuando es diferente", () => {
  const igual = medirSimilitud(campana, campana);
  const distinto = medirSimilitud(campana, { ...campana, proposito: "educacion" });
  assert.equal(Object.values(PESOS_DEL_INDICE).reduce((total, peso) => total + peso, 0), 100);
  assert.equal(igual.porAspecto.proposito, 100);
  assert.equal(distinto.porAspecto.proposito, 0);
  assert.equal(igual.indice - distinto.indice, PESOS_DEL_INDICE.proposito);
});

test("cambiar las fechas no altera la similitud ni agrega un porcentaje de periodo", () => {
  const igual = medirSimilitud(campana, campana);
  const otrasFechas = medirSimilitud(campana, { ...campana, startDate: "2030-01-01", endDate: "2031-12-31" });
  assert.deepEqual(otrasFechas, igual);
  assert.equal(Object.hasOwn(otrasFechas.porAspecto, "periodo"), false);
});

test("dos propósitos Otro se comparan por su texto, no solo por la opción", () => {
  const actual = { ...campana, proposito: "otro", propositoOtro: "Capacitar docentes rurales" };
  const igual = medirSimilitud(actual, { ...actual });
  const diferente = medirSimilitud(actual, { ...actual, propositoOtro: "Reparar caminos" });
  assert.equal(igual.porAspecto.proposito, 100);
  assert.equal(diferente.porAspecto.proposito, 0);
});
