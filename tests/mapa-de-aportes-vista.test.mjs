// El encuadre conserva todo el dibujo y el zoom mantiene el punto situado en el centro del visor.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ampliarMapa, encuadrarMapa, ZOOM_MAXIMO, ZOOM_MINIMO } from "../lib/gamificacion/mapa-de-aportes-vista.ts";

test("encuadra el grafo completo en visores bajos y estrechos", () => {
  for (const [ancho, alto] of [[1100, 380], [500, 260], [760, 320]]) {
    const vista = encuadrarMapa(ancho, alto, 900, 560);
    assert.ok(vista.escala <= 1);
    assert.ok(vista.x >= 23.99 && vista.y >= 23.99);
    assert.ok(vista.x + 900 * vista.escala <= ancho - 23.99);
    assert.ok(vista.y + 560 * vista.escala <= alto - 23.99);
  }
});

test("el zoom conserva el punto central después de desplazar el dibujo", () => {
  const vista = { x: -80, y: 45, escala: 0.7 };
  const centro = { x: 400, y: 190 };
  const ampliada = ampliarMapa(vista, 1.4, centro);
  assert.ok(Math.abs((centro.x - vista.x) / vista.escala - (centro.x - ampliada.x) / ampliada.escala) < 1e-9);
  assert.ok(Math.abs((centro.y - vista.y) / vista.escala - (centro.y - ampliada.y) / ampliada.escala) < 1e-9);
  assert.equal(ampliarMapa(vista, 20, centro).escala, ZOOM_MAXIMO);
  assert.equal(ampliarMapa(vista, 0.01, centro).escala, ZOOM_MINIMO);
});
