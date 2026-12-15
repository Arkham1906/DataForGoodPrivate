"use client";

// Barra de filtros de campañas: búsqueda, temática, etiqueta (subtemática de la temática elegida,
// 2026-10-27; solo si quien la usa pasa `etiquetasPorTematica`), tipo de dato, vigencia (opcional) y orden.
// Quien la usa vacía la etiqueta cuando cambia la temática.
// Con `vistas` (2026-10-31, solo /campanas) va primero un select "Mostrar" (todas, favoritas, cerca de ti...).
// Solo dibuja y avisa de los cambios; quien la usa decide qué hacer con ellos:
// /sistema/campanas los escribe en la URL y /supervision, /supervisar y /campanas filtran en el navegador.
// Constantes de lib/campanas/sistema-opciones.ts (sin imports de servidor).
// La presentación es compartida con las barras del panel mediante BarraDeFiltrosDeLista.

import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { useEffect, useId, useRef, useState } from "react";

import SelectorDeOrden from "@/components/ui/SelectorDeOrden";
import BarraDeFiltrosDeLista, { CLASE_CONTROL_DE_FILTRO } from "@/components/ui/BarraDeFiltrosDeLista";
import SelectorDeTipos from "@/components/campanas/SelectorDeTipos";
import { ORDENES_DE_CAMPANA, VIGENCIAS } from "@/lib/campanas/sistema-opciones";
import type { ListaDeFiltro } from "@/components/sistema/FiltrosEnLaUrl";

const CLASE_SELECT = CLASE_CONTROL_DE_FILTRO;

export type ValoresDeFiltros = {
  q: string;
  /** Lista que se muestra (solo con `vistas`). */
  vista?: string;
  tematica: string;
  etiqueta?: string;
  /** Uno o varios tipos separados por comas (ver tiposDesde). */
  tipo: string;
  vigencia?: string;
  ubicacion?: string;
  clasificacion?: string;
  orden: string;
};

type ListaAdicional = ListaDeFiltro & { clave: "ubicacion" | "clasificacion" };

