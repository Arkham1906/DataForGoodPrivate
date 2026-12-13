"use client";

import DescargarReporte from "@/components/ui/DescargarReporte";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import {
  crearLibroDelTableroDelRevisor,
  type DatosParaExportarTableroDelRevisor,
} from "@/lib/revisiones/exportar-tablero";

export default function BotonDescargarTablero(props: DatosParaExportarTableroDelRevisor) {
  async function descargar(formato: "pdf" | "excel") {
    if (formato === "pdf") {
      const { descargarPdfDelRevisor } = await import("@/lib/revisiones/exportar-tablero-pdf");
      await descargarPdfDelRevisor(props.periodo);
    } else {
      const xlsx = await import("@e965/xlsx");
      const libro = crearLibroDelTableroDelRevisor(xlsx, props);
      xlsx.writeFileXLSX(libro, `tablero-revisor-${hoyEnTepic()}.xlsx`);
    }
  }

  return <DescargarReporte onDescargar={descargar} />;
}
