"use client";

// Historial de misiones completadas (2026-11-04; diseño v10, RF-GAM-42): misión, periodo, fecha y, si la hubo, recompensa, con filtro
// por periodicidad. Es cliente por el filtro y las páginas: los datos ya vienen del servidor (hasta 500) y se muestran de
// 10 en 10 con la misma paginación que el Historial de EXP (26 nov).

import TarjetaDeSeccion from "@/components/ui/TarjetaDeSeccion";
import TituloDeSeccion from "@/components/ui/TituloDeSeccion";
import { useRef, useState } from "react";
import Tag from "@/components/ui/Tag";
import type { MisionCompletada } from "@/lib/gamificacion/misiones";
import type { Periodicidad } from "@/lib/gamificacion/misiones-reglas";
import { TEXTOS } from "@/lib/gamificacion/textos";
import IconoDeMision from "./IconoDeMision";
import Paginacion from "./Paginacion";

const POR_PAGINA = 10;

type Filtro = "todas" | Periodicidad | "sorpresa";

const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: "todas", etiqueta: "Todas" },
  { valor: "diaria", etiqueta: "Retos diarios" },
  { valor: "semanal", etiqueta: "Retos semanales" },
];
/** Solo si hay alguna completada: la mayoría de las cuentas ya pasó su primera semana (2026-11-18). */
const FILTRO_DE_INICIO: { valor: Filtro; etiqueta: string } = { valor: "inicio", etiqueta: TEXTOS.misionesDeInicio.filtro };

/** Solo si hay alguna sorpresa, completada o vencida (2026-12-04). */
const FILTRO_DE_SORPRESA: { valor: Filtro; etiqueta: string } = { valor: "sorpresa", etiqueta: TEXTOS.misiones.sorpresa.filtro };

const NOMBRE_DE_PERIODO: Record<Periodicidad, string> = {
  diaria: "Reto diario",
  semanal: "Reto semanal",
  inicio: TEXTOS.misionesDeInicio.nombreDelPeriodo,
};

export default function HistorialDeMisiones({ historial }: { historial: MisionCompletada[] }) {
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [pagina, setPagina] = useState(1);
  const titulo = useRef<HTMLHeadingElement>(null);
  const todas = historial.filter((h) => filtro === "todas" || (filtro === "sorpresa" ? h.sorpresa : h.periodicidad === filtro));
  const paginas = Math.max(1, Math.ceil(todas.length / POR_PAGINA));
  const actual = Math.min(pagina, paginas);
  const desde = (actual - 1) * POR_PAGINA;
  const filas = todas.slice(desde, desde + POR_PAGINA);

  // Al cambiar de página, el foco va al título (y la vista sube si quedó arriba), como en el Historial de EXP.
  function irA(p: number) {
    if (p === actual || p < 1 || p > paginas) return;
    setPagina(p);
    requestAnimationFrame(() => {
      const h = titulo.current;
      if (!h) return;
      const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (h.getBoundingClientRect().top < 0) h.scrollIntoView({ block: "start", behavior: reducido ? "auto" : "smooth" });
      h.focus({ preventScroll: true });
    });
  }
  const filtros = [
    ...FILTROS,
    ...(historial.some((h) => h.periodicidad === "inicio") ? [FILTRO_DE_INICIO] : []),
    ...(historial.some((h) => h.sorpresa) ? [FILTRO_DE_SORPRESA] : []),
  ];

  return (
    <TarjetaDeSeccion aria-labelledby="misiones-historial" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TituloDeSeccion id="misiones-historial" ref={titulo} tabIndex={-1} className="outline-none">
          {TEXTOS.misiones.historialTitulo}
        </TituloDeSeccion>
        <div role="group" aria-label="Filtrar historial" className="flex flex-wrap gap-1.5">
          {filtros.map((f) => (
            <button
              key={f.valor}
              type="button"
              aria-pressed={filtro === f.valor}
              onClick={() => {
                setFiltro(f.valor);
                setPagina(1);
              }}
              className={`min-h-10 rounded-pill border px-3.5 text-13 font-semibold ${
                filtro === f.valor ? "border-brand-600 bg-brand-600 text-white" : "border-system-300 bg-white text-system-700 hover:border-brand-600"
              }`}
            >
              {f.etiqueta}
            </button>
          ))}
        </div>
      </div>
      {filas.length === 0 ? (
        <p className="rounded-lg border border-dashed border-system-300 p-8 text-center text-13 text-system-600">
          Aquí aparecerán las misiones que completes.
        </p>
      ) : (
        // Lista en lugar de tabla (2026-12-03, lienzo «4. Misiones»): nombre, periodo y fecha en una línea secundaria y
        // la recompensa a la derecha. En teléfono ya no hace falta desplazarse de lado.
        <ul>
          {filas.map((h) => (
            <li key={h.id} className="flex items-center gap-3 border-t border-system-100 py-2.5 first:border-t-0">
              <IconoDeMision clave={h.clave} tamano={28} />
              <span className="min-w-0 flex-1">
                <span className="block text-13 font-semibold text-system-900">
                  {h.sorpresa ? (h.sorpresa.quien ? TEXTOS.misiones.sorpresa.descubriste(h.sorpresa.quien) : TEXTOS.misiones.sorpresa.vencida) : h.nombre}
                </span>
                <span className="block text-12 text-system-600">
                  {h.sorpresa?.vencida
                    ? TEXTOS.misiones.sorpresa.vencidaDetalle(h.nombre, h.sorpresa.progreso, h.sorpresa.objetivo)
                    : `${h.sorpresa ? `${TEXTOS.misiones.sorpresa.etiqueta}: ${h.nombre}` : `${NOMBRE_DE_PERIODO[h.periodicidad]}, ${h.periodo}`} · ${TEXTOS.misiones.completadaEl(h.completadaEn)}`}
                </span>
              </span>
              {h.recompensa && (
                <span className="shrink-0">
                  <Tag tone="info">{h.recompensa}</Tag>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {paginas > 1 && (
        <Paginacion
          pagina={actual}
          paginas={paginas}
          etiqueta={TEXTOS.misiones.historialPaginas}
          rango={TEXTOS.misiones.historialRango(desde + 1, desde + filas.length, todas.length)}
          ir={irA}
        />
      )}
    </TarjetaDeSeccion>
  );
}
