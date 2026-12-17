// Lista del listado de campañas del panel, /sistema/campanas (2026-11-26, a pedido del usuario: "el tipo de lista que se
// ve en modo supervisor"). Copia la vista de lista de las tarjetas de /supervisar (app/(panel)/supervisar/pestanas.tsx,
// de Gerard): por campaña, una tarjeta que abre su ficha (/sistema/campanas/[id]) con banner lateral de 144 px (alto mínimo 160: crece con el contenido), nombre, estado y
// temática; supervisa, creador y ubicación; meta, aprobados, participantes y cierre; tipos de dato.
// Solo lista (el mismo día, a pedido del usuario): sin "Vista" ni el selector lista/cuadrícula de /supervisar.
// «Por supervisar» (/sistema/campanas/por-supervisar, antes /supervisar) sigue con su propia copia (Gerard la cambia
// seguido); si se cambia el diseño, cambiarlo en las dos. La marca de pendientes usa la ruta de la ficha (2026-12-14).
// Solo escritorio: en el teléfono /sistema/campanas conserva sus tarjetas (md:hidden; el responsivo es de Gerard).
// Sin estado ni efectos: sirve en el Server Component de la página.

import Link from "next/link";

import Tag from "@/components/ui/Tag";
import { MarcaDelUsuario } from "@/components/pendientes/PendientesDelUsuario";
import { BASE_PATH } from "@/lib/base-path";
import { ETIQUETA_DE_CAMPANA, NOMBRE_DE_TIPO, formatearFechaCampana, type FilaDeCampana } from "@/lib/campanas/sistema-opciones";
import { textoDeUbicacion } from "@/lib/campanas/ubicacion";

const CLASE_TARJETA =
  "relative grid min-h-40 min-w-0 grid-cols-[144px_minmax(0,1fr)] overflow-hidden rounded-lg border border-system-200 bg-white p-0 shadow-sm transition-shadow hover:border-brand-600 hover:shadow-md";

function TarjetaDeCampana({ c }: { c: FilaDeCampana }) {
  const estado = ETIQUETA_DE_CAMPANA[c.estado];
  const supervisa = c.supervisadaPor || "Sin asignar";
  const creador = c.creador || "Usuario";
  const ubicacion = textoDeUbicacion({ todoElPais: c.todoElPais, municipio: c.municipio, estado: c.estadoGeografico }, "Sin ubicación");
  const cierre = c.venceEn ? `Cierra el ${formatearFechaCampana(c.venceEn, false)}` : "Sin fecha de cierre";

  return (
    <li className="grid min-w-0">
      <Link href={`/sistema/campanas/${c.id}`} className={CLASE_TARJETA}>
        <MarcaDelUsuario ruta={`/sistema/campanas/${c.id}`} enEsquina />
        <div data-campana-banner className="relative min-h-40 w-36 shrink-0 overflow-hidden rounded-l-lg bg-system-100">
          {c.hasBanner ? (
            // eslint-disable-next-line @next/next/no-img-element -- el banner conserva el encuadre elegido para la campaña.
            <img
              src={`${BASE_PATH}/api/campanas/${c.id}/banner?v=${encodeURIComponent(c.bannerVersion ?? "")}`}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: `${c.bannerPositionX}% ${c.bannerPositionY}%`, transform: `scale(${c.bannerScale})` }}
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center text-11 font-semibold uppercase tracking-[0.06em] text-system-400">Sin imagen</span>
          )}
        </div>
        <div className="grid min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-2 p-4">
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
            <h2 className="min-w-0 flex-1 basis-40 break-words text-14 font-bold leading-5 text-system-900">{c.nombre}</h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag tone={estado.tono}>{estado.texto}</Tag>
              {c.tematica && <Tag tone="ok" className="max-w-full truncate whitespace-nowrap">{c.tematica}</Tag>}
            </div>
          </div>
          <div className="grid min-w-0 grid-cols-2 items-center gap-4 text-11 text-system-600">
            <div className="min-w-0 space-y-1">
              <p className="truncate" title={supervisa}>Supervisa: {supervisa}</p>
              <p className="truncate" title={creador}><span className="font-semibold text-system-700">Creador:</span> {creador}</p>
              <p className="truncate" title={ubicacion}><span className="font-semibold text-system-700">Ubicación:</span> {ubicacion}</p>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-system-700">Meta total:</p>
              <p className="font-mono">{c.meta.toLocaleString("es-MX")} aportes</p>
              <p>{c.aprobados} aprobados · {c.participantes} {c.participantes === 1 ? "participante" : "participantes"}</p>
              <p className="text-system-500">{cierre}</p>
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-system-200 pt-2">
            <p className="text-11 font-semibold text-system-700">Tipo de dato:</p>
            <div className="flex min-w-0 flex-wrap gap-1.5">
              {c.tiposDeDato.length > 0 ? c.tiposDeDato.map((t) => <Tag key={t}>{NOMBRE_DE_TIPO[t]}</Tag>) : <span className="text-11 text-system-500">—</span>}
            </div>
          </div>
        </div>
      </Link>
    </li>
  );
}

export default function ListaDeCampanasDelPanel({ filas }: { filas: FilaDeCampana[] }) {
  return (
    <ul aria-label="Campañas" className="hidden auto-rows-fr grid-cols-1 gap-3 md:grid">
      {filas.map((c) => (
        <TarjetaDeCampana key={c.id} c={c} />
      ))}
    </ul>
  );
}
