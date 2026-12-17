"use client";

// «Para hoy» en Inicio (2026-12-16, pedido del Dr.; lienzo «Inicio: rango y Para hoy», opción C2): la racha y los retos
// diarios en tarjetas, debajo de las cifras de aportes, cada una con una sola acción a la vista (llamadas a la acción).
// Sustituye en Inicio a la tarjeta larga (TarjetaDelReto sigue en Misiones).
//   en curso: una tarjeta por reto por hacer. Abre con una franja «Reto N · +5 EXP» y «Cambiar» (para que no se confunda
//   con una tarjeta de campaña); luego la imagen de la campaña en un círculo, su nombre, el avance en grande, lo que pide
//   el reto, la barra y «Aportar».
//   disponible: una tarjeta ancha con «¿Cuántos retos logras en 6 horas?», «Empezar» y los 3 retos por revelar.
//   terminado / vencido / sin más retos: la tarjeta ancha con su mensaje.
// Arriba, «Retos diarios» con su ayuda, el reloj, cuántos lleva y «Ver podio». La racha llega armada desde el servidor.

import { useEffect, useState, type ReactNode, type UIEvent } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import { BASE_PATH } from "@/lib/base-path";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { HORAS_DEL_RETO, MISIONES_PARA_RECOMPENSA, type LineaDelPodio, type PasoDelReto, type RetoDeHoy } from "@/lib/gamificacion/reto-tipos";
import BarraDeAvance from "../BarraDeAvance";
import AyudaDelReto from "../reto/AyudaDelReto";
import { useCambiarMision } from "../reto/MisionesDelReto";
import { EVENTO_TARJETA_VISIBLE, RUTA_DEL_RETO, avisarCambioDelReto, useReto } from "../reto/useReto";

const T = TEXTOS.reto;
const TH = TEXTOS.inicio.paraHoy;
const CAJA = "flex min-w-0 flex-col rounded-lg border border-system-200 bg-white p-4";
const ANCHA = `${CAJA} sm:col-span-1 lg:col-span-3`;

function textoDeLaLinea(linea: LineaDelPodio): string {
  const L = T.podio.linea;
  const hora = T.podio.hora;
  switch (linea.caso) {
    case "en_revision":
      return L.en_revision(linea.cierraHoy, hora);
    case "espera_cierre":
      return L.espera_cierre(linea.cierraHoy, hora);
    case "en_podio":
      return (linea.lugar ?? 99) <= 3 ? L.con_corona(linea.lugar ?? 0, hora) : L.en_podio(linea.lugar ?? 0);
    default:
      return L[linea.caso];
  }
}

function TarjetaDelRetoDiario({ m, i, cambiando, alCambiar }: { m: PasoDelReto; i: number; cambiando: number | null; alCambiar: (i: number) => void }) {
  const avance = m.avance ?? 0;
  const objetivo = m.objetivo ?? 1;
  const da = m.deRango ? T.chipExp(m.exp ?? 0) : T.chipPodio;
  return (
    <article aria-label={`${TH.reto(i + 1)}: ${m.campana}`} className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-system-200 bg-white">
      <div className="flex items-center gap-2 border-b border-brand-200 bg-brand-50 py-1.5 pr-2 pl-3.5">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 shrink-0 fill-none stroke-brand-700" strokeWidth="2.2">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <p className="text-12 font-extrabold text-brand-800" title={m.deRango ? T.cuentaParaElRango(m.exp ?? 0) : T.soloPodio}>
          {TH.reto(i + 1)} · {da}
        </p>
        <button
          type="button"
          onClick={() => cambiando === null && alCambiar(i)}
          disabled={cambiando !== null}
          aria-label={TH.cambiar(i + 1)}
          title={T.cambiar}
          className="ml-auto grid h-9 w-9 place-items-center rounded-full border border-brand-200 bg-white text-system-700 hover:border-brand-600 hover:text-brand-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5" />
          </svg>
        </button>
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- la misma imagen de campaña que usan las tarjetas de campaña */}
            <img
              src={`${BASE_PATH}/api/campanas/${m.campanaId}/banner`}
              alt=""
              loading="lazy"
              className="h-9 w-9 shrink-0 rounded-full border-2 border-white object-cover shadow-[0_0_0_1px_var(--color-system-200)]"
            />
            <h3 className="min-w-0 text-[15px] font-extrabold leading-tight text-system-900 [overflow-wrap:anywhere]">{m.campana}</h3>
          </div>
          <p className="shrink-0 font-mono text-20 font-extrabold leading-none text-system-900">
            <span className="sr-only">{T.avance(avance, objetivo)}</span>
            <span aria-hidden="true">
              {avance}/{objetivo}
            </span>
          </p>
        </div>
        <p className="mt-2 text-13 leading-snug text-system-700 [overflow-wrap:anywhere]">
          {m.titulo ?? T.mision(m.tipo, m.campana)} · {T.tipoCorto(m.tipo)}
        </p>
        <div className="mt-2.5">
          <BarraDeAvance progreso={avance} objetivo={objetivo} completada={false} />
        </div>
        <div aria-hidden="true" className="min-h-3 flex-1" />
        <ButtonLink href={`/campanas/${m.campanaId}/aportar`} variant="primary" size="sm" className="w-full" aria-label={T.aportarEn(m.campana)}>
          {T.botonAportar}
        </ButtonLink>
      </div>
    </article>
  );
}

