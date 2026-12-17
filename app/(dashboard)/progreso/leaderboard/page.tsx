// Pestaña «Líderes» de Mi progreso: /progreso/leaderboard (2026-11-09; antes /leaderboard, pública). La tabla de
// líderes completa, con todas las personas que tienen aportes aprobados (o que ya subieron de rango), paginada de 25 en 25. Server
// Component (solo BarraDeMiLugar usa JavaScript de cliente, para llevar a tu renglón): la categoría, la temática y la página viajan en searchParams
// (?categoria=aportes|rango|tematica, ?tematica=, ?enfoque= solo en rango, ?pagina=; el viejo ?categoria=nivel lleva a rango). La vieja /leaderboard redirige aquí (next.config.ts).
// Acceso: sesión de usuario (exigirUsuario); el marco, el título y las pestañas los ponen (dashboard)/layout.tsx y
// ../layout.tsx. La persona se ve marcada con "Tú" en la tabla.
// Datos: lib/gamificacion/clasificacion.ts (obtenerClasificacion, obtenerTematicasConLideres). Reglas
// de quién cuenta y de privacidad (nombre "Carlos P.", foto de perfil visible desde el 2026-11-12) en ese archivo y en dominio.md § 7.
// Acciones: ninguna (solo consulta). La landing enlaza aquí con "Ver tabla completa".
// Diseño del 2026-11-06: el de la landing. La franja va redondeada porque se ve dentro del marco de la app.

import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import Ayuda from "@/components/gamificacion/Ayuda";
import type { Metadata } from "next";
import { BASE_PATH } from "@/lib/base-path";
import { retraso } from "@/lib/animaciones";
import Link from "next/link";
import ButtonLink from "@/components/ui/ButtonLink";
import FranjaDeCampo from "@/components/landing/FranjaDeCampo";
import { claseDeOrden } from "@/components/landing/estilos";
import Button from "@/components/ui/Button";
import ListaDeLideres from "@/components/gamificacion/ListaDeLideres";
import BarraDeMiLugar from "@/components/gamificacion/BarraDeMiLugar";
import Podio from "@/components/gamificacion/Podio";
import { estaOcultoEnLideres, lugarEnLaClasificacion, obtenerClasificacion, obtenerTematicasConLideres } from "@/lib/gamificacion/clasificacion";
import { coronasVigentes, obtenerClasificacionDelReto } from "@/lib/gamificacion/reto-podio";
import { obtenerClasificacionDeRachas } from "@/lib/gamificacion/reto-racha";
import { enfoquesActivos } from "@/lib/gamificacion/enfoque";
import { IconoDeEnfoque } from "@/components/gamificacion/enfoque/estilo-de-enfoque";
import { TEXTOS } from "@/lib/gamificacion/textos";
import {
    CATEGORIAS_DE_LA_CLASIFICACION,
    LIDERES_POR_PAGINA,
    LUGARES_DEL_PODIO,
    VECINOS_EN_LA_TABLA,
    categoriaDeLaTabla,
    type CategoriaDeLaTabla,
} from "@/lib/gamificacion/tipos";
import { exigirUsuario } from "@/lib/session";

export const metadata: Metadata = {
    title: "Clasificación global",
    description: "Las personas que más aportan a la comunidad de DataForGood: por aportes, por rango o por temática.",
};

const nf = new Intl.NumberFormat("es-MX");

type Busqueda = Record<string, string | undefined>;

/** Ruta de la pestaña (sin basePath: <Link> lo pone solo). */
const RUTA = "/progreso/leaderboard";

/** Arma la ruta de la tabla con la categoría, la temática, el enfoque y la página (lo que sea el valor por defecto se omite). */
function enlaceA(categoria: CategoriaDeLaTabla, tematica: string | undefined, pagina: number | null, enfoque?: string, periodo?: "seguidos"): string {
    const params = new URLSearchParams();
    if (categoria !== "aportes") params.set("categoria", categoria);
    if (categoria === "reto" && periodo) params.set("periodo", periodo);
    if (categoria === "tematica" && tematica) params.set("tematica", tematica);
    if (categoria === "rango" && enfoque) params.set("enfoque", enfoque);
    // Sin página: la vista que se centra en quien mira. Con página (también la 1): la tabla tal cual.
    if (pagina !== null) params.set("pagina", String(pagina));
    const qs = params.toString();
    return qs ? `${RUTA}?${qs}` : RUTA;
}

