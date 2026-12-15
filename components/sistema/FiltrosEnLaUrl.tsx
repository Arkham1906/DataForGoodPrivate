"use client";

// Filtros en la URL con la misma presentación que los listados del usuario.
// Cada cambio vuelve a la primera página y conserva los parámetros ajenos a esta barra.

import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import CampoDeFecha from "@/components/ui/CampoDeFecha";
import BarraDeFiltrosDeLista, { CLASE_CONTROL_DE_FILTRO } from "@/components/ui/BarraDeFiltrosDeLista";
import { consultaConFiltros } from "@/lib/filtros-en-la-url";

export type OpcionDeFiltro = { valor: string; etiqueta: string };

/** Una lista desplegable: `todas` es la opción sin filtro ("Tipo: todos"). */
export type ListaDeFiltro = { clave: string; etiqueta: string; todas: string; opciones: OpcionDeFiltro[] };

type Props = {
  /** Búsqueda de texto; `clave` es el parámetro de la URL (por defecto "q"). */
  busqueda?: { clave?: string; etiqueta: string; placeholder: string };
  listas?: ListaDeFiltro[];
  /** Rango de fechas: ?desde= y ?hasta= (AAAA-MM-DD). `etiqueta` dice de qué fecha se trata ("Enviado"). */
  fechas?: { etiqueta: string };
  /** Orden u otras acciones, siempre visibles encima de la barra. */
  extra?: ReactNode;
  tituloPanelMovil?: string;
  className?: string;
  /** Listados ya cargados: permite guardar los cambios localmente sin pedir otra página al servidor. */
  onAplicar?: (cambios: Record<string, string>) => void;
};

const CLAVES_DE_FECHA = ["desde", "hasta"] as const;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** useSearchParams pide un Suspense alrededor; así cada página no tiene que ponerlo. */
export default function FiltrosEnLaUrl(props: Props) {
  return (
    <Suspense fallback={null}>
      <Barra {...props} />
    </Suspense>
  );
}

