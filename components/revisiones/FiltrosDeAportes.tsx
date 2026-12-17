"use client";

import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { useState } from "react";
import BarraDeFiltrosDeLista, { CLASE_CONTROL_DE_FILTRO } from "@/components/ui/BarraDeFiltrosDeLista";
import SelectorDeOrden from "@/components/ui/SelectorDeOrden";
import FiltroDeCalificacionDeAportes from "@/components/aportes/FiltroDeCalificacionDeAportes";
import { coincideLaCalificacion, type FiltroDeCalificacion } from "@/lib/aportes/filtros-de-mis-aportes";
import { compararAportes, ORDENES_CON_CALIFICACION, ORDENES_POR_FECHA, type OrdenVisibleAlRevisor } from "@/lib/aportes/orden";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import type { ContributionStatus } from "@/types";

export type FiltrosDeAportes = {
  busqueda: string;
  tipo: string;
  orden: OrdenVisibleAlRevisor;
  calificacion?: FiltroDeCalificacion | "";
  origen?: "cuenta" | "anonimo" | "";
  campanaId?: string;
  tematica?: string;
};

export const FILTROS_DE_APORTES_INICIALES: FiltrosDeAportes = {
  busqueda: "",
  tipo: "",
  orden: "recientes",
};

type AporteFiltrable = {
  id: string;
  participantName: string;
  description: string;
  fileType: string;
  submittedAt: string;
  status?: ContributionStatus;
  calificacion?: number | null;
  sinCuenta?: boolean;
  campaignId?: string;
  campaignName?: string;
  campaignTematica?: string;
};

function normalizar(valor: string): string {
  return valor.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es-MX").trim();
}

export function filtrarAportes<T extends AporteFiltrable>(
  aportes: T[],
  filtros: FiltrosDeAportes,
  fechaDe: (aporte: T) => string,
): T[] {
  const busqueda = normalizar(filtros.busqueda);
  return aportes
    .filter((aporte) => !filtros.tipo || aporte.fileType === filtros.tipo)
    .filter((aporte) => !filtros.calificacion || coincideLaCalificacion(filtros.calificacion, aporte.status ?? "pendiente", aporte.calificacion))
    .filter((aporte) => !filtros.origen || aporte.sinCuenta === (filtros.origen === "anonimo"))
    .filter((aporte) => !filtros.campanaId || aporte.campaignId === filtros.campanaId)
    .filter((aporte) => !filtros.tematica || aporte.campaignTematica === filtros.tematica)
    .filter((aporte) => !busqueda || [aporte.id, aporte.participantName, aporte.description, filtros.campanaId === undefined ? "" : aporte.campaignName ?? ""]
      .some((valor) => normalizar(valor).includes(busqueda)))
    .sort((a, b) => compararAportes(a, b, filtros.orden, fechaDe));
}

const CLASE_SELECT = CLASE_CONTROL_DE_FILTRO;

export function OrdenDeAportes({ valor, onCambiar, conCalificacion = false, compacto = false }: {
  valor: FiltrosDeAportes["orden"];
  onCambiar: (valor: FiltrosDeAportes["orden"]) => void;
  conCalificacion?: boolean;
  compacto?: boolean;
}) {
  const opciones = [...(conCalificacion ? ORDENES_CON_CALIFICACION : ORDENES_POR_FECHA)];
  return <div className="flex w-36 min-w-0 sm:w-40"><SelectorDeOrden valor={valor} onCambiar={(v) => onCambiar(opciones.find((opcion) => opcion.value === v)?.value ?? "recientes")} opciones={opciones} compacto={compacto} /></div>;
}

