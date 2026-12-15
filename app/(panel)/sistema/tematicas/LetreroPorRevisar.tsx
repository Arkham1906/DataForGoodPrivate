// Letrero «Por revisar» de una temática o subtemática propuesta en /sistema/tematicas (2026-12-13, a pedido del
// usuario: «que no parezca un botón»). Mismos colores ámbar que `Tag tone="warn"`, pero sin forma de botón: esquinas
// casi rectas, sin borde, letra pequeña en mayúsculas con un punto delante, y junto al nombre en vez de entre
// «Rechazar» y «Aprobar». Sin estado ni efectos: lo usan la página (servidor) y EtiquetasDeTematica (cliente).

export default function LetreroPorRevisar() {
  return (
    <span className="ml-2 inline-flex shrink-0 cursor-default whitespace-nowrap select-none items-center gap-1 rounded-sm bg-warning-50 px-1.5 py-px align-middle text-11 font-semibold uppercase tracking-[0.06em] text-warning-800">
      <span className="size-1.5 rounded-full bg-warning-600" aria-hidden="true" />
      Por revisar
    </span>
  );
}
