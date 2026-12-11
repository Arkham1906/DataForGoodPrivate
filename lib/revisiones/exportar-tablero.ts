import type * as XLSX from "@e965/xlsx";
import { duracion } from "@/lib/duracion";
import { hoyEnTepic, ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { textoDelPeriodo, type Periodo } from "@/lib/periodo";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import type { DashboardDelRevisor } from "./dashboard";

export type DatosParaExportarTableroDelRevisor = {
  datos: DashboardDelRevisor;
  periodo: Periodo;
};

type Celda = string | number | null;

const fechaYHora = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: ZONA_DE_CAMPANAS,
});

export function crearLibroDelTableroDelRevisor(
  xlsx: typeof XLSX,
  { datos, periodo }: DatosParaExportarTableroDelRevisor,
) {
  const libro = xlsx.utils.book_new();
  function agregar(nombre: string, filas: Celda[][], anchos: number[]) {
    const hoja = xlsx.utils.aoa_to_sheet(filas);
    hoja["!cols"] = anchos.map((wch) => ({ wch }));
    xlsx.utils.book_append_sheet(libro, hoja, nombre);
  }

  const decididos = datos.aceptados + datos.rechazados;
  const distribucionTotal = datos.distribucion.aceptados + datos.distribucion.rechazados + datos.distribucion.pendientes;
  agregar("Resumen", [
    ["Tablero de Revisor de aportes"],
    ["Fecha de descarga", hoyEnTepic()],
    ["Periodo", textoDelPeriodo(periodo)],
    ["Indicador", "Valor", "Detalle"],
    ["Campañas donde eres revisor", datos.campanas],
    ["Por revisar", datos.porRevisar, datos.pendienteMasAntiguo ? `Más antiguo: ${fechaYHora.format(new Date(datos.pendienteMasAntiguo))}` : "Todo al día"],
    ["Aportes revisados", datos.revisados],
    ["Aportes revisados en el periodo", datos.revisadosEnPeriodo],
    ["Revisados hoy", datos.hoy],
    ["Revisados en los últimos 7 días", datos.semana],
    ["Aceptados", datos.aceptados],
    ["Rechazados", datos.rechazados],
    ["Tasa de aceptación", decididos ? `${Math.round((datos.aceptados * 100) / decididos)}%` : "Sin decisiones"],
    ["Tiempo de respuesta mediano", datos.medianaDeRespuesta === null ? "Sin datos" : duracion(datos.medianaDeRespuesta)],
    ["Tiempo de respuesta mediano (segundos)", datos.medianaDeRespuesta],
    ["Promedio de calificación", datos.promedioDeEstrellas],
  ], [38, 22, 48]);

  agregar("Distribución", [
    ["Estado", "Cantidad", "Porcentaje"],
    ["Aceptados", datos.distribucion.aceptados, distribucionTotal ? datos.distribucion.aceptados / distribucionTotal : 0],
    ["Rechazados", datos.distribucion.rechazados, distribucionTotal ? datos.distribucion.rechazados / distribucionTotal : 0],
    ["Pendientes", datos.distribucion.pendientes, distribucionTotal ? datos.distribucion.pendientes / distribucionTotal : 0],
    ["Total", distribucionTotal, 1],
  ], [24, 14, 16]);

  agregar("Tiempo de respuesta", [
    ["Periodo", "Mediana", "Mediana (segundos)", "Decisiones"],
    ...datos.respuestaPorPeriodo.map((punto) => [
      punto.detalle,
      punto.mediana === null ? "Sin decisiones" : duracion(punto.mediana),
      punto.mediana,
      punto.cantidad,
    ]),
  ], [48, 22, 24, 14]);

  agregar("Por campaña", [
    ["ID", "Campaña", "Aportes revisados"],
    ...datos.porCampana.map((campana) => [campana.id, campana.nombre, campana.revisados]),
  ], [12, 52, 22]);

  agregar("Antigüedad pendientes", [
    ["Intervalo", "Aportes pendientes"],
    ["0 a 3 días", datos.antiguedadPendientes.find((dato) => dato.clave === "0-3")?.cantidad ?? 0],
    ["4 a 7 días", datos.antiguedadPendientes.find((dato) => dato.clave === "4-7")?.cantidad ?? 0],
    ["8 a 15 días", datos.antiguedadPendientes.find((dato) => dato.clave === "8-15")?.cantidad ?? 0],
    ["16 a 30 días", datos.antiguedadPendientes.find((dato) => dato.clave === "16-30")?.cantidad ?? 0],
    ["Más de 30 días", datos.antiguedadPendientes.find((dato) => dato.clave === "mas-30")?.cantidad ?? 0],
  ], [26, 24]);

  agregar("Actividad", [
    ["Fecha", "Aceptados", "Rechazados", "Total"],
    ...datos.actividadDiaria.dias.map((dia) => [
      dia.dia,
      dia.aceptados,
      dia.rechazados,
      dia.aceptados + dia.rechazados,
    ]),
  ], [16, 14, 14, 14]);

  agregar("Por tipo de dato", [
    ["Tipo", "Aportes revisados", "Porcentaje"],
    ...datos.porTipo.map((dato) => [
      NOMBRE_DE_TIPO[dato.tipo],
      dato.cantidad,
      datos.porTipo.reduce((total, tipo) => total + tipo.cantidad, 0)
        ? dato.cantidad / datos.porTipo.reduce((total, tipo) => total + tipo.cantidad, 0)
        : 0,
    ]),
  ], [24, 22, 16]);

  agregar("Calificaciones", [
    ["Estrellas", "Aportes"],
    ...datos.porEstrellas.map((cantidad, i) => [i + 1, cantidad]),
  ], [16, 16]);

  return libro;
}
