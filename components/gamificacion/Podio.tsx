// Podio de la tabla de líderes (2026-10-13): los 3 primeros lugares en escalones, con el 1.º al centro
// y más alto. En móvil se apilan en orden (1.º, 2.º, 3.º); el ajuste a 360 px lo revisa Gerard.
// 2026-12-17 (pedido del Dr.): en la landing y en Mi progreso › Clasificación va en escalera 1.º, 2.º, 3.º de
// izquierda a derecha (`enEscaleraDescendente`), como ya lo tenía la landing desde el 2026-12-16.
// Datos: los recibe de TablaDeLideres (lib/gamificacion/tipos.ts); no consulta nada.

import Avatar from "@/components/ui/Avatar";
import Corona from "@/components/gamificacion/Corona";
import Link from "next/link";
import { ID_DE_MI_LUGAR } from "./mi-lugar";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { ChipDeEnfoque } from "@/components/gamificacion/enfoque/estilo-de-enfoque";
import { textoDelValor, type CategoriaDeLaTabla, type Lider } from "@/lib/gamificacion/tipos";

/** Por lugar: orden visual en escritorio (2.º, 1.º, 3.º), alto del escalón y colores (oro, plata, bronce). */
const LUGAR = [
  { orden: "sm:order-2", escalon: "sm:h-28", color: "bg-warning-200 text-warning-900 border-warning-300", medalla: "1.º" },
  { orden: "sm:order-1", escalon: "sm:h-20", color: "bg-system-200 text-system-800 border-system-300", medalla: "2.º" },
  { orden: "sm:order-3", escalon: "sm:h-14", color: "bg-error-100 text-error-800 border-error-200", medalla: "3.º" },
];

export default function Podio({ lideres, categoria, resaltarId, enEscaleraDescendente = false }: { lideres: Lider[]; categoria: CategoriaDeLaTabla; resaltarId?: number; enEscaleraDescendente?: boolean; }) {
  return (
    <ol className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-center sm:gap-4" aria-label="Podio">
      {lideres.slice(0, LUGAR.length).map((lider, i) => {
        const lugar = LUGAR[i];
        // Quien mira y está en el podio: marco azul y «Estás en el podio» (2026-12-10).
        const propio = lider.usuarioId === resaltarId;
        return (
          <li
            key={lider.usuarioId}
            id={propio ? ID_DE_MI_LUGAR : undefined}
            className={`flex flex-col items-center sm:w-44 ${enEscaleraDescendente ? "sm:order-none" : lugar.orden} ${propio ? "rounded-xl bg-brand-100 px-2 pt-2 ring-2 ring-brand-700" : ""}`}
          >
            {propio && (
              <p className="mb-2 inline-flex items-center gap-1 rounded-pill bg-brand-700 px-3 py-1 text-12 font-bold text-white">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor">
                  <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z" />
                </svg>
                {TEXTOS.lideres.enElPodio}
              </p>
            )}
            <Link href={`/participantes/${lider.usuarioId}`} aria-label={`Ver perfil de ${lider.nombre}`} className="group flex w-full flex-col items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              <div className="mb-2 flex flex-col items-center gap-1.5 text-center">
                <Avatar
                  datos={{ usuarioId: lider.usuarioId, nombre: lider.nombre, avatar: lider.avatar, version: lider.version }}
                  tamano={i === 0 ? "lg" : "md"}
                />
                <p className="text-14 font-bold text-system-900 group-hover:text-brand-700 group-hover:underline">
                  {lider.nombre}
                  {lider.corona && <span className="ml-1.5 align-middle"><Corona /></span>}
                  {propio && <span className="ml-1.5 text-11 font-bold text-brand-800">Tú</span>}
                </p>
                <p className="text-12 font-semibold text-system-600">{textoDelValor(categoria, lider.valor)}</p>
                {lider.detalle && <p className="font-mono text-11 text-system-500">{lider.detalle}</p>}
                {lider.enfoque && <ChipDeEnfoque clave={lider.enfoque.clave} nombre={lider.enfoque.nombre} />}
              </div>
              <div
                className={`flex h-10 w-full items-center justify-center rounded-t-lg border border-b-0 text-14 font-extrabold transition-transform group-hover:-translate-y-1 ${lugar.escalon} ${lugar.color}`}
              >
                <span aria-label={`Lugar ${i + 1}`}>{lugar.medalla}</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
