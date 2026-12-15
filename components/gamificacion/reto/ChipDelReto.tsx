"use client";

// Contador flotante del reto en curso. Parte de abajo al centro, se puede mover y su reloj sigue visible al minimizarlo.
// Desde el 2026-12-15 (pedido del responsable) solo en teléfono: en escritorio el reto va en el menú lateral (RetoDelMenu).

import { useEffect, useRef, useState, type KeyboardEvent as EventoDeTeclado, type PointerEvent as EventoDePuntero } from "react";
import { TEXTOS } from "@/lib/gamificacion/textos";
import MisionesDelReto from "./MisionesDelReto";
import { useEsEscritorio } from "./useEsEscritorio";
import { EVENTO_TARJETA_VISIBLE, useReto } from "./useReto";

const T = TEXTOS.reto;
const MARGEN = 8;
type Punto = { x: number; y: number };
const DIRECCIONES: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
};

function entre(valor: number, minimo: number, maximo: number) {
  return Math.max(minimo, Math.min(valor, maximo));
}

export default function ChipDelReto() {
  return useEsEscritorio() ? null : <ContadorFlotante />;
}

function ContadorFlotante() {
  const { reto, segundos } = useReto();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const [conTarjeta, setConTarjeta] = useState(false);
  const [minimizado, setMinimizado] = useState(false);
  const [posicion, setPosicion] = useState<Punto | null>(null);
  const pastilla = useRef<HTMLDivElement>(null);
  const arrastre = useRef<{ id: number; desfase: Punto } | null>(null);
  const [medidas, setMedidas] = useState<{ ancho: number; alto: number; anchoChip: number; altoChip: number } | null>(null);
  const visible = reto?.estado === "en_curso" && segundos !== null && !conTarjeta;

  useEffect(() => {
    const elemento = pastilla.current;
    if (!visible || !elemento) return;
    function medir() {
      if (!elemento) return;
      setMedidas({
        ancho: document.documentElement.clientWidth,
        alto: window.innerHeight,
        anchoChip: elemento.offsetWidth,
        altoChip: elemento.offsetHeight,
      });
    }
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    window.addEventListener("resize", medir);
    return () => {
      arrastre.current = null;
      observador.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [visible]);

  useEffect(() => {
    const cambiar = (e: Event) => setConTarjeta((e as CustomEvent<boolean>).detail);
    window.addEventListener(EVENTO_TARJETA_VISIBLE, cambiar);
    return () => window.removeEventListener(EVENTO_TARJETA_VISIBLE, cambiar);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node))
        setAbierto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [abierto]);

  if (!visible || !reto || segundos === null) return null;
  const reloj = T.reloj(segundos);
  const apurado = segundos <= 5 * 60;
  const centro = medidas ? {
    x: entre(posicion?.x ?? medidas.ancho / 2, medidas.anchoChip / 2 + MARGEN, medidas.ancho - medidas.anchoChip / 2 - MARGEN),
    y: entre(posicion?.y ?? medidas.alto - 16 - medidas.altoChip / 2, medidas.altoChip / 2 + MARGEN, medidas.alto - medidas.altoChip / 2 - MARGEN),
  } : null;

  function empezarArrastre(e: EventoDePuntero<HTMLButtonElement>) {
    if (e.button !== 0 || !e.isPrimary || !centro) return;
    arrastre.current = { id: e.pointerId, desfase: { x: e.clientX - centro.x, y: e.clientY - centro.y } };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function mover(e: EventoDePuntero<HTMLButtonElement>) {
    const inicio = arrastre.current;
    if (!inicio || inicio.id !== e.pointerId) return;
    setAbierto(false);
    setPosicion({ x: e.clientX - inicio.desfase.x, y: e.clientY - inicio.desfase.y });
  }

  function terminarArrastre(e: EventoDePuntero<HTMLButtonElement>) {
    if (arrastre.current?.id === e.pointerId) arrastre.current = null;
  }

  function moverConTeclado(e: EventoDeTeclado<HTMLButtonElement>) {
    if (!centro) return;
    const direccion = Object.hasOwn(DIRECCIONES, e.key) ? DIRECCIONES[e.key] : undefined;
    if (!direccion) return;
    e.preventDefault();
    setAbierto(false);
    setPosicion({ x: centro.x + direccion[0] * 16, y: centro.y + direccion[1] * 16 });
  }

  const anchoPanel = medidas ? Math.min(420, medidas.ancho - MARGEN * 2) : 0;
  const panelArriba = centro && medidas ? centro.y > medidas.alto / 2 : true;
  const distanciaPanel = (medidas?.altoChip ?? 44) / 2 + 8;
  const posicionPanel = centro && medidas ? {
    width: anchoPanel,
    left: entre(centro.x - anchoPanel / 2, MARGEN, medidas.ancho - anchoPanel - MARGEN),
    ...(panelArriba ? { bottom: medidas.alto - centro.y + distanciaPanel } : { top: centro.y + distanciaPanel }),
    maxHeight: Math.min(512, (panelArriba ? centro.y : medidas.alto - centro.y) - distanciaPanel - MARGEN),
  } : undefined;

  return (
    <div
      ref={caja}
      className="pointer-events-none fixed inset-0 z-[55]"
      data-reto-chip
    >
      {abierto && posicionPanel && (
        <section
          aria-label={T.chip.panelTitulo}
          className="pointer-events-auto absolute overflow-y-auto rounded-2xl border border-system-200 bg-white p-4 shadow-xl"
          style={posicionPanel}
        >
          <p className="mb-3 text-14 font-extrabold text-system-900">
            {T.chip.panelTitulo}
          </p>
          <MisionesDelReto pasos={reto.pasos} />
        </section>
      )}
      <div
        ref={pastilla}
        className={`pointer-events-auto absolute left-1/2 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-0.5 rounded-pill bg-brand-950 px-1 py-0.5 text-white shadow-lg sm:gap-1 ${centro ? "-translate-y-1/2" : "bottom-4"}`}
        style={centro ? { left: centro.x, top: centro.y } : undefined}
      >
        <button
          type="button"
          aria-label="Mover contador. Arrastra o usa las flechas"
          title="Mover contador"
          onPointerDown={empezarArrastre}
          onPointerMove={mover}
          onPointerUp={terminarArrastre}
          onLostPointerCapture={terminarArrastre}
          onPointerCancel={terminarArrastre}
          onKeyDown={moverConTeclado}
          className="grid size-8 shrink-0 touch-none cursor-grab select-none place-items-center rounded-full text-brand-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white active:cursor-grabbing"
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
            <circle cx="6" cy="4" r="1" /><circle cx="10" cy="4" r="1" />
            <circle cx="6" cy="8" r="1" /><circle cx="10" cy="8" r="1" />
            <circle cx="6" cy="12" r="1" /><circle cx="10" cy="12" r="1" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          aria-label={`${T.chip.abrir}. ${T.chip.restante(reloj)}`}
          className="flex min-h-9 min-w-0 items-center gap-2 rounded-pill px-1 py-1 text-left focus-visible:outline-2 focus-visible:outline-white"
        >
          {!minimizado && <span className="text-13 font-bold">{T.chip.etiqueta}</span>}
          <span className={`font-mono text-14 font-extrabold tabular-nums ${apurado ? "text-warning-300" : "text-white"}`} aria-hidden="true">{reloj}</span>
          {!minimizado && <span className="text-12 text-brand-200">{T.chip.paso(reto.cumplidos)}</span>}
        </button>
        <button
          type="button"
          aria-label={minimizado ? "Ampliar contador" : "Minimizar contador"}
          title={minimizado ? "Ampliar contador" : "Minimizar contador"}
          onClick={() => {
            setMinimizado((v) => !v);
            setAbierto(false);
          }}
          className="grid size-8 shrink-0 place-items-center rounded-full text-brand-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d={minimizado ? "M4 8h8M8 4v8" : "M4 8h8"} />
          </svg>
        </button>
      </div>
    </div>
  );
}
