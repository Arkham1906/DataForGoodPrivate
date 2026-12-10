// Pestañas de arriba en las dos zonas de supervisión: Tablero / Campañas / Reportes (Amonestaciones
// en /supervision). Las sanciones se abren desde un caso, sin pestaña propia para el supervisor común.
// Rutas en lib/moderacion/rutas.ts; las pestañas son components/sistema/subtabs.

import Subtabs from "@/components/sistema/subtabs";
import { pestanasDeModeracion, rutasDeModeracion, type ZonaDeModeracion } from "@/lib/moderacion/rutas";

export default function PestanasDeModeracion({ zona, totales }: { zona: ZonaDeModeracion; totales?: { campanas?: number; reportes?: number } }) {
  const pestanas = pestanasDeModeracion(zona);
  const rutas = rutasDeModeracion(zona);
  // Marcas rojas con los pendientes del proveedor de cada zona: los de la persona en /supervision y, desde el
  // 2026-12-06, los del SuperUsuario en /supervisar (layout del panel; ahí «reportes» cuenta cada reporte).
  const pestanasConMarcas = pestanas.map((pestana) => ({
    ...pestana,
    cantidad: pestana.href === rutas.campanas ? totales?.campanas : pestana.href === rutas.reportes ? totales?.reportes : undefined,
    pendientes: pestana.href === "/supervision/campanas" ? { seccion: "supervision", excluirClaves: ["reportes"] }
      : pestana.href === "/supervisar" ? { seccion: "supervision", excluirClaves: ["reportes", "sin-supervisores"] }
      : pestana.href === "/supervision/reportes" || pestana.href === "/supervisar/reportes" ? { claves: ["reportes"] }
      : undefined,
  }));
  // Tres caben en una fila del teléfono (Subtabs la arma con 3 columnas).
  return pestanas.length > 3 ? (
    <Subtabs pestanas={pestanasConMarcas} etiquetaAria="Secciones de supervisión" distribuidasEnMovil />
  ) : (
    <Subtabs pestanas={pestanasConMarcas} etiquetaAria="Secciones de supervisión" unaFilaEnMovil />
  );
}
