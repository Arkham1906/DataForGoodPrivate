"use client";

// Clasificación global de la landing. Desde el 2026-12-11 (a pedido del usuario) es la misma que la de Mi progreso
// (/progreso/leaderboard): las cuatro categorías (Por aportes, Por rango, Por temática y Reto del día) en la tarjeta
// blanca sobre la franja de campo, el filtro de cada una en su renglón de abajo (periodo, enfoque, temática o
// Ayer/Retos seguidos) y el podio con la lista dentro del recuadro gris, con la corona del podio de ayer.
// Se queda con lo que la landing ya mostraba: 10 personas por tabla (3 en el podio y 7 en la lista), el periodo de
// aportes y temática (hoy, este mes, este año o el histórico) y nada de quien mira (sin «Tú» ni «tu lugar»): es pública.
// Cliente solo para cambiar de categoría y de filtro sin recargar: la landing (Server Component) le pasa todas las
// tablas ya armadas con obtenerClasificacionDeLaPortada() (lib/gamificacion/clasificacion-de-portada.ts).
// Transiciones (2026-11-06): la tabla se desvanece antes de cambiar y su alto se anima. Con movimiento reducido,
// todo cambia de golpe.

import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { useEffect, useRef, useState } from "react";
import FranjaDeCampo from "@/components/landing/FranjaDeCampo";
import { claseDeOrden } from "@/components/landing/estilos";
import { IconoDeEnfoque } from "@/components/gamificacion/enfoque/estilo-de-enfoque";
import ListaDeLideres from "./ListaDeLideres";
import Podio from "./Podio";
import { TEXTOS } from "@/lib/gamificacion/textos";
import {
  CATEGORIAS_DE_LA_CLASIFICACION,
  LIDERES_POR_CATEGORIA,
  LUGARES_DEL_PODIO,
  PERIODOS_DE_CLASIFICACION,
  type CategoriaDeClasificacion,
  type CategoriaDeLaTabla,
  type ClasificacionDeLaPortada,
  type Lider,
  type PeriodoDeClasificacion,
} from "@/lib/gamificacion/tipos";

/** Lo que dura el desvanecido de la tabla; igual que `duration-200` de su contenedor. */
const DESVANECIDO_MS = 200;

/** El renglón de abajo de la tarjeta, con el filtro de la categoría (como en Clasificación global). */
const RENGLON_DE_FILTRO = "flex w-full flex-wrap items-center justify-center gap-1.5 border-t border-system-200 pt-2";
const ETIQUETA_DE_FILTRO = "px-1.5 text-12 font-medium text-system-600";

type Categoria = CategoriaDeClasificacion | "reto";
type Vista = { categoria: Categoria; periodo: PeriodoDeClasificacion; tematica: string; enfoque: string; seguidos: boolean };