export default function ParaHoyDeInicio({ inicial, podio = null, racha }: { inicial: RetoDeHoy; podio?: LineaDelPodio | null; racha: ReactNode }) {
  const { reto, segundos, recargar } = useReto(inicial);
  const { cambiando, cambiar } = useCambiarMision(() => void recargar());
  const [enviando, setEnviando] = useState(false);
  const [nodo, setNodo] = useState<HTMLElement | null>(null);
  const [vista, setVista] = useState(0);
  const alDesplazar = (e: UIEvent<HTMLDivElement>) => {
    const caja = e.currentTarget;
    const paso = (caja.firstElementChild as HTMLElement | null)?.offsetWidth ?? caja.clientWidth;
    setVista(Math.round(caja.scrollLeft / Math.max(1, paso + 12)));
  };
  // Con las tarjetas a la vista, el contador flotante (teléfono) sobra: se le avisa, como hacía TarjetaDelReto.
  useEffect(() => {
    if (!nodo) return;
    const avisar = (visible: boolean) => window.dispatchEvent(new CustomEvent(EVENTO_TARJETA_VISIBLE, { detail: visible }));
    const observador = new IntersectionObserver(([entrada]) => avisar(entrada.isIntersecting));
    observador.observe(nodo);
    return () => {
      observador.disconnect();
      avisar(false);
    };
  }, [nodo]);

  const conReto = Boolean(reto) && !(reto!.estado === "sin_reto" && !podio);
  if (!conReto && !racha) return null;

  const empezar = async () => {
    setEnviando(true);
    try {
      await fetch(RUTA_DEL_RETO, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: "empezar" }) });
      await recargar();
      avisarCambioDelReto();
    } finally {
      setEnviando(false);
    }
  };

  const porHacer = reto?.estado === "en_curso" ? reto.pasos.filter((p) => !p.cumplidoEn) : [];
  // Tarjetas del carrusel de teléfono: la racha y lo que se muestre del reto (una por reto, o una tarjeta ancha).
  const tarjetas = (racha ? 1 : 0) + (porHacer.length > 0 ? porHacer.length : reto && reto.estado !== "sin_reto" ? 1 : 0);

  return (
    <section aria-labelledby="inicio-para-hoy">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="inicio-para-hoy" className="text-base font-extrabold text-system-900">
          {TH.titulo}
        </h2>
        {conReto && reto && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-12">
            <span className="flex items-center gap-1.5 font-bold text-system-900">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-brand-700" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 1.5M9.5 3h5" />
              </svg>
              {TH.retos}
              <AyudaDelReto />
            </span>
            {reto.estado === "en_curso" && segundos !== null && (
              <>
                <span role="timer" aria-label={TEXTOS.reto.chip.restante(TEXTOS.reto.reloj(segundos))} className="font-mono text-14 font-extrabold text-system-900">
                  {TEXTOS.reto.reloj(segundos)}
                </span>
                <span className="text-system-700">
                  {TH.deCuantos(Math.min(reto.cumplidos, MISIONES_PARA_RECOMPENSA), MISIONES_PARA_RECOMPENSA)} ·{" "}
                  {reto.cumplidos >= MISIONES_PARA_RECOMPENSA ? T.recompensaLista : T.recompensaA(MISIONES_PARA_RECOMPENSA)}
                </span>
              </>
            )}
            <Link
              href="/progreso/leaderboard?categoria=reto"
              className="rounded font-semibold text-brand-600 hover:text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              {T.verPodio} <span aria-hidden="true">›</span>
            </Link>
          </div>
        )}
      </div>
      {podio && <p className="-mt-1 mb-3 text-12 text-system-600">{textoDeLaLinea(podio)}</p>}

      {/* En teléfono, carrusel horizontal (2026-12-16, decisión de Andrey): cada tarjeta ocupa casi todo el ancho y se ve
          el borde de la siguiente; desde sm vuelve a la rejilla. Los puntos de abajo dicen cuál está a la vista. */}
      <div
        ref={setNodo}
        onScroll={alDesplazar}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none] max-sm:-mx-4 max-sm:scroll-px-4 max-sm:px-4 max-sm:pb-1 max-sm:[&>*]:w-[85%] max-sm:[&>*]:shrink-0 max-sm:[&>*]:snap-start sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4"
      >
        {racha}

        {reto?.estado === "disponible" && (
          <article className={`${ANCHA} gap-3`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-12 text-system-600">{TH.retos}</p>
                <h3 className="mt-0.5 text-base font-extrabold leading-tight text-system-900">{T.ayuda(HORAS_DEL_RETO)}</h3>
                <p className="mt-0.5 text-12 text-system-600">
                  {reto.hasta && `${T.hasta(reto.hasta)} `}
                  {T.comoFunciona.recompensa(MISIONES_PARA_RECOMPENSA)}
                </p>
              </div>
              <Button type="button" variant="primary" onClick={() => void (enviando || empezar())} disabled={enviando}>
                {T.tarjeta.empezar}
              </Button>
            </div>
            <ol className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
              {Array.from({ length: MISIONES_PARA_RECOMPENSA }, (_, i) => (
                <li key={i} className="flex items-center gap-2.5 rounded-lg border-[1.5px] border-dashed border-system-300 bg-system-50 p-3">
                  <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-system-100 font-extrabold text-system-600">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-13 font-bold text-system-800">{TH.reto(i + 1)}</span>
                    <span className="block text-12 text-system-600">{TH.porRevelar}</span>
                  </span>
                </li>
              ))}
            </ol>
          </article>
        )}

        {porHacer.map((m, i) => (
          <TarjetaDelRetoDiario key={`${i}-${m.campanaId}-${m.tipo}`} m={m} i={i} cambiando={cambiando} alCambiar={(cual) => void cambiar(cual)} />
        ))}

        {reto?.estado === "en_curso" && porHacer.length === 0 && (
          <article className={ANCHA}>
            <p className="text-13 text-system-700">{T.sinMas}</p>
          </article>
        )}

        {reto?.estado === "terminado" && (
          <article className={ANCHA}>
            <p className="mb-1 text-12 text-system-600">{TH.retos}</p>
            <h3 className="text-base font-extrabold text-system-900">{T.terminado.titulo(reto.cumplidos)}</h3>
            <p className="mt-0.5 text-12 text-system-600">{T.terminado.texto(T.podio.hora)}</p>
          </article>
        )}

        {reto?.estado === "vencido" && (
          <article className={ANCHA}>
            <p className="mb-1 text-12 text-system-600">{TH.retos}</p>
            <p className="text-13 text-system-700">{T.tarjeta.vencido}</p>
          </article>
        )}
      </div>
      {tarjetas > 1 && (
        <div aria-hidden="true" className="mt-2 flex justify-center gap-1.5 sm:hidden">
          {Array.from({ length: tarjetas }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-[width] ${i === vista ? "w-4 bg-brand-700" : "w-1.5 bg-system-300"}`} />
          ))}
        </div>
      )}
    </section>
  );
}
