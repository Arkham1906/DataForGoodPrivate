// Desde el 2026-12-14 también salen los que borra el SuperUsuario («Borrar», lib/aportes/borrar-como-root.ts): cada
// renglón dice quién lo borró y, si fue el SuperUsuario, el motivo.
// Pestaña «Eliminados» de /aportes (2026-12-06, a pedido del usuario: "debe haber un registro de que borró el aporte,
// que solo vea el SuperUsuario en el apartado de aportes"). Un renglón por aporte que borró quien lo envió (regla de
// bb9c391: cualquier estado mientras la campaña no termine), del más reciente al más viejo: quién, de qué campaña,
// tipo, estado que tenía, cuándo lo mandó y cuándo lo borró, y los primeros caracteres de lo que escribió. El archivo
// se conserva para los aceptados archivados a partir del 14 dic 2026. Server Component; datos de
// listarAportesEliminados() (lib/aportes/bandeja.ts, tabla aportes_eliminados).

import Link from "next/link";

import TarjetaDeAporte from "@/components/aportes/TarjetaDeAporte";
import { ESTILOS_DE_APORTE as estilos } from "@/components/aportes/estilos-de-aportes";
import Tag from "@/components/ui/Tag";
import type { AporteEliminado } from "@/lib/aportes/bandeja";
import { BASE_PATH } from "@/lib/base-path";

// Las fechas ya vienen en hora de Tepic: se formatean en UTC para no moverlas.
const FECHA = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function formatear(instante: string): string {
  const [dia, hora] = instante.split("T");
  const [y, m, d] = dia.split("-").map(Number);
  return `${FECHA.format(new Date(Date.UTC(y, m - 1, d))).replace(".", "")} · ${hora}`;
}

export default function AportesEliminados({ eliminados }: { eliminados: AporteEliminado[] }) {
  return (
    <ul aria-label="Aportes eliminados" className={estilos.filas}>
      {eliminados.map((e) => (
        <li key={e.id}>
          <TarjetaDeAporte
            titulo={e.participante}
            descripcion={e.resumen || e.campana}
            estado={<Tag tone={e.etapa.tono} className={estilos.etiqueta}>{e.etapa.texto}</Tag>}
            detalles={<>
              {e.campanaId ? <Link href={`/sistema/campanas/${e.campanaId}`} className="text-brand-700 hover:underline">{e.campana}</Link> : <span>{e.campana}</span>}
              <span>{e.tipo}</span>
              <span>Enviado: {formatear(e.enviadoEn)}</span>
              <span>Eliminado: {formatear(e.eliminadoEn)}</span>
              <span>{e.porSuperUsuario ? "Lo borraste tú" : "Lo borró quien lo envió"}</span>
              {e.conArchivo && <span>{e.archivoConservado ? "Archivo conservado en el historial" : "Archivo no disponible"}</span>}
              <span>Estado anterior: {e.etapa.texto.toLocaleLowerCase("es-MX")}</span>
            </>}
            accion={e.usuarioId ? <Link href={`/usuarios/${e.usuarioId}`} className="hover:underline">Ver ficha<span className="sr-only"> de {e.participante}</span></Link> : undefined}
          />
          {e.motivo && <p className="mt-1.5 break-words px-1 text-12 text-system-600"><span className="font-semibold">Motivo:</span> {e.motivo}</p>}
          {e.contenido && <details className="group mt-2 rounded-lg border border-system-200 bg-white p-4 text-13 text-system-600">
            <summary className="flex min-h-11 w-full cursor-pointer select-none list-none items-center gap-2 font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none">
                <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Ver aporte archivado</span>
            </summary>
            <div className="mt-2 space-y-2">
              <p className="whitespace-pre-wrap break-words">{e.contenido.description}</p>
              {e.contenido.calificacion != null && <p>Calificación: {e.contenido.calificacion} de 5 estrellas</p>}
              {e.contenido.first_pass_by && <p>Revisado por: {e.contenido.first_pass_by}</p>}
              {e.contenido.reviewed_at && <p>Fecha de revisión: {new Date(e.contenido.reviewed_at).toLocaleString("es-MX", { timeZone: "America/Mazatlan" })}</p>}
              {e.archivoConservado && <a href={`${BASE_PATH}/api/aportes/eliminados/${e.id}/archivo`} className="font-semibold text-brand-700 hover:underline">Descargar archivo conservado</a>}
            </div>
          </details>}
        </li>
      ))}
    </ul>
  );
}
