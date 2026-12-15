import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { consultaConFiltros } from "../lib/filtros-en-la-url.ts";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime.js";

const raiz = fileURLToPath(new URL("..", import.meta.url));
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/navigation" || specifier === "next/link") return nextResolve(`${specifier}.js`, context);
    const ruta = specifier.startsWith("@/") ? resolve(raiz, specifier.slice(2))
      : specifier.startsWith(".") && context.parentURL?.startsWith(pathToFileURL(raiz).href) && !context.parentURL.includes("node_modules")
        ? fileURLToPath(new URL(specifier, context.parentURL)) : null;
    if (ruta) {
      const archivo = [ruta, `${ruta}.tsx`, `${ruta}.ts`].find(existsSync);
      if (archivo) return nextResolve(pathToFileURL(archivo).href, context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.endsWith(".tsx")) return nextLoad(url, context);
    const source = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    return { source, format: "module", shortCircuit: true };
  },
});

const { default: FiltrosDeUsuarios } = await import("../app/(panel)/usuarios/filtros.tsx");
const { default: FiltrosEnLaUrl } = await import("../components/sistema/FiltrosEnLaUrl.tsx");
const { default: FiltrosDeCampanas } = await import("../app/(panel)/sistema/campanas/filtros.tsx");
const { default: ListaDeAbandonadas } = await import("../app/(panel)/sistema/campanas/abandonadas/lista.tsx");

function renderizar(componente, props, consulta = "") {
  const noNavegar = () => { throw new Error("El render no debe navegar"); };
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: { push: noNavegar, replace: noNavegar } },
    createElement(PathnameContext.Provider, { value: "/usuarios" },
      createElement(SearchParamsContext.Provider, { value: new URLSearchParams(consulta) }, createElement(componente, props)))));
}

