import type * as XLSX from "@e965/xlsx";
import { porcentajeDeMeta } from "@/lib/campanas/meta";
import { duracion } from "@/lib/duracion";
import { hoyEnTepic, ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { textoDelPeriodo, type Periodo } from "@/lib/periodo";
import type { ZonaDeModeracion } from "@/lib/moderacion/rutas";
import type { AlcanceDeSupervision } from "./alcance-tematico";
import type { DashboardDelSupervisor } from "./dashboard";

export type DatosParaExportarTablero = {
  datos: DashboardDelSupervisor;
  periodo: Periodo;
  zona: ZonaDeModeracion;
  alcance?: AlcanceDeSupervision | null;
};

const fechaYHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA_DE_CAMPANAS });
type Celda = string | number | null;

export function crearLibroDelTablero(xlsx: typeof XLSX, { datos, periodo, zona, alcance }: DatosParaExportarTablero) {
  const libro = xlsx.utils.book_new();
  function agregar(nombre: string, filas: Celda[][], anchos: number[], columnasPorcentaje: number[] = []) {
    const hoja = xlsx.utils.aoa_to_sheet(filas);
    hoja["!cols"] = anchos.map((wch) => ({ wch }));
    for (const columna of columnasPorcentaje) {
      filas.forEach((_, fila) => {
        const celda = hoja[xlsx.utils.encode_cell({ c: columna, r: fila })];
        if (celda?.t === "n") celda.z = "0%";
      });
    }
    xlsx.utils.book_append_sheet(libro, hoja, nombre);
  }

  const dictaminadas = datos.aceptadas + datos.rechazadas;
  const root = zona === "supervisar";
  agregar("Resumen", [
    ["Tablero de supervisión", root ? "SuperUsuario" : "Supervisor"],
    ["Fecha de descarga", hoyEnTepic()],
    ["Indicador", "Valor", "Detalle"],
    ["Por dictaminar", datos.porDictaminar, datos.esperaMasLarga ? `En espera desde ${fechaYHora.format(new Date(datos.esperaMasLarga))}` : null],
    ["Dictámenes de hoy", datos.hoy],
    ["Dictámenes en los últimos 7 días", datos.semana],
    ["Campañas activas", datos.supervisadas.activas],
    ["Campañas programadas", datos.supervisadas.programadas],
    ["Campañas pausadas", datos.supervisadas.pausadas],
    ["Campañas finalizadas", datos.supervisadas.finalizadas],
    ["Campañas aceptadas", datos.aceptadas],
    ["Campañas rechazadas", datos.rechazadas],
    ["Tasa de aceptación", dictaminadas ? `${Math.round(datos.aceptadas * 100 / dictaminadas)}%` : "Sin dictámenes"],
    ["Tiempo mediano de dictamen", datos.medianaDeDictamen === null ? "Sin datos" : duracion(datos.medianaDeDictamen), "Últimos 30 días"],
    ["Tiempo mediano en segundos", datos.medianaDeDictamen],
    ...(alcance ? [
      ["Especialidad", alcance.especialidad ?? "Sin especialidad"],
      ["Temáticas asignadas", alcance.tematicas.length || "Sin temáticas asignadas"],
    ] : []),
  ], [38, 23, 42]);

  if (alcance?.tematicas.length) {
    agregar("Temáticas asignadas", [["Temática"], ...alcance.tematicas.map((tema) => [tema])], [45]);
  }
  agregar("Tiempo de espera", [
    ["Tiempo en revisión", "A mi cargo", "Disponibles", "Total"],
    ...datos.resumenDeCampanas.esperaPorTramo.map((tramo) => [
      tramo.etiqueta, tramo.aMiCargo, tramo.disponibles, tramo.aMiCargo + tramo.disponibles,
    ]),
  ], [30, 14, 15, 12]);
  agregar("Avance de campañas activas", [
    ["ID de campaña", "Campaña", "Aportes aprobados", "Meta", "Avance", "Fecha de cierre"],
    ...datos.resumenDeCampanas.avance.map((campana) => [
      campana.id, campana.nombre, campana.aprobados, campana.meta,
      campana.meta > 0 ? porcentajeDeMeta(campana.aprobados, campana.meta) / 100 : "Sin meta", campana.cierre,
    ]),
  ], [15, 48, 21, 15, 14, 17], [4]);
  agregar("Dictámenes", [
    ["Periodo", textoDelPeriodo(periodo)],
    ["Desde", datos.actividad.desde, "Hasta", datos.actividad.hasta],
    ["Inicio del intervalo", "Intervalo", "Aceptadas", "Rechazadas"],
    ...datos.actividad.cubetas.map((cubeta) => [
      cubeta.inicio, cubeta.detalle, cubeta.valores[0] ?? 0, cubeta.valores[1] ?? 0,
    ]),
  ], [22, 48, 15, 15]);
  agregar("Motivos de rechazo", [
    ["Motivo", "Campañas rechazadas"],
    ...datos.motivos.map(({ motivo, total }) => [motivo, total]),
  ], [54, 23]);

  if (root) {
    agregar("Esperan tu dictamen", [
      ["ID de campaña", "Campaña", "Creador", "En revisión desde (hora local)", "Asignación"],
      ...datos.enEspera.map((campana) => [
        campana.id, campana.nombre, campana.creador,
        campana.desde ? fechaYHora.format(new Date(campana.desde)) : null, campana.tuya ? "A mi cargo" : "Disponible",
      ]),
    ], [15, 48, 35, 33, 18]);
    agregar("Por resolver", [
      ["Casos de reportes pendientes", datos.reportes],
      ["Datos abiertos por decidir", datos.datosPorDecidir],
      ["Campañas por reanudar", datos.porReanudar],
      ["ID de campaña", "Campaña", "Pendiente"],
      ...datos.porResolver.map((campana) => [
        campana.id, campana.nombre, campana.tipo === "datos" ? "Decidir sobre datos abiertos" : "Reanudar campaña",
      ]),
    ], [33, 48, 33]);
  }
  return libro;
}
