// Resumen de un aporte en lista o cuadrícula. Comparte medidas, fuentes y distribución en todos los roles.
// Recibe los enlaces y metadatos de cada pantalla; no carga archivos ni decide permisos.
import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";
import { ESTILOS_DE_APORTE as estilos } from "./estilos-de-aportes";

export default function TarjetaDeAporte({
  href, titulo, descripcion, nota, miniatura, estado, detalles, calificacion, accion, aviso,
  cuadricula = false, onClick,
}: {
  href?: string;
  titulo: string;
  descripcion: string;
  nota?: ReactNode;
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
  const calificacionYAccion = <div className="mt-1 flex min-h-[18px] flex-wrap items-center justify-between gap-x-2 gap-y-0">
    {calificacion}
    {accion && <span className="ml-auto font-semibold text-brand-600">{accion}</span>}
  </div>;
  const contenido = <>
      {aviso}
      {miniatura}
      {cuadricula ? (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <h2 title={titulo} className={`${estilos.titulo} line-clamp-2 h-10`}>{titulo}</h2>
            <span className="max-w-[45%] shrink-0">{estado}</span>
          </div>
          <p title={descripcion} className={`${estilos.descripcion} line-clamp-2 h-10`}>{descripcion}</p>
          {nota ? <div className={`${estilos.descripcion} line-clamp-1 min-h-5 text-error-700`} title={typeof nota === "string" ? nota : undefined}>{nota}</div> : null}
          <div className={`${estilos.datos} mt-auto`}>
            <div className="flex max-h-9 flex-wrap items-center gap-x-3 gap-y-0 overflow-y-auto [overflow-wrap:anywhere]">{detalles}</div>
            {calificacionYAccion}
          </div>
        </div>
      ) : (
        <div className="grid min-h-0 min-w-0 flex-1 grid-cols-2 items-center gap-4">
          <div className="min-w-0">
            <h2 title={titulo} className={`${estilos.titulo} line-clamp-2`}>{titulo}</h2>
            <p title={descripcion} className={`${estilos.descripcionLista} truncate`}>{descripcion}</p>
            {nota ? <p className={`${estilos.descripcionLista} line-clamp-1 text-error-700`} title={typeof nota === "string" ? nota : undefined}>{nota}</p> : null}
          </div>
          <div className={`${estilos.datosLista} min-w-0`}>
            <div className="flex justify-end">{estado}</div>
            <div className="flex max-h-9 flex-wrap items-center gap-x-3 gap-y-0 overflow-y-auto [overflow-wrap:anywhere]">{detalles}</div>
            {calificacionYAccion}
          </div>
        </div>
      )}
  </>;
  return href ? <Link href={href} onClick={onClick} className={clase}>{contenido}</Link>
    : <article className={clase}>{contenido}</article>;
}
