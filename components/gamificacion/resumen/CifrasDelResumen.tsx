// Cifras de arriba del Resumen (2026-12-05; lienzo «7. Tu impacto»): EXP total, logros conseguidos y misiones completadas,
// en ese orden (el Dr. pidió los logros antes que las misiones). Cada una es un atajo a su pestaña, donde vive el detalle:
// al quitar del Resumen las secciones de EXP, misiones y logros (repetían otras pestañas) quedan solo estas tres cifras, sin
// subtítulo. La racha no va aquí: tiene su sección completa. Sin datos, la cifra es «—». Server Component.

import Link from "next/link";
import { TEXTOS } from "@/lib/gamificacion/textos";

const T = TEXTOS.resumen;
const nf = new Intl.NumberFormat("es-MX");

type Cifra = { etiqueta: string; valor: number | null; deTotal?: number | null; href: string | null };

function Tarjeta({ etiqueta, valor, deTotal, href }: Cifra) {
  const contenido = (
    <>
      <span className="text-[12.5px] font-bold text-system-700 md:text-[13px]">{etiqueta}</span>
      <span className="flex items-baseline gap-1.5 font-mono font-extrabold leading-none text-system-900">
        <span className="text-[24px] md:text-[28px]">{valor === null ? "—" : nf.format(valor)}</span>
        {valor !== null && deTotal != null && <span className="text-[12px] font-bold text-system-600 md:text-sm">{T.logros.deTotal(deTotal)}</span>}
      </span>
    </>
  );
  const clase = "flex min-w-0 flex-col justify-between gap-2 rounded-lg border border-system-200 bg-white px-3 py-3 shadow-sm md:px-4.5 md:py-4";
  return href ? (
    <Link href={href} className={`${clase} hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}>
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}

export default function CifrasDelResumen({
  expTotal,
  logrosConseguidos,
  logrosTotal,
  misionesCompletadas,
  rutas,
}: {
  expTotal: number | null;
  logrosConseguidos: number | null;
  logrosTotal: number | null;
  misionesCompletadas: number | null;
  rutas: { historial: string | null; medallas: string | null; misiones: string | null };
}) {
  return (
    <section aria-label="Tus cifras" className="grid grid-cols-3 gap-2 md:gap-4">
      <Tarjeta etiqueta={T.exp.titulo} valor={expTotal} href={rutas.historial} />
      <Tarjeta etiqueta={T.logros.titulo} valor={logrosConseguidos} deTotal={logrosTotal} href={rutas.medallas} />
      <Tarjeta etiqueta={T.misiones.titulo} valor={misionesCompletadas} href={rutas.misiones} />
    </section>
  );
}
