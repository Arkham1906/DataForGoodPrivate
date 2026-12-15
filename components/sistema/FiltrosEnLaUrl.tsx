"use client";

// Barra de filtros de las pantallas del panel que todavía no tenían (2026-11-22, a pedido del usuario): una búsqueda
// y listas que se escriben en la URL (?q=, ?tipo=...), como los filtros del directorio /usuarios. La vista filtrada
// se puede compartir, "atrás" funciona y quien filtra es el servidor (cada página, con lib/filtros-en-la-url.ts).
// La búsqueda se aplica sola tras una pausa al teclear; cada cambio quita ?pagina= y conserva los demás parámetros.
// Acomodo (2026-11-29, a pedido del usuario: "ajustar los filtros y las búsquedas del SuperUsuario" como el directorio
// /usuarios): en "dos-filas" (el de siempre en el panel), desde md la búsqueda va a todo el ancho con "Quitar filtros" a
// su derecha y debajo las listas en columnas iguales (2 en md; en lg tantas como listas, de 2 a 4). En el teléfono no
// cambia nada. "fila" es el acomodo de antes, en una fila que se acomoda sola: lo usan las pantallas del supervisor con
// cuenta (/supervision/reportes y /supervision/sanciones, por components/moderacion).
// Rango de fechas (2026-12-06, a pedido del usuario para la bandeja /aportes): con `fechas`, dos campos "Desde" y
// "Hasta" (ui/CampoDeFecha, DD/MM/AAAA) que escriben ?desde=AAAA-MM-DD y ?hasta=AAAA-MM-DD; se aplican al completar
// la fecha. Cada uno ocupa una columna más de la barra.
// `extra` (2026-12-14, listado de organizaciones: el «Ordenar por» de sistema/OrdenEnLaUrl) va al final de la fila de
// las listas, en una columna del ancho del control (las listas se reparten el resto; a pedido del usuario: «hazlo un
// poco más chico»); queda fuera del panel móvil (siempre visible) y «Quitar filtros» no lo toca.

import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import CampoDeFecha from "@/components/ui/CampoDeFecha";
import PanelDeFiltrosMovil from "@/components/ui/PanelDeFiltrosMovil";

export type OpcionDeFiltro = { valor: string; etiqueta: string };

/** Una lista desplegable: `todas` es la opción sin filtro ("Tipo: todos"). */
export type ListaDeFiltro = { clave: string; etiqueta: string; todas: string; opciones: OpcionDeFiltro[] };

type Props = {
  /** Búsqueda de texto; `clave` es el parámetro de la URL (por defecto "q"). */
  busqueda?: { clave?: string; etiqueta: string; placeholder: string };
  listas?: ListaDeFiltro[];
  /** Rango de fechas: ?desde= y ?hasta= (AAAA-MM-DD). `etiqueta` dice de qué fecha se trata ("Enviado"). */
  fechas?: { etiqueta: string };
  /** Un control más al final de la fila de listas (p. ej. sistema/OrdenEnLaUrl); ocupa su propia columna. */
  extra?: ReactNode;
  tituloPanelMovil?: string;
  className?: string;
  /** "dos-filas" por defecto (panel del SuperUsuario); "fila" en la zona del supervisor con cuenta. */
  acomodo?: "fila" | "dos-filas";
};

/** Columnas de las listas en lg, según cuántas hay (clases completas para que Tailwind las vea). */
const COLUMNAS_EN_LG: Record<number, string> = {
  1: "lg:grid-cols-2",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-3",
  6: "lg:grid-cols-3",
};

/** Con `extra`, desde md: las listas en columnas iguales y al final una del ancho del control (clases completas). */
const COLUMNAS_CON_EXTRA: Record<number, string> = {
  1: "md:grid-cols-[minmax(0,1fr)_auto]",
  2: "md:grid-cols-[repeat(2,minmax(0,1fr))_auto]",
  3: "md:grid-cols-[repeat(3,minmax(0,1fr))_auto]",
  4: "md:grid-cols-[repeat(4,minmax(0,1fr))_auto]",
};

const CLAVES_DE_FECHA = ["desde", "hasta"] as const;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

const CLASE_CONTROL =
  "min-h-[38px] rounded border border-system-300 bg-white px-3.5 text-sm text-system-900 outline-none transition-colors focus:border-brand-600";

/** useSearchParams pide un Suspense alrededor; así cada página no tiene que ponerlo. */
export default function FiltrosEnLaUrl(props: Props) {
  return (
    <Suspense fallback={null}>
      <Barra {...props} />
    </Suspense>
  );
}

