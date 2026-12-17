// Medidas y tipografía comunes a las tarjetas de aportes, públicas y de los distintos roles.
// Cada formato conserva una altura uniforme; el ancho se adapta al contenedor de la pantalla.
export const ESTILOS_DE_APORTE = {
  base: "relative min-w-0 rounded-lg border border-system-200 bg-white font-sans shadow-sm",
  enlace: "transition-colors hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
  lista: "flex h-32 items-center gap-3 px-4 py-3 text-11 leading-[18px] has-[>.aviso-pendiente]:pr-9",
  cuadricula: "flex h-88 flex-col gap-2 p-3 text-12 leading-[18px]",
  filas: "grid grid-cols-1 auto-rows-fr gap-3",
  rejilla: "grid grid-cols-1 auto-rows-fr gap-3 sm:grid-cols-2 xl:grid-cols-4",
  miniaturaLista: "h-14 w-14 shrink-0 object-cover",
  miniaturaCuadricula: "h-44 w-full shrink-0 object-cover",
  titulo: "min-w-0 text-14 font-bold leading-5 text-system-900",
  descripcion: "text-13 leading-5 text-system-600 [overflow-wrap:anywhere]",
  descripcionLista: "text-12 leading-[18px] text-system-600 [overflow-wrap:anywhere]",
  datos: "text-12 leading-[18px] text-system-600",
  datosLista: "text-11 leading-[18px] text-system-600",
  etiqueta: "!py-0.5 !font-sans !text-12 !leading-4",
  calificacion: "text-14",
  recompensa: "!font-sans !text-12",
} as const;
