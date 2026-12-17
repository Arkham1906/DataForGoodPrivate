"use client";

// Filtros del listado /sistema/campanas: los escribe en la URL (searchParams).
// La barra (components/campanas/BarraDeFiltros.tsx) es la misma de /supervision y /supervisar.

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

import BarraDeFiltros, { type ValoresDeFiltros } from "@/components/campanas/BarraDeFiltros";
import OrdenDeCampanas from "@/components/campanas/OrdenDeCampanas";
import CantidadPorPagina from "@/components/ui/CantidadPorPagina";
import { consultaConFiltros } from "@/lib/filtros-en-la-url";
import { ESTADOS_DEL_LISTADO, ETIQUETA_DE_CAMPANA, FILTROS_DE_SUPERVISION } from "@/lib/campanas/sistema-opciones";

// «Supervisión» (?supervision=, 2026-12-14): va en la lista adicional «clasificacion» de la barra.
const LISTA_DE_SUPERVISION = {
  clave: "clasificacion" as const,
  etiqueta: "Filtrar por supervisión",
  todas: "Supervisión: cualquiera",
  opciones: FILTROS_DE_SUPERVISION.map(({ valor, etiqueta }) => ({ valor, etiqueta })),
};
const PARAMETRO: Record<string, string> = { vista: "estado", clasificacion: "supervision" };

const OPCIONES_DE_ESTADO = [
  { valor: "", etiqueta: "Estado: todos" },
  ...ESTADOS_DEL_LISTADO.map((valor) => ({ valor, etiqueta: ETIQUETA_DE_CAMPANA[valor].texto })),
];

/**
 * Los filtros viven en la URL (igual que /usuarios): la vista filtrada se
 * puede compartir, el botón atrás funciona y el filtrado lo hace el servidor.
 */
export default function FiltrosDeCampanas({
  estado,
  q,
  tematica,
  etiqueta,
  tipo,
  vigencia,
  supervision,
  orden,
  tematicas,
  etiquetasPorTematica,
}: {
  estado: string;
  q: string;
  tematica: string;
  etiqueta: string;
  tipo: string;
  vigencia: string;
  supervision: string;
  orden: string;
  tematicas: string[];
  etiquetasPorTematica: Record<string, string[]>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const consulta = searchParams.toString();
  const consultaActual = useRef(consulta);
  const [, iniciar] = useTransition();

  useEffect(() => { consultaActual.current = consulta; }, [consulta]);

  function aplicar(cambios: Partial<ValoresDeFiltros>) {
    const params = new URLSearchParams(consultaActual.current);
    const estadoAnterior = params.get("estado") ?? "";
    const qs = consultaConFiltros(consultaActual.current, Object.fromEntries(
      Object.entries(cambios).map(([clave, valor]) => [PARAMETRO[clave] ?? clave, valor]),
    ));
    if (qs === consultaActual.current) return;
    consultaActual.current = qs;
    const href = qs ? `${pathname}?${qs}` : pathname;
    iniciar(() => {
      if (cambios.vista !== undefined && cambios.vista !== estadoAnterior) router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    });
  }

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-end gap-2">
        <CantidadPorPagina servidor nombre="Campañas" presentacion="barra" />
        <OrdenDeCampanas valor={orden} onCambiar={(valor) => aplicar({ orden: valor })} compacto />
      </div>
      <BarraDeFiltros
        ordenFuera
        valores={{ q, vista: estado, tematica, etiqueta, tipo, vigencia, clasificacion: supervision, orden }}
        vistas={OPCIONES_DE_ESTADO}
        textoSinTematica="Cualquier temática"
        tematicas={tematicas}
        etiquetasPorTematica={etiquetasPorTematica}
        onCambiar={(clave, valor) => aplicar(clave === "tematica" ? { tematica: valor, etiqueta: "" } : { [clave]: valor })}
        listasAdicionales={[LISTA_DE_SUPERVISION]}
        onAplicarPanel={({ q, vista, tematica, etiqueta, tipo, vigencia, clasificacion }) =>
          aplicar({ q, vista, tematica, etiqueta, tipo, vigencia, clasificacion })
        }
        conVigencia
        colapsableEnMovil
      />
    </>
  );
}
