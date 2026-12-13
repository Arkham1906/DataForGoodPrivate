import { descargarPdfDeTablero } from "@/lib/exportar-tablero-pdf";
import type { Periodo } from "@/lib/periodo";

export function descargarPdfDelRevisor(periodo: Periodo): Promise<void> {
  return descargarPdfDeTablero({
    idTablero: "tablero-del-revisor",
    titulo: "Revisor de aportes",
    nombreArchivo: "tablero-revisor",
    periodo,
  });
}