export default function BarraDeFiltros({
  valores,
  tematicas,
  onCambiar,
  onAplicarPanel,
  conVigencia = false,
  colapsableEnMovil = false,
  conTematica = true,
  textoSinTematica = "Temática: todas",
  conTipo = true,
  etiquetaDeTipo,
  contarTipos,
  etiquetasPorTematica,
  listasAdicionales,
  vistas,
  ordenRedondeado = false,
  ordenFuera = false,
}: {
  valores: ValoresDeFiltros;
  tematicas: string[];
  /** Etiquetas de cada temática que hay en la lista: con una temática elegida, aparece el filtro de etiqueta. */
  etiquetasPorTematica?: Record<string, string[]>;
  onCambiar: (clave: keyof ValoresDeFiltros, valor: string) => void;
  /** Permite enviar juntos los filtros del panel cuando se aplican en el servidor. */
  onAplicarPanel?: (valores: ValoresDeFiltros) => void;
  /** Muestra el filtro "Vigencia" (solo /sistema/campanas). */
  conVigencia?: boolean;
  /** En móvil mantiene la búsqueda visible y coloca los controles en un panel emergente. */
  colapsableEnMovil?: boolean;
  /** false: sin el select de temática (/campanas, donde la temática se elige con botones). */
  conTematica?: boolean;
  textoSinTematica?: string;
  /** false: sin el select de tipo de dato. */
  conTipo?: boolean;
  etiquetaDeTipo?: string;
  listasAdicionales?: ListaAdicional[];
  /** Cuántas campañas quedarían con cada tipo para estos filtros (en móvil, los del borrador); sin él no hay número. */
  contarTipos?: (filtros: ValoresDeFiltros) => Record<string, number>;
  /** Select "Mostrar" con estas listas (p. ej. Todas / Favoritas / Cerca de ti); sin él no sale. */
  vistas?: { valor: string; etiqueta: string }[];
  ordenRedondeado?: boolean;
  /** El orden se muestra junto al selector de vista fuera de esta barra. */
  ordenFuera?: boolean;
}) {
  const [texto, setTexto] = useState(valores.q);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [filtrosBorrador, setFiltrosBorrador] = useState({
    vista: valores.vista ?? "",
    tematica: valores.tematica,
    etiqueta: valores.etiqueta ?? "",
    tipo: valores.tipo,
    vigencia: valores.vigencia,
    ubicacion: valores.ubicacion,
    clasificacion: valores.clasificacion,
    orden: valores.orden,
  });

  const idQ = useId();
  const idVista = useId();
  const idTema = useId();
  const idEtiqueta = useId();
  const idVig = useId();
  const idOrden = useId();

  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);

  function cancelarEspera() {
    if (espera.current) clearTimeout(espera.current);
    espera.current = null;
  }

  function escribir(valor: string) {
    setTexto(valor);
    cancelarEspera();
    espera.current = setTimeout(() => {
      espera.current = null;
      onCambiar("q", valor);
    }, 350);
  }

  function campoBusqueda(sufijo: string) {
    const id = `${idQ}-${sufijo}`;
    return (
      <>
        <label className="sr-only" htmlFor={id}>
          Buscar campaña
        </label>
        <input
          id={id}
          type="search"
          value={texto}
          onChange={(e) => escribir(e.target.value)}
          placeholder="Buscar por nombre, temática, creador o ID"
          className={`${CLASE_SELECT} py-2`}
        />
      </>
    );
  }

  function controles(sufijo: string, borrador: boolean) {
    const filtros = borrador ? { ...valores, ...filtrosBorrador } : valores;
    const cambiar = (clave: keyof ValoresDeFiltros, valor: string) => {
      if (borrador) {
        // Otra temática: la etiqueta elegida ya no aplica.
        setFiltrosBorrador((actuales) => ({ ...actuales, [clave]: valor, ...(clave === "tematica" ? { etiqueta: "" } : {}) }));
      } else {
        onCambiar(clave, valor);
      }
    };

    return (
      <>
        {vistas && (
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor={`${idVista}-${sufijo}`}>
              Qué campañas mostrar
            </label>
            <SelectDeFiltro
              id={`${idVista}-${sufijo}`}
              className={CLASE_SELECT}
              value={filtros.vista ?? ""}
              onChange={(e) => cambiar("vista", e.target.value)}
            >
              {vistas.map((v) => (
                <option key={v.valor} value={v.valor}>
                  {v.etiqueta}
                </option>
              ))}
            </SelectDeFiltro>
          </div>
        )}

        {conTematica && (
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor={`${idTema}-${sufijo}`}>
              Filtrar por temática
            </label>
            <SelectDeFiltro
              id={`${idTema}-${sufijo}`}
              className={CLASE_SELECT}
              value={filtros.tematica}
              onChange={(e) => cambiar("tematica", e.target.value)}
            >
              <option value="">{textoSinTematica}</option>
              {tematicas.map((tema) => (
                <option key={tema} value={tema}>
                  {tema}
                </option>
              ))}
            </SelectDeFiltro>
          </div>
        )}

        {conTematica && etiquetasPorTematica && filtros.tematica && (etiquetasPorTematica[filtros.tematica] ?? []).length > 0 && (
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor={`${idEtiqueta}-${sufijo}`}>
              Filtrar por etiqueta
            </label>
            <SelectDeFiltro
              id={`${idEtiqueta}-${sufijo}`}
              className={CLASE_SELECT}
              value={filtros.etiqueta ?? ""}
              onChange={(e) => cambiar("etiqueta", e.target.value)}
            >
              <option value="">Etiqueta: todas</option>
              {etiquetasPorTematica[filtros.tematica].map((etiqueta) => (
                <option key={etiqueta} value={etiqueta}>
                  #{etiqueta}
                </option>
              ))}
            </SelectDeFiltro>
          </div>
        )}

        {conTipo && <SelectorDeTipos valor={filtros.tipo} onCambiar={(valor) => cambiar("tipo", valor)} clase={CLASE_SELECT} conteos={contarTipos?.(filtros)} etiqueta={etiquetaDeTipo} />}

        {listasAdicionales?.map(({ clave, etiqueta, todas, opciones }) => {
          const id = `${idTema}-${clave}-${sufijo}`;
          return (
            <div key={clave} className="min-w-0 flex-1">
              <label className="sr-only" htmlFor={id}>{etiqueta}</label>
              <SelectDeFiltro id={id} className={CLASE_SELECT} value={filtros[clave] ?? ""} onChange={(e) => cambiar(clave, e.target.value)}>
                <option value="">{todas}</option>
                {opciones.map((opcion) => <option key={opcion.valor} value={opcion.valor}>{opcion.etiqueta}</option>)}
              </SelectDeFiltro>
            </div>
          );
        })}

        {conVigencia && (
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor={`${idVig}-${sufijo}`}>
              Filtrar por vigencia
            </label>
            <SelectDeFiltro
              id={`${idVig}-${sufijo}`}
              className={CLASE_SELECT}
              value={filtros.vigencia ?? ""}
              onChange={(e) => cambiar("vigencia", e.target.value)}
            >
              <option value="">Vigencia: cualquiera</option>
              {VIGENCIAS.map((vigencia) => (
                <option key={vigencia.valor} value={vigencia.valor}>
                  {vigencia.etiqueta}
                </option>
              ))}
            </SelectDeFiltro>
          </div>
        )}

        {ordenFuera ? null : ordenRedondeado ? (
          <SelectorDeOrden
            valor={filtros.orden}
            onCambiar={(valor) => cambiar("orden", valor)}
            opciones={[
              { value: "", label: "Más recientes" },
              ...ORDENES_DE_CAMPANA.map((orden) => ({ value: orden.valor, label: orden.etiqueta })),
            ]}
          />
        ) : <div className="min-w-0 flex-1">
          <label className="sr-only" htmlFor={`${idOrden}-${sufijo}`}>
            Ordenar por
          </label>
          <SelectDeFiltro
            id={`${idOrden}-${sufijo}`}
            className={CLASE_SELECT}
            value={filtros.orden}
            onChange={(e) => cambiar("orden", e.target.value)}
          >
            <option value="">Más recientes</option>
            {ORDENES_DE_CAMPANA.map((orden) => (
              <option key={orden.valor} value={orden.valor}>
                {orden.etiqueta}
              </option>
            ))}
          </SelectDeFiltro>
        </div>}
      </>
    );
  }

  function alternarPanel() {
    if (!panelAbierto) {
      setFiltrosBorrador({
        vista: valores.vista ?? "",
        tematica: valores.tematica,
        etiqueta: valores.etiqueta ?? "",
        tipo: valores.tipo,
        vigencia: valores.vigencia,
        ubicacion: valores.ubicacion,
        clasificacion: valores.clasificacion,
        orden: valores.orden,
      });
    }
    setPanelAbierto((abierto) => !abierto);
  }

  function aplicarPanel() {
    if (onAplicarPanel) {
      cancelarEspera();
      onAplicarPanel({ ...filtrosBorrador, orden: ordenFuera ? valores.orden : filtrosBorrador.orden, q: texto });
      setPanelAbierto(false);
      return;
    }
    if (vistas) onCambiar("vista", filtrosBorrador.vista);
    if (conTematica) onCambiar("tematica", filtrosBorrador.tematica);
    if (conTematica && etiquetasPorTematica) onCambiar("etiqueta", filtrosBorrador.etiqueta);
    if (conTipo) onCambiar("tipo", filtrosBorrador.tipo);
    if (!ordenFuera) onCambiar("orden", filtrosBorrador.orden);
    if (filtrosBorrador.vigencia !== undefined) onCambiar("vigencia", filtrosBorrador.vigencia);
    for (const { clave } of listasAdicionales ?? []) onCambiar(clave, filtrosBorrador[clave] ?? "");
    setPanelAbierto(false);
  }

  const vistaInicial = vistas?.[0]?.valor ?? "";
  const hayFiltros = Boolean(texto || valores.q || valores.tematica || valores.etiqueta || valores.tipo ||
    valores.vigencia || valores.ubicacion || valores.clasificacion ||
    (vistas && valores.vista !== vistaInicial));

  function limpiarFiltros() {
    cancelarEspera();
    setTexto("");
    setPanelAbierto(false);
    const vacios: ValoresDeFiltros = {
      q: "", vista: vistaInicial, tematica: "", etiqueta: "", tipo: "",
      vigencia: "", ubicacion: "", clasificacion: "", orden: valores.orden,
    };
    if (onAplicarPanel) onAplicarPanel(vacios);
    else {
      for (const clave of Object.keys(vacios) as (keyof ValoresDeFiltros)[]) {
        if (clave !== "orden") onCambiar(clave, vacios[clave] ?? "");
      }
    }
  }

  return <BarraDeFiltrosDeLista
    titulo="Filtros de campañas"
    busqueda={campoBusqueda("lista")}
    controles={controles("desktop", false)}
    controlesMoviles={controles("mobile", true)}
    colapsableEnMovil={colapsableEnMovil}
    abierto={panelAbierto}
    alternar={alternarPanel}
    aplicar={aplicarPanel}
    limpiar={hayFiltros ? limpiarFiltros : undefined}
  />;
}
