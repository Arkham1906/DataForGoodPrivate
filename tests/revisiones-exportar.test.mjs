import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync } from "node:fs";

const raiz = fileURLToPath(new URL("..", import.meta.url));

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(pathToFileURL(resolve(raiz, `${specifier.slice(2)}.ts`)).href, context);
    }
    if (specifier.startsWith(".") && context.parentURL) {
      const destino = resolve(fileURLToPath(new URL(".", context.parentURL)), specifier);
      if (existsSync(`${destino}.ts`)) {
        return nextResolve(pathToFileURL(`${destino}.ts`).href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const xlsx = await import("@e965/xlsx");
const { crearLibroDelTableroDelRevisor } = await import("../lib/revisiones/exportar-tablero.ts");

test("el tablero del revisor se exporta con todas sus estadísticas", () => {
  const libro = crearLibroDelTableroDelRevisor(xlsx, {
    periodo: { clave: "mes", desde: null, hasta: null },
    datos: {
      campanas: 2,
      porRevisar: 3,
      pendienteMasAntiguo: null,
      aceptados: 6,
      rechazados: 2,
      revisados: 6,
      revisadosEnPeriodo: 4,
      hoy: 1,
      semana: 3,
      medianaDeRespuesta: 3600,
      promedioDeEstrellas: 4.5,
      porEstrellas: [0, 0, 1, 2, 3],
      actividad: { unidad: "day", desde: "2026-12-01", hasta: "2026-12-11", cubetas: [] },
      distribucion: { aceptados: 6, rechazados: 2, pendientes: 3 },
      respuestaPorPeriodo: [],
      porCampana: [{ id: 10, nombre: "Campaña prueba", revisados: 8 }],
      antiguedadPendientes: [
        { clave: "0-3", cantidad: 1 },
        { clave: "4-7", cantidad: 1 },
        { clave: "8-15", cantidad: 1 },
        { clave: "16-30", cantidad: 0 },
        { clave: "mas-30", cantidad: 0 },
      ],
      actividadDiaria: { desde: "2026-12-01", hasta: "2026-12-11", dias: [] },
      porTipo: [{ tipo: "foto", cantidad: 5 }],
    },
  });

  assert.deepEqual(libro.SheetNames, [
    "Resumen",
    "Distribución",
    "Tiempo de respuesta",
    "Por campaña",
    "Antigüedad pendientes",
    "Actividad",
    "Por tipo de dato",
    "Calificaciones",
  ]);
});
