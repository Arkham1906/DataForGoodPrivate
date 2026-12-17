export const ELEMENTOS_POR_PAGINA = 4;
export const CAMPANAS_POR_PAGINA = ELEMENTOS_POR_PAGINA;

export const CANTIDADES_DE_APORTES = [4, 8, 12, 16, 20, 24, 28, 32, 36, 40] as const;

export function cantidadDeAportes(valor: unknown): number {
  return CANTIDADES_DE_APORTES.find((cantidad) => String(cantidad) === valor) ?? 4;
}

/** Hasta siete páginas: tres antes y tres después, ajustadas en los extremos. */
export function paginasVisibles(pagina: number, totalPaginas: number): number[] {
  const cantidad = Math.min(7, Math.max(0, totalPaginas));
  const inicio = Math.max(1, Math.min(pagina - 3, totalPaginas - cantidad + 1));
  return Array.from({ length: cantidad }, (_, i) => inicio + i);
}

/** Limita el menú inicial; una búsqueda exacta permite saltar a cualquier página. */
export function opcionesDePagina(totalPaginas: number, busqueda: string): number[] {
  const texto = busqueda.trim();
  if (!texto) return Array.from({ length: Math.min(200, Math.max(0, totalPaginas)) }, (_, i) => i + 1);
  if (!/^\d+$/.test(texto)) return [];
  const numero = Number(texto);
  return Number.isSafeInteger(numero) && numero >= 1 && numero <= totalPaginas ? [numero] : [];
}