function Barra({ busqueda, listas = [], fechas, extra, tituloPanelMovil, className = "mb-5", acomodo = "dos-filas" }: Props) {
  const dosFilas = acomodo === "dos-filas";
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
    const params = new URLSearchParams(ultimaConsulta.current);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) params.set(clave, valor);
      else params.delete(clave);
    }
    params.delete("pagina");
    const qs = params.toString();
    if (qs === ultimaConsulta.current) return;
    ultimaConsulta.current = qs;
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
        <div key={lista.clave} className={`${tituloPanelMovil ? "min-w-0 flex-1" : "max-w-full"} ${dosFilas ? "md:min-w-0" : ""}`}>
          <label className="sr-only" htmlFor={id}>{lista.etiqueta}</label>
          <SelectDeFiltro
            id={id}
            value={enPanel ? borrador[lista.clave] ?? "" : valorDeLista(lista)}
            onChange={(e) => {
              const valor = e.target.value;
              if (enPanel) setBorrador((actual) => ({ ...actual, [lista.clave]: valor }));
              else aplicar({ [lista.clave]: valor }, Boolean(tituloPanelMovil));
            }}
            className={CLASE_CONTROL}
            claseContenedor={`${tituloPanelMovil ? "w-full" : "max-w-full sm:max-w-[260px]"} ${dosFilas ? "md:w-full md:max-w-none" : ""}`}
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
        <div key={clave} className={`flex min-w-0 items-center gap-2 ${tituloPanelMovil ? "flex-1" : ""}`}>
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
            className="min-h-[38px] py-2!"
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
  const claseDeQuitar = "min-h-6 shrink-0 text-13 font-semibold text-brand-600 hover:underline";

  // En dos filas, desde md la barra es una cuadrícula: la búsqueda (con "Quitar filtros") ocupa la primera fila entera.
  const columnas = listas.length + clavesDeFecha.length;
  const rejilla = !dosFilas
    ? ""
    : extra && COLUMNAS_CON_EXTRA[columnas]
      ? `md:grid md:items-stretch ${COLUMNAS_CON_EXTRA[columnas]}`
      : `md:grid md:grid-cols-2 md:items-stretch ${COLUMNAS_EN_LG[Math.min(Math.max(columnas + (extra ? 1 : 0), 1), 6)]}`;

  return (
    <div role="search" aria-busy={pendiente} className={`relative flex flex-wrap items-center gap-2.5 ${rejilla} ${className}`}>
      {busqueda && (
        <div
          className={`${tituloPanelMovil ? "min-w-0 flex-1 md:min-w-[220px]" : "min-w-[220px] flex-1"} ${
            dosFilas ? "md:col-span-full md:flex md:items-center md:gap-3" : ""
          }`}
        >
          <label className="sr-only" htmlFor={idBusqueda}>
            {busqueda.etiqueta}
          </label>
          <input
            id={idBusqueda}
            type="search"
            value={texto}
            maxLength={100}
            onChange={(e) => escribir(e.target.value)}
            placeholder={busqueda.placeholder}
            className={`${CLASE_CONTROL} w-full px-3.5 py-2 ${dosFilas ? "md:min-w-0 md:flex-1" : ""}`}
          />
          {dosFilas && hayFiltros && (
            <button type="button" onClick={alQuitarFiltros} className={`${claseDeQuitar} hidden md:inline`}>
              Quitar filtros
            </button>
          )}
        </div>
      )}

      {tituloPanelMovil ? (
        <>
          <div className="hidden md:contents">
            {selectores(false)}
            {camposDeFecha(false)}
          </div>
          <PanelDeFiltrosMovil
            titulo={tituloPanelMovil}
            abierto={abierto}
            alternar={() => {
              if (!abierto)
                setBorrador(
                  Object.fromEntries([
                    ...listas.map((l) => [l.clave, valorDeLista(l)]),
                    ...clavesDeFecha.map((c) => [c, valorDeFecha(c)]),
                  ]),
                );
              setAbierto(!abierto);
            }}
            aplicar={() => {
              cancelarEspera();
              aplicar(busqueda ? { ...borrador, [claveQ]: texto.trim() } : borrador, true);
              setAbierto(false);
            }}
          >
            {selectores(true)}
            {camposDeFecha(true)}
          </PanelDeFiltrosMovil>
        </>
      ) : (
        <>
          {selectores(false)}
          {camposDeFecha(false)}
        </>
      )}

      {extra ? <div className={`ml-auto flex min-w-0 ${dosFilas ? "md:ml-0" : ""}`}>{extra}</div> : null}

      {/* Sin búsqueda, o en el teléfono, "Quitar filtros" va al final, como antes. */}
      {hayFiltros && (
        <button type="button" onClick={alQuitarFiltros} className={`${claseDeQuitar} ${dosFilas && busqueda ? "md:hidden" : ""}`}>
          Quitar filtros
        </button>
      )}
    </div>
  );
}