function Barra({ busqueda, listas = [], fechas, extra, tituloPanelMovil = "Filtros del listado", className = "mb-5", onAplicar }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pendiente, iniciar] = useTransition();
  const idBusqueda = useId();
  const idLista = useId();
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState<Record<string, string>>({});
  const consulta = searchParams.toString();
  const ultimaConsulta = useRef(consulta);
  useEffect(() => { ultimaConsulta.current = consulta; }, [consulta]);

  const claveQ = busqueda?.clave ?? "q";
  const [texto, setTexto] = useState(searchParams.get(claveQ) ?? "");
  // La espera tras teclear se arma al escribir, no en un efecto: así "Quitar filtros" la cancela y no vuelve a
  // escribir en la URL un estado viejo.
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    function restaurar() {
      cancelarEspera();
      const params = new URLSearchParams(window.location.search);
      ultimaConsulta.current = params.toString();
      setTexto(params.get(claveQ) ?? "");
      setAbierto(false);
    }
    window.addEventListener("popstate", restaurar);
    return () => {
      cancelarEspera();
      window.removeEventListener("popstate", restaurar);
    };
  }, [claveQ]);

  function cancelarEspera() {
    if (espera.current) clearTimeout(espera.current);
    espera.current = null;
  }

  function escribir(valor: string) {
    setTexto(valor);
    cancelarEspera();
    espera.current = setTimeout(() => aplicar({ [claveQ]: valor.trim() }), 350);
  }

  function aplicar(cambios: Record<string, string>, guardarEnHistorial = false) {
    const qs = consultaConFiltros(ultimaConsulta.current, cambios);
    if (qs === ultimaConsulta.current) return;
    ultimaConsulta.current = qs;
    if (onAplicar) {
      onAplicar(cambios);
      return;
    }
    const destino = qs ? `${pathname}?${qs}` : pathname;
    iniciar(() => {
      if (guardarEnHistorial) router.push(destino, { scroll: false });
      else router.replace(destino, { scroll: false });
    });
  }

  const clavesDeFecha: string[] = fechas ? [...CLAVES_DE_FECHA] : [];
  const claves = [...(busqueda ? [claveQ] : []), ...listas.map((l) => l.clave), ...clavesDeFecha];
  const hayFiltros = claves.some((c) => searchParams.get(c));

  function valorDeLista(lista: ListaDeFiltro) {
    const valor = searchParams.get(lista.clave) ?? "";
    return lista.opciones.some((o) => o.valor === valor) ? valor : "";
  }

  function selectores(enPanel: boolean) {
    return listas.map((lista) => {
      const id = `${idLista}-${enPanel ? "movil" : "barra"}-${lista.clave}`;
      return (
        <div key={lista.clave} className="min-w-0 flex-1">
          <label className="sr-only" htmlFor={id}>{lista.etiqueta}</label>
          <SelectDeFiltro
            id={id}
            value={enPanel ? borrador[lista.clave] ?? "" : valorDeLista(lista)}
            onChange={(e) => {
              const valor = e.target.value;
              if (enPanel) setBorrador((actual) => ({ ...actual, [lista.clave]: valor }));
              else aplicar({ [lista.clave]: valor }, true);
            }}
            className={CLASE_CONTROL_DE_FILTRO}
          >
            <option value="">{lista.todas}</option>
            {lista.opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
          </SelectDeFiltro>
        </div>
      );
    });
  }

  function valorDeFecha(clave: string) {
    const valor = searchParams.get(clave) ?? "";
    return FECHA.test(valor) ? valor : "";
  }

  function camposDeFecha(enPanel: boolean) {
    if (!fechas) return null;
    return CLAVES_DE_FECHA.map((clave) => {
      const nombre = clave === "desde" ? "Desde" : "Hasta";
      return (
        <div key={clave} className="flex min-w-0 flex-1 items-center gap-2 md:min-w-[220px]">
          <span className="shrink-0 text-12 font-semibold text-system-600" aria-hidden="true">
            {nombre}
          </span>
          <CampoDeFecha
            aria-label={`${fechas.etiqueta} ${nombre.toLowerCase()}`}
            value={enPanel ? borrador[clave] ?? "" : valorDeFecha(clave)}
            onChange={(valor) => {
              if (enPanel) setBorrador((actual) => ({ ...actual, [clave]: valor }));
              else aplicar({ [clave]: valor });
            }}
            className="min-h-[38px] py-2! max-md:min-h-11"
          />
        </div>
      );
    });
  }

  function alQuitarFiltros() {
    cancelarEspera();
    setTexto("");
    setAbierto(false);
    aplicar(Object.fromEntries(claves.map((c) => [c, ""])));
  }
  return (
    <BarraDeFiltrosDeLista
      titulo={tituloPanelMovil}
      pendiente={pendiente}
      className={className}
      acciones={extra}
      limpiar={hayFiltros || texto ? alQuitarFiltros : undefined}
      busqueda={busqueda && <>
        <label className="sr-only" htmlFor={idBusqueda}>{busqueda.etiqueta}</label>
        <input
          id={idBusqueda}
          type="search"
          value={texto}
          maxLength={100}
          onChange={(e) => escribir(e.target.value)}
          placeholder={busqueda.placeholder}
          className={`${CLASE_CONTROL_DE_FILTRO} py-2`}
        />
      </>}
      controles={listas.length > 0 || fechas ? <>{selectores(false)}{camposDeFecha(false)}</> : null}
      controlesMoviles={<>{selectores(true)}{camposDeFecha(true)}</>}
      abierto={abierto}
      alternar={() => {
        if (!abierto) setBorrador(Object.fromEntries([
          ...listas.map((l) => [l.clave, valorDeLista(l)]),
          ...clavesDeFecha.map((c) => [c, valorDeFecha(c)]),
        ]));
        setAbierto(!abierto);
      }}
      aplicar={() => {
        cancelarEspera();
        aplicar(busqueda ? { ...borrador, [claveQ]: texto.trim() } : borrador, true);
        setAbierto(false);
      }}
    />
  );
}
