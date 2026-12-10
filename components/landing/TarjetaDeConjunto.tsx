// Tarjeta de un conjunto de datos abiertos. En el catálogo muestra también verificación, cierre y ubicación.

import Link from "next/link";
import { BASE_PATH } from "@/lib/base-path";
import Tag from "@/components/ui/Tag";
import { BANNER_DE_PORTADA, TARJETA_DE_PORTADA } from "@/components/landing/estilos";
import { textoDeUbicacion } from "@/lib/campanas/ubicacion";
import { DATA_TYPE_LABELS, type OpenDataset } from "@/lib/open-data";

const PORTADAS = ["from-brand-600 to-brand-900", "from-success-700 to-success-900"];

const nf = new Intl.NumberFormat("es-MX");

type Props = { conjunto: OpenDataset } & (
  | { variante: "portada" }
  | { variante: "catalogo"; indice: number }
);

export default function TarjetaDeConjunto(props: Props) {
  const { conjunto: c, variante } = props;
  const href = `/datos/${c.id}`;
  const tematica = c.tematica || "Sin temática";
  const etiquetas = c.dataTypes.map((tipo) => <Tag key={tipo}>{DATA_TYPE_LABELS[tipo] ?? tipo}</Tag>);
  const resumen = `${nf.format(c.approvedContributions)} ${c.approvedContributions === 1 ? "aporte" : "aportes"} · ${c.sizeLabel} · ${nf.format(c.downloads)} ${c.downloads === 1 ? "descarga" : "descargas"}`;
  const imagen = (
    // eslint-disable-next-line @next/next/no-img-element -- El banner de campaña conserva el encuadre elegido.
    <img
      src={`${BASE_PATH}/api/campanas/${c.id}/banner?v=${encodeURIComponent(c.bannerVersion ?? "")}`}
      alt=""
      loading="lazy"
      className={`h-full w-full object-cover${variante === "catalogo" ? " absolute inset-0" : ""}`}
      style={{
        objectPosition: `${c.bannerPositionX ?? 50}% ${c.bannerPositionY ?? 50}%`,
        transform: `scale(${c.bannerScale ?? 1})`,
      }}
    />
  );

  if (variante === "portada") {
    return (
      <Link href={href} className={TARJETA_DE_PORTADA}>
        <div className={BANNER_DE_PORTADA}>{imagen}</div>
        <div className="flex flex-1 flex-col p-3">
          <h3 className="min-h-[2.75rem] line-clamp-2 break-words text-[16px] font-semibold leading-snug text-system-900" title={c.name}>
            {c.name}
          </h3>
          <div className="mt-2 flex h-8 items-start overflow-hidden">
            <Tag tone="ok" className="max-w-full truncate whitespace-nowrap">{tematica}</Tag>
          </div>
          {c.organizer && <p className="mt-1 truncate text-[12px] text-system-600" title={c.organizer}>{c.organizer}</p>}
          <div className="mb-2 mt-3 flex min-h-14 flex-wrap content-start gap-1.5">{etiquetas}</div>
          <p className="mt-auto border-t border-system-200 pt-2 font-mono text-[11px] text-system-600">{resumen}</p>
        </div>
      </Link>
    );
  }

  const lugar =
    c.locationCity || c.locationState || c.todoElPais
      ? textoDeUbicacion({ todoElPais: c.todoElPais, municipio: c.locationCity, estado: c.locationState })
      : "";
  const cierre = c.closedAt
    ? `cerró el ${new Date(c.closedAt).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" })}`
    : "sin fecha de cierre";

  return (
    <Link
      href={href}
      className="landing-tarjeta grid h-full grid-cols-[96px_1fr] overflow-hidden rounded-[18px] border border-system-200 bg-white hover:border-brand-600 sm:grid-cols-[170px_1fr]"
    >
      <div className={`relative flex min-h-36 items-end overflow-hidden bg-gradient-to-br p-3 ${PORTADAS[props.indice % PORTADAS.length]}`}>
        {imagen}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        <span className="relative font-mono text-[11.5px] leading-snug text-white">{tematica}</span>
      </div>
      <div className="flex min-w-0 flex-col p-4">
        <p className="truncate text-[12.5px] text-system-600">
          {c.organizer}
          {` · ${cierre}`}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <h3 className="line-clamp-2 min-w-0 break-words text-[16px] font-semibold leading-snug text-system-900">{c.name}</h3>
          {c.verified && <Tag tone="ok">Verificado</Tag>}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {etiquetas}
        </div>
        <p className="mt-auto pt-3 font-mono text-[11.5px] text-system-500">
          {resumen}
          {lugar && ` · ${lugar}`}
        </p>
      </div>
    </Link>
  );
}