test("abandonadas conserva la temática y el orden al abrir una ficha y muestra las salidas sin ficha", () => {
  const filtros = { filtro: "", q: "agua", tematica: "Educación", orden: "nombre_asc", cantidad: "4" };
  const salida = { fecha: "2026-12-11T09:29:00.000Z", actor: "Supervisor anterior", actual: "SuperUsuario", motivo: "Salida registrada" };
  const html = renderizar(ListaDeAbandonadas, {
    filtros,
    porPagina: 4,
    listado: {
      total: 8, pagina: 2, tematicas: ["Educación", "Salud"],
      campanas: [
        { ...salida, existe: true, campana: { id: "14", name: "Agua limpia", tematica: "Educación", dataTypes: ["foto"], goalContributions: 12 } },
        { ...salida, existe: false, campana: { id: "15", name: "Agua de la comunidad" }, actual: null },
      ],
    },
  }, "q=agua&tematica=Educaci%C3%B3n&orden=nombre_asc&cantidad=4&pagina=2");
  assert.match(html, /href="\/sistema\/campanas\/14\?q=agua&amp;tematica=Educaci%C3%B3n&amp;orden=nombre_asc&amp;pagina=2&amp;cantidad=4&amp;origen=abandonadas"/);
  assert.match(html, /<option value="Educación" selected="">Educación<\/option>/);
  assert.match(html, /<option value="nombre_asc" selected="">Nombre: A a Z<\/option>/);
  assert.match(html, /Supervisión actual:.*SuperUsuario/);
  assert.match(html, /Agua de la comunidad/);
  assert.doesNotMatch(html, /href="\/sistema\/campanas\/15/);
});

test("combina filtros, reinicia la página y conserva pestaña, orden y cantidad", () => {
  const consulta = consultaConFiltros("estado=aceptados&orden=antiguos&cantidad=12&pagina=5&tipo=foto", { tipo: "video", busqueda: "café" });
  const params = new URLSearchParams(consulta);
  assert.equal(params.get("pagina"), null);
  assert.equal(params.get("estado"), "aceptados");
  assert.equal(params.get("orden"), "antiguos");
  assert.equal(params.get("cantidad"), "12");
  assert.equal(params.get("tipo"), "video");
  assert.equal(params.get("busqueda"), "café");
});

test("limpiar solo retira los filtros indicados y conserva parámetros de regreso", () => {
  const consulta = consultaConFiltros("origen=historial&estado=pendientes&cantidad=8&q=agua&tipo=foto&desde=2026-12-01&hasta=2026-12-15&pagina=3", {
    q: "", tipo: "", desde: "", hasta: "",
  });
  assert.equal(consulta, "origen=historial&estado=pendientes&cantidad=8");
});

test("aplica juntos los filtros móviles y admite varios tipos de dato", () => {
  const consulta = consultaConFiltros("pagina=9&tematica=Salud&etiqueta=vacunas", {
    tematica: "Educación", etiqueta: "", tipo: "foto,video", vigencia: "7d", supervision: "mia",
  });
  const params = new URLSearchParams(consulta);
  assert.equal(params.get("tematica"), "Educación");
  assert.equal(params.get("etiqueta"), null);
  assert.equal(params.get("tipo"), "foto,video");
  assert.equal(params.get("vigencia"), "7d");
  assert.equal(params.get("supervision"), "mia");
  assert.equal(params.get("pagina"), null);
});

const datosDeUsuario = {
  q: "", rol: "", estado: "", organizacion: "", especialidad: "",
  organizaciones: { opciones: [{ nombre: "CICESE", total: 2 }], sinDato: 0 },
  especialidades: { opciones: [], sinDato: 0 },
};

test("usuarios conserva seleccionada la organización aunque el enlace use otras mayúsculas", () => {
  const html = renderizar(FiltrosDeUsuarios, { ...datosDeUsuario, organizacion: "cicese" }, "organizacion=cicese");
  assert.match(html, /<option value="cicese" selected="">CICESE \(2\)<\/option>/);
  assert.match(html, /aria-label="Abrir filtros"/);
  assert.match(html, /Limpiar filtros/);
});

test("usuarios conserva enlaces con roles antiguos y valores que ya no tienen cuentas", () => {
  const html = renderizar(FiltrosDeUsuarios, {
    ...datosDeUsuario, rol: "sin_creador", organizacion: "__ninguna", especialidad: "Especialidad anterior",
  }, "rol=sin_creador&organizacion=__ninguna&especialidad=Especialidad+anterior");
  assert.match(html, /<option value="sin_creador" selected="">Sin rol de creador<\/option>/);
  assert.match(html, /<option value="__ninguna" selected="">Sin organización \(0\)<\/option>/);
  assert.match(html, /<option value="Especialidad anterior" selected="">Especialidad anterior \(0\)<\/option>/);
});

test("una búsqueda sin selectores no muestra un panel móvil vacío", () => {
  const html = renderizar(FiltrosEnLaUrl, { busqueda: { etiqueta: "Buscar", placeholder: "Buscar" } });
  assert.match(html, /type="search"/);
  assert.doesNotMatch(html, /Abrir filtros|Limpiar filtros/);
});

test("campañas conserva sus filtros administrativos e identifica cada control sin duplicados", () => {
  const html = renderizar(FiltrosDeCampanas, {
    estado: "activa", q: "", tematica: "Salud", etiqueta: "prevención", tipo: "foto,video",
    vigencia: "7d", supervision: "mia", orden: "vence", tematicas: ["Salud"],
    etiquetasPorTematica: { Salud: ["prevención"] },
  }, "estado=activa&cantidad=12&orden=vence");
  for (const etiqueta of ["Filtrar por supervisión", "Filtrar por vigencia", "Filtrar por etiqueta", "Ordenar por", "Abrir filtros"])
    assert.ok(html.includes(etiqueta), etiqueta);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((coincidencia) => coincidencia[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.match(html, /Foto, Video/);
});
