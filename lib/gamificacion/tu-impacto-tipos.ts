// Contrato de «Tu impacto» del Resumen (2026-12-05; el Dr. pidió que el Resumen muestre información nueva y no una versión
// corta de las otras pestañas; opción B aprobada: sección del Resumen, no pestaña). Sin imports de servidor: lo importa el
// componente cliente. Solo lo ve quien aportó; no se compara con nadie (RF-GAM-91 y 93).

export type PorcionDeImpacto = {
  /** Nombre ya legible: «Calidad del agua», «Foto». */
  nombre: string;
  /** Aportes aceptados tuyos en esa temática o de ese tipo. */
  aceptados: number;
  /** Solo temáticas: el mapa de Mis aportes la dibuja, así que se puede abrir acercado a ella. */
  enElMapa?: boolean;
};

export type DatosDeImpacto = {
  /** Conjuntos de datos abiertos publicados (como en /datos) con al menos un aporte aceptado tuyo. */
  conjuntos: number;
  /** Descargas de esos conjuntos completos, no solo de tus aportes. */
  descargas: number;
  /** Campañas con aportes aceptados tuyos que llegaron a su meta. */
  metasCumplidas: number;
  /** Aportes tuyos que hoy salen como destacados y en qué campañas (lib/aportes/destacados.ts; 2026-12-06). */
  destacados: { aportes: number; campanas: { id: string; nombre: string }[] };
  /** Total de aportes aceptados tuyos (el centro de la dona). */
  aceptados: number;
  /** De más a menos aceptados; a igual cuenta, alfabético. */
  porTematica: PorcionDeImpacto[];
  porTipo: PorcionDeImpacto[];
  /** Aportes aceptados por estrellas (1 a 5), de Excepcional a Suficiente; sin calificación no cuentan (2026-12-17). */
  porCalificacion: { estrellas: number; aportes: number }[];
  /** Promedio de estrellas de los aceptados calificados; null si ninguno tiene calificación. */
  promedio: number | null;
};
