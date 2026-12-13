"use client";

import DescargarReporte from "@/components/ui/DescargarReporte";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import { crearLibroDelTablero, type DatosParaExportarTablero } from "@/lib/supervision/exportar-tablero";

export default function BotonDescargarTablero(props: DatosParaExportarTablero) {
  async function descargar(formato: "pdf" | "excel") {
    const root = props.zona === "supervisar";
    const nombreArchivo = root ? "tablero-superusuario" : "tablero-supervisor";
    if (formato === "pdf") {
      const { descargarPdfDeTablero } = await import("@/lib/exportar-tablero-pdf");
      await descargarPdfDeTablero({
        idTablero: "tablero-del-supervisor",
        titulo: root ? "Supervisión - SuperUsuario" : "Supervisión",
        nombreArchivo,
        periodo: props.periodo,
      });
    } else {
      const xlsx = await import("@e965/xlsx");
      const libro = crearLibroDelTablero(xlsx, props);
      xlsx.writeFileXLSX(libro, `${nombreArchivo}-${hoyEnTepic()}.xlsx`);
    }
  }

  return <DescargarReporte className="ml-auto" onDescargar={descargar} />;
}