export default function TablaDeLideres({ datos }: { datos: ClasificacionDeLaPortada }) {
  const { porPeriodo, enfoques, reto, seguidos: rachas } = datos;
  // Lo elegido cambia al instante en el filtro; la tabla pasa a mostrarlo cuando ya se desvaneció.
  const [categoria, setCategoria] = useState<Categoria>("aportes");
  const [periodo, setPeriodo] = useState<PeriodoDeClasificacion>("siempre");
  const [tematicaPedida, setTematica] = useState(porPeriodo.siempre.tematicas[0]?.tematica ?? "");
  const [enfoque, setEnfoque] = useState("");
  const [seguidos, setSeguidos] = useState(false);
  // Cada periodo tiene sus temáticas: si la elegida no tuvo aportes en el periodo, se muestra la primera.
  const tematicasDelPeriodo = porPeriodo[periodo].tematicas;
  const tematica = tematicasDelPeriodo.some((t) => t.tematica === tematicaPedida)
    ? tematicaPedida
    : (tematicasDelPeriodo[0]?.tematica ?? "");
  const elegida: Vista = { categoria, periodo, tematica, enfoque, seguidos };
  const [mostrada, setMostrada] = useState<Vista>(elegida);
  const cambiando =
    mostrada.categoria !== categoria ||
    ((categoria === "aportes" || categoria === "tematica") && mostrada.periodo !== periodo) ||
    (categoria === "tematica" && mostrada.tematica !== tematica) ||
    (categoria === "rango" && mostrada.enfoque !== enfoque) ||
    (categoria === "reto" && mostrada.seguidos !== seguidos);

  useEffect(() => {
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const espera = window.setTimeout(
      () => setMostrada({ categoria, periodo, tematica, enfoque, seguidos }),
      reducido ? 0 : DESVANECIDO_MS,
    );
    return () => window.clearTimeout(espera);
  }, [categoria, periodo, tematica, enfoque, seguidos]);

  // El alto se escribe en el DOM (sin estado) para que el recuadro crezca o se encoja sin saltos.
  const envoltura = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = contenido.current;
    if (!el) return;
    const observador = new ResizeObserver(() => {
      if (envoltura.current) envoltura.current.style.height = `${el.offsetHeight}px`;
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  // La tabla que se ve, con la corona del podio de ayer junto al nombre (como en Clasificación global).
  const enfoqueMostrado = enfoques.find((e) => e.clave === mostrada.enfoque);
  const tabla = porPeriodo[mostrada.periodo];
  const sinCorona: Lider[] =
    mostrada.categoria === "reto"
      ? mostrada.seguidos
        ? rachas
        : reto.lideres
      : mostrada.categoria === "tematica"
        ? (tabla.tematicas.find((t) => t.tematica === mostrada.tematica)?.lideres ?? [])
        : mostrada.categoria === "rango"
          ? (enfoqueMostrado?.lideres ?? porPeriodo.siempre.rango)
          : tabla.aportes;
  const coronas = new Set(datos.coronas);
  const lideres = sinCorona
    .slice(0, LIDERES_POR_CATEGORIA)
    .map((l) => (coronas.has(l.usuarioId) ? { ...l, corona: true } : l));
  const categoriaDelValor: CategoriaDeLaTabla =
    mostrada.categoria === "reto" && mostrada.seguidos ? "retos_seguidos" : mostrada.categoria;
  const periodoMostrado = PERIODOS_DE_CLASIFICACION.find((p) => p.valor === mostrada.periodo);

  // Qué cuenta en la tabla que se ve; en Clasificación global va bajo el título.
  const ayuda =
    mostrada.categoria === "reto"
      ? mostrada.seguidos
        ? TEXTOS.reto.podio.tabla.ayudaSeguidos
        : TEXTOS.reto.podio.tabla.ayuda
      : mostrada.categoria === "rango"
        ? `${enfoqueMostrado ? `${TEXTOS.lideres.porEnfoque(enfoqueMostrado.nombre)} ` : ""}Cada rango se gana con aportes aceptados y es acumulado: no cambia con el periodo.`
        : `Solo cuentan los aportes aprobados, ${periodoMostrado?.enTexto ?? "desde siempre"}.`;

  const vacio =
    mostrada.categoria === "reto"
      ? mostrada.seguidos
        ? TEXTOS.reto.podio.tabla.sinRachas
        : reto.fecha
          ? TEXTOS.reto.podio.tabla.sinNadie
          : TEXTOS.reto.podio.tabla.vacio(TEXTOS.reto.podio.hora)
      : mostrada.categoria === "rango"
        ? enfoqueMostrado
          ? TEXTOS.lideres.vacioPorEnfoque(enfoqueMostrado.nombre)
          : "Todavía nadie ha subido de rango. ¡El primer lugar está libre!"
        : mostrada.periodo === "siempre"
          ? "Todavía no hay aportes aprobados para armar esta tabla."
          : `Todavía no hay aportes aprobados ${periodoMostrado?.enTexto ?? ""}.`;

  const conPeriodo = categoria === "aportes" || categoria === "tematica";

  return (
    <div>
      <FranjaDeCampo redondeada>
        <div className="relative flex justify-center px-4 py-8">
          {/* Categorías arriba; el filtro de cada una en su propio renglón, debajo (como en Clasificación global). */}
          <div className="flex max-w-full flex-col items-center gap-2 rounded-[18px] bg-white p-2 shadow-sm">
            <div role="group" aria-label="Categoría" className="flex max-w-full gap-1.5 overflow-x-auto">
              {CATEGORIAS_DE_LA_CLASIFICACION.map((c) => (
                <button
                  key={c.valor}
                  type="button"
                  aria-pressed={categoria === c.valor}
                  onClick={() => setCategoria(c.valor as Categoria)}
                  className={claseDeOrden(categoria === c.valor)}
                >
                  {c.etiqueta}
                </button>
              ))}
            </div>

            {categoria === "rango" && enfoques.length > 0 && (
              <div role="group" aria-label={TEXTOS.lideres.enfoque} className={RENGLON_DE_FILTRO}>
                <span className={ETIQUETA_DE_FILTRO}>{TEXTOS.lideres.enfoque}</span>
                <button type="button" aria-pressed={!enfoque} onClick={() => setEnfoque("")} className={claseDeOrden(!enfoque)}>
                  {TEXTOS.lideres.todos}
                </button>
                {enfoques.map((e) => (
                  <button
                    key={e.clave}
                    type="button"
                    aria-pressed={enfoque === e.clave}
                    onClick={() => setEnfoque(e.clave)}
                    className={`${claseDeOrden(enfoque === e.clave)} inline-flex items-center gap-1.5`}
                  >
                    <IconoDeEnfoque clave={e.clave} className={`size-4 ${enfoque === e.clave ? "!text-current" : ""}`} />
                    {e.nombre}
                  </button>
                ))}
              </div>
            )}

            {categoria === "reto" && (
              <div role="group" aria-label={TEXTOS.reto.podio.tabla.periodo} className={RENGLON_DE_FILTRO}>
                <span className={ETIQUETA_DE_FILTRO}>{TEXTOS.reto.podio.tabla.periodo}</span>
                <button type="button" aria-pressed={!seguidos} onClick={() => setSeguidos(false)} className={claseDeOrden(!seguidos)}>
                  {TEXTOS.reto.podio.tabla.ayer}
                </button>
                <button type="button" aria-pressed={seguidos} onClick={() => setSeguidos(true)} className={claseDeOrden(seguidos)}>
                  {TEXTOS.reto.podio.tabla.seguidos}
                </button>
              </div>
            )}

            {categoria === "tematica" && tematicasDelPeriodo.length > 0 && (
              <div className={RENGLON_DE_FILTRO}>
                <label htmlFor="tematica-de-lideres" className={ETIQUETA_DE_FILTRO}>
                  Temática
                </label>
                <SelectDeFiltro claseContenedor="max-w-full"
                  id="tematica-de-lideres"
                  value={tematica}
                  onChange={(e) => setTematica(e.target.value)}
                  className="rounded border border-system-300 bg-white px-3 py-2 text-13 text-system-900 outline-none focus:border-brand-600"
                >
                  {tematicasDelPeriodo.map((t) => (
                    <option key={t.tematica} value={t.tematica}>
                      {t.tematica}
                    </option>
                  ))}
                </SelectDeFiltro>
              </div>
            )}

            {/* El periodo es de la landing: Clasificación global cuenta desde siempre. El rango y el reto no lo usan. */}
            {conPeriodo && (
              <div role="group" aria-label="Periodo" className={RENGLON_DE_FILTRO}>
                <span className={ETIQUETA_DE_FILTRO}>Periodo</span>
                {PERIODOS_DE_CLASIFICACION.map((p) => (
                  <button
                    key={p.valor}
                    type="button"
                    aria-pressed={periodo === p.valor}
                    onClick={() => setPeriodo(p.valor)}
                    className={claseDeOrden(periodo === p.valor)}
                  >
                    {p.etiqueta}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </FranjaDeCampo>

      <section className="mt-6 rounded-[18px] bg-system-100 p-4 md:p-8" aria-label="Clasificación">
        <div
          ref={envoltura}
          className={`overflow-hidden transition-[height,opacity] duration-200 ease-out motion-reduce:transition-none ${
            cambiando ? "opacity-0" : "opacity-100"
          }`}
        >
          <div ref={contenido} className="pb-1">
            <div className="mb-4 text-center">
              {mostrada.categoria === "reto" && !mostrada.seguidos && reto.fecha && (
                <p className="text-13 font-semibold text-system-800">
                  {TEXTOS.reto.podio.tabla.resultados(
                    TEXTOS.reto.podio.fecha(reto.fecha),
                    TEXTOS.reto.podio.fechaDeCierre(reto.fecha),
                    TEXTOS.reto.podio.hora,
                  )}
                </p>
              )}
              <p className="mt-1 text-12 text-system-600">
                {ayuda}
                {mostrada.categoria === "reto" && !mostrada.seguidos && reto.fecha && reto.haySiguiente
                  ? ` ${TEXTOS.reto.podio.tabla.siguiente(TEXTOS.reto.podio.hora)}`
                  : ""}
              </p>
            </div>
            {lideres.length === 0 ? (
              <p className="rounded-lg bg-white p-4 text-center text-13 text-system-600">{vacio}</p>
            ) : (
              <div className="grid gap-6">
                <Podio lideres={lideres.slice(0, LUGARES_DEL_PODIO)} categoria={categoriaDelValor} enEscaleraDescendente />
                <ListaDeLideres
                  lideres={lideres.slice(LUGARES_DEL_PODIO)}
                  categoria={categoriaDelValor}
                  desde={LUGARES_DEL_PODIO + 1}
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