export default async function LideresPage({ searchParams }: { searchParams: Promise<Busqueda> }) {
    const sp = await searchParams;
    const categoria = categoriaDeLaTabla(sp.categoria);
    const paginaPedida = Math.max(1, Number.parseInt(sp.pagina ?? "1", 10) || 1);
    // Sin ?pagina la tabla se abre en el lugar de quien mira (2026-12-10).
    const centrada = sp.pagina === undefined;

    const [tematicas, sesion, enfoques] = await Promise.all([
        categoria === "tematica" ? obtenerTematicasConLideres() : Promise.resolve([] as string[]),
        exigirUsuario(),
        categoria === "rango" ? enfoquesActivos() : Promise.resolve([] as { clave: string; nombre: string }[]),
    ]);
    // Filtro por enfoque, solo en «rango» (decisión del 26 nov). Uno que no existe (o ninguno) es «Todos».
    const enfoque = enfoques.find((e) => e.clave === sp.enfoque);
    // Quien se ocultó no se ve en la tabla (RF-GAM-95); se le dice por qué y dónde cambiarlo.
    const oculto = await estaOcultoEnLideres(Number(sesion.id));
    // Una temática que no está en la lista (o ninguna) cae en la primera.
    const tematica = categoria === "tematica" ? (tematicas.find((t) => t === sp.tematica) ?? tematicas[0]) : undefined;

    // «Reto del día»: «Ayer» es el último podio cerrado (patch 14) y «Retos seguidos» las rachas vivas (patch 15); el resto de las
    // categorías, la clasificación de siempre.
    const seguidos = categoria === "reto" && sp.periodo === "seguidos";
    const usuarioId = Number(sesion.id);
    const clasificacion = categoria === "reto" ? null : categoria;
    const filtros = { categoria: clasificacion!, tematica, enfoque: enfoque?.clave, consultaUsuarioId: usuarioId };
    /** Un tramo de la tabla elegida: `cuantas` personas después de saltar `desplazamiento`. */
    const cargar = (desplazamiento: number, cuantas: number) => {
        const tramo = { desplazamiento, porPagina: cuantas };
        if (seguidos) return obtenerClasificacionDeRachas({ ...tramo, usuarioId });
        if (categoria === "reto") return obtenerClasificacionDelReto({ ...tramo, usuarioId });
        return obtenerClasificacion({ ...filtros, ...tramo });
    };
    const datosDelReto = categoria === "reto" && !seguidos ? await obtenerClasificacionDelReto({ pagina: paginaPedida, usuarioId }) : null;
    const datosDeRachas = seguidos ? await obtenerClasificacionDeRachas({ pagina: paginaPedida, usuarioId }) : null;
    const deReto = datosDelReto ?? datosDeRachas;
    let { lideres, total } = deReto
        ? { lideres: deReto.lideres, total: deReto.total }
        : await obtenerClasificacion({ ...filtros, pagina: paginaPedida });
    // Lugar de quien mira en esta tabla (RF-GAM-93); null si no aparece.
    const miLugar = deReto ? (deReto.yo?.lugar ?? null) : await lugarEnLaClasificacion({ ...filtros, usuarioId });
    // Más abajo de la primera página: en vez de ella, el podio y quienes van justo antes y después.
    const cercaDeMi = centrada && miLugar !== null && miLugar > LIDERES_POR_PAGINA;
    const paginas = Math.max(1, Math.ceil(total / LIDERES_POR_PAGINA));
    const pagina = Math.min(paginaPedida, paginas);
    // Si pidió una página que no existe (p. ej. ?pagina=99), se muestra la última.
    if (pagina !== paginaPedida && total > 0) {
        ({ lideres, total } = await cargar((pagina - 1) * LIDERES_POR_PAGINA, LIDERES_POR_PAGINA));
    }

    let primerLugar = (pagina - 1) * LIDERES_POR_PAGINA + 1;
    // El podio en la primera página y en la vista cercana; en las demás, todo va en lista.
    let enPodio = pagina === 1 ? lideres.slice(0, LUGARES_DEL_PODIO) : [];
    let enLista = pagina === 1 ? lideres.slice(LUGARES_DEL_PODIO) : lideres;
    if (pagina === 1) primerLugar = LUGARES_DEL_PODIO + 1;
    if (cercaDeMi) {
        primerLugar = miLugar - VECINOS_EN_LA_TABLA;
        const [podio, cercanos] = await Promise.all([
            cargar(0, LUGARES_DEL_PODIO),
            cargar(primerLugar - 1, VECINOS_EN_LA_TABLA * 2 + 1),
        ]);
        enPodio = podio.lideres;
        enLista = cercanos.lideres;
    }

    // Corona del podio de ayer junto al nombre, en todas las categorías (patch 15).
    const coronas = await coronasVigentes();
    const conCorona = (l: (typeof lideres)[number]) => (coronas.has(l.usuarioId) ? { ...l, corona: true } : l);
    enPodio = enPodio.map(conCorona);
    enLista = enLista.map(conCorona);
    const categoriaDelValor: CategoriaDeLaTabla = seguidos ? "retos_seguidos" : categoria;
    const meVeo = [...enPodio, ...enLista].some((l) => l.usuarioId === usuarioId);
    const periodo = seguidos ? "seguidos" : undefined;
    const rutaCentrada = enlaceA(categoria, tematica, null, enfoque?.clave, periodo);
    const resaltarId = usuarioId;

    return (
        <div>
            {/* h2: el h1 «Mi progreso» ya lo pone ../layout.tsx. */}
            <div className="text-center">
            <h2 className="text-xl font-semibold text-system-900">Clasificación global</h2>
            <p className="mt-1 text-13 text-system-600">
                {enfoque ? TEXTOS.lideres.porEnfoque(enfoque.nombre) : "Quienes más aportan a la comunidad."}{" "}
                {categoria === "rango" ? (
                    <>
                        Cada rango se gana con aportes aceptados.
                        <Ayuda concepto="lideresPorRango" />
                    </>
                ) : categoria === "reto" ? (
                    seguidos ? TEXTOS.reto.podio.tabla.ayudaSeguidos : TEXTOS.reto.podio.tabla.ayuda
                ) : (
                    "Solo cuentan los aportes aprobados, desde siempre."
                )}
                {total > 0 && ` ${nf.format(total)} ${total === 1 ? "persona" : "personas"} en esta tabla.`}
            </p>
            {oculto && (
                <p className="mx-auto mt-3 w-fit rounded-lg bg-system-100 px-3.5 py-2 text-13 text-system-700">
                {TEXTOS.lideres.ocultoAviso}{" "}
                <Link href="/cuenta?abrir=preferencias" className="font-semibold text-brand-700 underline">
                    {TEXTOS.lideres.ocultoEnlace}
                </Link>
                </p>
            )}
            </div>

            <FranjaDeCampo redondeada style={retraso(240)} className="landing-entrada mt-6">
            <div className="relative flex justify-center px-4 py-8">
                {/* Categorías arriba; el filtro de cada una (enfoque o temática) en su propio renglón, debajo. */}
                <div className="flex max-w-full flex-col items-center gap-2 rounded-[18px] bg-white p-2 shadow-sm">
                <nav aria-label="Categoría" className="flex max-w-full gap-1.5 overflow-x-auto">
                    {CATEGORIAS_DE_LA_CLASIFICACION.map((c) => (
                    <Link
                        key={c.valor}
                        href={enlaceA(c.valor, undefined, null)}
                        aria-current={categoria === c.valor ? "page" : undefined}
                        className={claseDeOrden(categoria === c.valor)}
                    >
                        {c.etiqueta}
                    </Link>
                    ))}
                </nav>

                {categoria === "rango" && enfoques.length > 0 && (
                    <nav aria-label={TEXTOS.lideres.enfoque} className="flex w-full flex-wrap items-center justify-center gap-1.5 border-t border-system-200 pt-2">
                    <span className="px-1.5 text-12 font-medium text-system-600">{TEXTOS.lideres.enfoque}</span>
                    <Link href={enlaceA("rango", undefined, null)} aria-current={!enfoque ? "page" : undefined} className={claseDeOrden(!enfoque)}>
                        {TEXTOS.lideres.todos}
                    </Link>
                    {enfoques.map((e) => (
                        <Link
                        key={e.clave}
                        href={enlaceA("rango", undefined, null, e.clave)}
                        aria-current={enfoque?.clave === e.clave ? "page" : undefined}
                        className={`${claseDeOrden(enfoque?.clave === e.clave)} inline-flex items-center gap-1.5`}
                        >
                        <IconoDeEnfoque clave={e.clave} className={`size-4 ${enfoque?.clave === e.clave ? "!text-current" : ""}`} />
                        {e.nombre}
                        </Link>
                    ))}
                    </nav>
                )}

                {categoria === "reto" && (
                    <nav aria-label={TEXTOS.reto.podio.tabla.periodo} className="flex w-full flex-wrap items-center justify-center gap-1.5 border-t border-system-200 pt-2">
                    <span className="px-1.5 text-12 font-medium text-system-600">{TEXTOS.reto.podio.tabla.periodo}</span>
                    <Link href={enlaceA("reto", undefined, null)} aria-current={!seguidos ? "page" : undefined} className={claseDeOrden(!seguidos)}>
                        {TEXTOS.reto.podio.tabla.ayer}
                    </Link>
                    <Link href={enlaceA("reto", undefined, null, undefined, "seguidos")} aria-current={seguidos ? "page" : undefined} className={claseDeOrden(seguidos)}>
                        {TEXTOS.reto.podio.tabla.seguidos}
                    </Link>
                    </nav>
                )}

                {categoria === "tematica" && tematicas.length > 0 && (
                    // Formulario GET: cambia de temática sin JavaScript. El action lleva el basePath a mano.
                    <form action={`${BASE_PATH}${RUTA}`} method="get" className="flex w-full flex-wrap items-center justify-center gap-2 border-t border-system-200 pt-2">
                    <input type="hidden" name="categoria" value="tematica" />
                    <label htmlFor="tematica-de-lideres" className="text-12 font-medium text-system-600">
                        Temática
                    </label>
                    <SelectDeFiltro claseContenedor="max-w-full"
                        id="tematica-de-lideres"
                        name="tematica"
                        defaultValue={tematica}
                        className="rounded border border-system-300 bg-white px-3 py-2 text-13 text-system-900 outline-none focus:border-brand-600"
                    >
                        {tematicas.map((t) => (
                        <option key={t} value={t}>
                            {t}
                        </option>
                        ))}
                    </SelectDeFiltro>
                    <Button type="submit" size="sm">
                        Ver
                    </Button>
                    </form>
                )}
                </div>
            </div>
            </FranjaDeCampo>

            <section className="mt-6 rounded-[18px] bg-system-100 p-4 md:p-8" aria-label="Clasificación">
            {datosDelReto?.fecha && (
                <div className="mb-4 text-center">
                <p className="text-13 font-semibold text-system-800">
                    {TEXTOS.reto.podio.tabla.resultados(TEXTOS.reto.podio.fecha(datosDelReto.fecha), TEXTOS.reto.podio.fechaDeCierre(datosDelReto.fecha), TEXTOS.reto.podio.hora)}
                </p>
                {datosDelReto.haySiguiente && <p className="mt-1 text-12 text-system-600">{TEXTOS.reto.podio.tabla.siguiente(TEXTOS.reto.podio.hora)}</p>}
                </div>
            )}
            {datosDeRachas?.yo && (
                <p className="mb-4 text-center text-13 text-system-700">{TEXTOS.reto.podio.tabla.tuRacha(datosDeRachas.yo.racha)}</p>
            )}
            {total === 0 ? (
                <p className="rounded-lg bg-white p-4 text-center text-13 text-system-600">
                {seguidos
                    ? TEXTOS.reto.podio.tabla.sinRachas
                    : categoria === "reto"
                    ? datosDelReto?.fecha
                        ? TEXTOS.reto.podio.tabla.sinNadie
                        : TEXTOS.reto.podio.tabla.vacio(TEXTOS.reto.podio.hora)
                    : categoria === "rango"
                    ? enfoque
                        ? TEXTOS.lideres.vacioPorEnfoque(enfoque.nombre)
                        : "Todavía nadie ha subido de rango. ¡El primer lugar está libre!"
                    : "Todavía no hay aportes aprobados para armar esta tabla."}
                </p>
            ) : (
                <div className="grid gap-6">
                {!oculto && (
                    <BarraDeMiLugar
                        key={rutaCentrada + pagina}
                        texto={
                            miLugar === null
                                ? null
                                : categoria === "reto" && !seguidos
                                  ? TEXTOS.reto.podio.tabla.tuLugar(miLugar)
                                  : TEXTOS.lideres.tuLugar(miLugar, total)
                        }
                        aLaVista={meVeo}
                        alAbrir={centrada}
                        rutaCentrada={rutaCentrada}
                        rutaDesdeElPrimero={cercaDeMi ? enlaceA(categoria, tematica, 1, enfoque?.clave, periodo) : null}
                    />
                )}
                {enPodio.length > 0 && <Podio lideres={enPodio} categoria={categoriaDelValor} resaltarId={resaltarId} enEscaleraDescendente />}
                {cercaDeMi && primerLugar > LUGARES_DEL_PODIO + 1 && (
                    <p className="text-center text-12 font-semibold text-system-600">
                        <span aria-hidden="true" className="mr-2 tracking-[0.3em]">···</span>
                        {TEXTOS.lideres.saltados(primerLugar - LUGARES_DEL_PODIO - 1)}
                    </p>
                )}
                <ListaDeLideres
                    lideres={enLista}
                    categoria={categoriaDelValor}
                    desde={primerLugar}
                    resaltarId={resaltarId}
                />
                </div>
            )}
            </section>

            {paginas > 1 && !cercaDeMi && (
            <nav aria-label="Páginas" className="mt-6 flex items-center justify-between gap-3">
                {pagina > 1 ? (
                <ButtonLink href={enlaceA(categoria, tematica, pagina - 1, enfoque?.clave, periodo)} variant="secondary" size="sm">
                    ← Anterior
                </ButtonLink>
                ) : (
                <span />
                )}
                <span className="font-mono text-12 text-system-500">
                Página {nf.format(pagina)} de {nf.format(paginas)}
                </span>
                {pagina < paginas ? (
                <ButtonLink href={enlaceA(categoria, tematica, pagina + 1, enfoque?.clave, periodo)} variant="secondary" size="sm">
                    Siguiente →
                </ButtonLink>
                ) : (
                <span />
                )}
            </nav>
            )}
        </div>
    );
}