export default function FiltrosDeAportes({
  filtros,
  tipos,
  campanas,
  tematicas,
  alCambiar,
}: {
  filtros: FiltrosDeAportes;
  tipos: string[];
  campanas?: [string, string][];
  tematicas?: string[];
  alCambiar: (cambio: Partial<FiltrosDeAportes>) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState(filtros);
  function controles(enPanel: boolean) {
    const seleccion = enPanel ? borrador : filtros;
    const cambiar = (cambio: Partial<FiltrosDeAportes>) => {
      if (enPanel) setBorrador((actual) => ({ ...actual, ...cambio }));
      else alCambiar(cambio);
    };
    return <>
      {campanas && (
        <label className="min-w-0">
          <span className="sr-only">Campaña</span>
          <SelectDeFiltro value={seleccion.campanaId ?? ""} onChange={(evento) => cambiar({ campanaId: evento.target.value })} className={CLASE_SELECT}>
            <option value="">Campaña: todas</option>
            {campanas.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </SelectDeFiltro>
        </label>
      )}
      {tematicas && (
        <label className="min-w-0">
          <span className="sr-only">Temática</span>
          <SelectDeFiltro value={seleccion.tematica ?? ""} onChange={(evento) => cambiar({ tematica: evento.target.value })} className={CLASE_SELECT}>
            <option value="">Temática: todas</option>
            {tematicas.map((tema) => <option key={tema} value={tema}>{tema}</option>)}
          </SelectDeFiltro>
        </label>
      )}
      <label className="min-w-0">
        <span className="sr-only">Filtrar por tipo de dato</span>
        <SelectDeFiltro value={seleccion.tipo} onChange={(evento) => cambiar({ tipo: evento.target.value })} className={CLASE_SELECT} aria-label="Filtrar aportes por tipo de dato">
          <option value="">Tipo de dato: todos</option>
          {tipos.map((tipo) => <option key={tipo} value={tipo}>{NOMBRE_DE_TIPO[tipo as keyof typeof NOMBRE_DE_TIPO] ?? tipo}</option>)}
        </SelectDeFiltro>
      </label>
      {filtros.calificacion !== undefined && (
        <FiltroDeCalificacionDeAportes valor={seleccion.calificacion ?? ""} alCambiar={(calificacion) => cambiar({ calificacion })} className={CLASE_SELECT} claseDeEtiqueta="min-w-0" />
      )}
      {filtros.origen !== undefined && (
        <label className="min-w-0">
          <span className="sr-only">Origen del aporte</span>
          <SelectDeFiltro value={seleccion.origen ?? ""} onChange={(evento) => {
            const valor = evento.target.value;
            cambiar({ origen: valor === "cuenta" || valor === "anonimo" ? valor : "" });
          }} className={CLASE_SELECT}>
            <option value="">Origen: todos</option>
            <option value="cuenta">Con cuenta</option>
            <option value="anonimo">Anónimos</option>
          </SelectDeFiltro>
        </label>
      )}
    </>;
  }
  const hayFiltros = Boolean(filtros.busqueda || filtros.tipo || filtros.campanaId || filtros.tematica || filtros.calificacion || filtros.origen);
  return <BarraDeFiltrosDeLista
    titulo="Filtros de aportes"
    busqueda={<label>
      <span className="sr-only">Buscar aportes</span>
      <input type="search" value={filtros.busqueda} onChange={(evento) => alCambiar({ busqueda: evento.target.value })} placeholder={campanas ? "Buscar participante, campaña, descripción o número" : "Buscar participante, descripción o número"} className={`${CLASE_SELECT} py-2`} />
    </label>}
    controles={controles(false)}
    controlesMoviles={controles(true)}
    abierto={abierto}
    alternar={() => {
      if (!abierto) setBorrador(filtros);
      setAbierto(!abierto);
    }}
    aplicar={() => {
      alCambiar({ ...borrador, busqueda: filtros.busqueda, orden: filtros.orden });
      setAbierto(false);
    }}
    limpiar={hayFiltros ? () => {
      alCambiar({
        busqueda: "", tipo: "",
        ...(campanas ? { campanaId: "" } : {}),
        ...(tematicas ? { tematica: "" } : {}),
        ...(filtros.calificacion !== undefined ? { calificacion: "" as const } : {}),
        ...(filtros.origen !== undefined ? { origen: "" as const } : {}),
      });
      setAbierto(false);
    } : undefined}
  />;
}
