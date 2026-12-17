// Resumen de un aporte en lista o cuadrícula. Comparte medidas, fuentes y distribución en todos los roles.
// Recibe los enlaces y metadatos de cada pantalla; no carga archivos ni decide permisos.
import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";
import { ESTILOS_DE_APORTE as estilos } from "./estilos-de-aportes";

export default function TarjetaDeAporte({
  href, titulo, descripcion, miniatura, estado, detalles, calificacion, accion, aviso,
  cuadricula = false, onClick,
}: {
  href?: string;
  titulo: string;
  descripcion: string;
  miniatura?: ReactNode;
  estado: ReactNode;
  detalles: ReactNode;
  calificacion?: ReactNode;
  accion?: ReactNode;
  aviso?: ReactNode;
  cuadricula?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const clase = `${estilos.base} ${href ? estilos.enlace : ""} ${cuadricula ? estilos.cuadricula : estilos.lista}`;
  const contenido = <>
      {aviso}
      {miniatura}
      <div className={`flex min-h-0 min-w-0 flex-1 flex-col gap-1 ${cuadricula ? "" : "justify-center"}`}>
        <div className="flex min-w-0 items-start justify-between gap-2">
          <h2 title={titulo} className={`${estilos.titulo} line-clamp-2 ${cuadricula ? "h-10" : ""}`}>{titulo}</h2>
          <span className={`shrink-0 ${cuadricula ? "max-w-[45%]" : "max-w-[50%]"}`}>{estado}</span>
        </div>
        <p title={descripcion} className={`${cuadricula ? estilos.descripcion : estilos.descripcionLista} ${cuadricula ? "line-clamp-2 h-10" : "truncate"}`}>{descripcion}</p>
        <div className={`${cuadricula ? estilos.datos : estilos.datosLista} ${cuadricula ? "mt-auto" : ""}`}>
          <div className={`flex max-h-9 flex-wrap items-center gap-x-3 gap-y-0 overflow-y-auto [overflow-wrap:anywhere] ${cuadricula ? "" : "md:max-h-[18px]"}`}>{detalles}</div>
          <div className="mt-1 flex min-h-[18px] flex-wrap items-center justify-between gap-x-2 gap-y-0">
            {calificacion}
            {accion && <span className="ml-auto font-semibold text-brand-600">{accion}</span>}
          </div>
        </div>
      </div>
  </>;
  return href ? <Link href={href} onClick={onClick} className={clase}>{contenido}</Link>
    : <article className={clase}>{contenido}</article>;
}
