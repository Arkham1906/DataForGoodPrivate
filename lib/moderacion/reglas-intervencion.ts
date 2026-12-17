// Reglas sin acceso a la base para decidir si el SuperUsuario puede sustituir una sanción de reporte.
export const ORIGENES_INTERVENIBLES = ["usuario", "supervision"] as const;
export const SQL_ORIGENES_INTERVENIBLES = `(${ORIGENES_INTERVENIBLES.map((origen) => `'${origen}'`).join(", ")})`;

type ReporteLigado = {
  tipo: "campana" | "aporte";
  campana_id: number;
  aporte_id: number | null;
  origen: string;
  estado: string;
};

export function reportesAdmitenIntervencion(reportes: readonly ReporteLigado[]): boolean {
  if (reportes.length === 0) return false;

  const primero = reportes[0];
  return reportes.every(
    (reporte) =>
      reporte.estado === "sancionado" &&
      ORIGENES_INTERVENIBLES.some((origen) => origen === reporte.origen) &&
      reporte.tipo === primero.tipo &&
      reporte.campana_id === primero.campana_id &&
      reporte.aporte_id === primero.aporte_id,
  );
}
