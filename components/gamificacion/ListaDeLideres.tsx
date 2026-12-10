// Lista de la tabla de líderes (2026-10-13): del 4.º lugar en adelante, un renglón por persona con su
// valor a la derecha. Datos: los recibe de TablaDeLideres (lib/gamificacion/tipos.ts); no consulta nada.

import Avatar from "@/components/ui/Avatar";
import Corona from "@/components/gamificacion/Corona";
import Link from "next/link";
import { ID_DE_MI_LUGAR } from "./mi-lugar";
import { ChipDeEnfoque } from "@/components/gamificacion/enfoque/estilo-de-enfoque";
import { textoDelValor, type CategoriaDeLaTabla, type Lider } from "@/lib/gamificacion/tipos";

export default function ListaDeLideres({
  lideres,
  categoria,
  desde,
  resaltarId,
}: {
  lideres: Lider[];
  categoria: CategoriaDeLaTabla;
  /** Lugar del primer renglón (4 si el podio muestra 3). */
  desde: number;
  resaltarId?: number;
}) {
  if (lideres.length === 0) return null;
  return (
    <ol start={desde} className="divide-y divide-system-200 rounded-lg border border-system-200 bg-white shadow-sm">
      {lideres.map((lider, i) => {
        // El renglón propio va en azul, con una barra a la izquierda y la etiqueta «Tú» (2026-12-10).
        const propio = lider.usuarioId === resaltarId;
        return (
        <li key={lider.usuarioId} id={propio ? ID_DE_MI_LUGAR : undefined}>
          <Link href={`/participantes/${lider.usuarioId}`} aria-label={`Ver perfil de ${lider.nombre}`} className={`flex items-center gap-3 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${propio ? "rounded-md bg-brand-100 shadow-[inset_4px_0_0_var(--color-brand-700)] hover:bg-brand-200" : "rounded-lg hover:bg-system-50"}`}>
            <span className={`min-w-6 shrink-0 text-center font-mono text-[13px] font-bold ${propio ? "text-brand-900" : "text-system-500"}`}>{desde + i}</span>
            <Avatar datos={{ usuarioId: lider.usuarioId, nombre: lider.nombre, avatar: lider.avatar, version: lider.version }} />
            {/* El nombre es lo único que se recorta: la corona y «Tú» siempre se ven. */}
            <span className="flex min-w-0 flex-1 items-center text-[13.5px] font-semibold text-system-900">
              <span className="truncate">{lider.nombre}</span>
              {lider.corona && <span className="ml-1.5 shrink-0"><Corona /></span>}
              {propio && <span className="ml-2 shrink-0 rounded-pill bg-brand-700 px-2 py-0.5 text-[11px] font-bold text-white">Tú</span>}
            </span>
            {lider.enfoque && <ChipDeEnfoque clave={lider.enfoque.clave} nombre={lider.enfoque.nombre} soloIconoEnTelefono />}
            <span className="shrink-0 text-right max-sm:max-w-28">
              <span className="block text-[13px] font-semibold text-system-700">{textoDelValor(categoria, lider.valor)}</span>
              {lider.detalle && <span className={`block font-mono text-[11px] ${propio ? "text-brand-900" : "text-system-500"}`}>{lider.detalle}</span>}
            </span>
          </Link>
        </li>
        );
      })}
    </ol>
  );
}
