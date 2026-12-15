import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, beforeEach } from "node:test";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const modulos = {
  "@/lib/supervision/alcance-tematico": "export const errorDeAlcance = async () => globalThis.errorAlcanceReporte;",
  "next/server": "export const NextResponse = { json: (datos, opciones) => Response.json(datos, opciones) };",
  "@/lib/session": "export const getSessionUser = async () => globalThis.usuarioReporte;",
  "@/lib/db": "export const pool = { query: (...args) => globalThis.consultaReporte(...args) };",
  "@/lib/auditoria": "export const registrarAuditoria = async (dato) => globalThis.auditoriasReporte.push(dato);",
  "@/lib/notificaciones/avisos-a-supervisores": "export const avisarReporteASupervisores = (dato) => globalThis.avisosReporte.push(dato);",
  "@/lib/usuarios/tabla-roles": "export const condicionDeRol = () => 'TRUE';",
  "@/lib/sanciones": "export const SQL_SANCION_BLOQUEANTE = 'FALSE';",
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (modulos[specifier]) return { url: `data:text/javascript,${encodeURIComponent(modulos[specifier])}`, shortCircuit: true };
    if (specifier.startsWith("@/")) return nextResolve(pathToFileURL(resolve(raiz, `${specifier.slice(2)}.ts`)).href, context);
    return nextResolve(specifier, context);
  },
});
const { reportarCampana, estadoDeReportePropio } = await import("../lib/reportes/reportes.ts");
const { POST } = await import("../app/api/campanas/[id]/reportar-supervision/route.ts");
let consultas;
let campana;
let duplicado;
beforeEach(() => {
  consultas = [];
  campana = { creator_id: 10, supervisor_id: 20, status: "activa" };
  duplicado = false;
  globalThis.errorAlcanceReporte = null;
  globalThis.auditoriasReporte = [];
  globalThis.avisosReporte = [];
  globalThis.usuarioReporte = { id: "20", role: ["supervisor"] };
  globalThis.consultaReporte = async (sql, parametros) => {
    consultas.push({ sql, parametros });
    if (sql.includes("FROM campanas WHERE")) return { rows: campana ? [campana] : [] };
    if (sql.includes("INSERT INTO reportes")) return { rowCount: duplicado ? 0 : 1, rows: duplicado ? [] : [{ id: 31 }] };
    throw new Error(`Consulta inesperada: ${sql}`);
  };
});
const entrada = { campanaId: 12, usuarioId: 20, motivo: "Spam o publicidad", descripcion: "", desdeSupervision: true };

test("el supervisor envía a SuperUsuario sin notificar a otros supervisores ni mutar la campaña", async () => {
  assert.deepEqual(await reportarCampana(entrada), { ok: true });
  assert.equal(consultas.length, 2);
  assert.equal(consultas[1].parametros.at(-1), "supervisor");
  assert.equal(globalThis.avisosReporte.length, 0);
  assert.equal(globalThis.auditoriasReporte[0].detalle.destino, "superusuario");
});
test("rechaza una campaña ajena, propia, borrador o inexistente antes de insertar", async () => {
  for (const datos of [null, { ...campana, supervisor_id: 21 }, { ...campana, creator_id: 20 }, { ...campana, status: "borrador" }]) {
    campana = datos;
    consultas = [];
    const resultado = await reportarCampana(entrada);
    assert.equal(resultado.ok, false);
    assert.equal(consultas.length, 1);
  }
});
test("no acepta un reporte vacío, motivo ajeno al catálogo o ID inválido", async () => {
  for (const datos of [{ motivo: "", descripcion: "  " }, { motivo: "No existe" }, { campanaId: NaN }]) {
    assert.equal((await reportarCampana({ ...entrada, ...datos })).status, 400);
  }
  assert.equal(consultas.length, 0);
});
test("no duplica reportes ni emite una nueva auditoría", async () => {
  duplicado = true;
  assert.equal((await reportarCampana(entrada)).status, 409);
  assert.equal(globalThis.auditoriasReporte.length, 0);
});
test("conserva el destino habitual del reporte de un participante", async () => {
  assert.equal((await reportarCampana({ ...entrada, desdeSupervision: false })).ok, true);
  assert.equal(consultas[1].parametros.at(-1), "usuario");
  assert.equal(globalThis.avisosReporte.length, 1);
});
test("recupera el estado propio resuelto o pendiente para no volver a ofrecer el envío", async () => {
  for (const estado of ["pendiente", "descartado", "sancionado"]) {
    globalThis.consultaReporte = async (_, parametros) => {
      assert.deepEqual(parametros, [12, 20]);
      return { rows: [{ estado, origen: "supervisor" }] };
    };
    assert.deepEqual(await estadoDeReportePropio({ tipo: "campana", id: 12 }, 20), { estado, origen: "supervisor" });
  }
});

const contexto = { params: Promise.resolve({ id: "12" }) };
const solicitud = (body) => new Request("http://localhost/api/campanas/12/reportar-supervision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
test("la ruta exige sesión y rol de supervisor antes de consultar la campaña", async () => {
  globalThis.usuarioReporte = null;
  assert.equal((await POST(solicitud(entrada), contexto)).status, 401);
  globalThis.usuarioReporte = { id: "20", role: ["revisor"] };
  assert.equal((await POST(solicitud(entrada), contexto)).status, 403);
  assert.equal(consultas.length, 0);
});
test("la ruta no confía en el actor ni en el destino indicados por el navegador", async () => {
  const respuesta = await POST(solicitud({ ...entrada, usuarioId: 10, desdeSupervision: false }), contexto);
  assert.equal(respuesta.status, 201);
  assert.equal(consultas[1].parametros[2], 20);
  assert.equal(consultas[1].parametros.at(-1), "supervisor");
  assert.match((await respuesta.json()).message, /SuperUsuario/);
});
test("la ruta valida el cuerpo y propaga la prohibición de reportar campañas ajenas", async () => {
  assert.equal((await POST(solicitud(null), contexto)).status, 400);
  campana.supervisor_id = 21;
  assert.equal((await POST(solicitud(entrada), contexto)).status, 403);
});

test("permite reportar una campaña disponible antes de aceptarla o rechazarla sin tomarla", async () => {
  campana = { creator_id: 10, supervisor_id: null, supervisado_por_root: false, status: "en_revision", tematica: "Educación" };
  assert.equal((await POST(solicitud(entrada), contexto)).status, 201);
  assert.equal(consultas.length, 2);
  assert.equal(campana.status, "en_revision");
  assert.equal(campana.supervisor_id, null);
  assert.equal(globalThis.avisosReporte.length, 0);
});
test("no ofrece el reporte previo sobre campañas de otro supervisor, de root o fuera de alcance", async () => {
  const base = { creator_id: 10, supervisor_id: null, supervisado_por_root: false, status: "en_revision", tematica: "Educación" };
  for (const cambios of [{ supervisor_id: 21 }, { supervisado_por_root: true }]) {
    campana = { ...base, ...cambios };
    assert.equal((await reportarCampana(entrada)).status, 403);
  }
  campana = base;
  globalThis.errorAlcanceReporte = "Fuera de tu alcance";
  assert.equal((await reportarCampana(entrada)).status, 403);
});
