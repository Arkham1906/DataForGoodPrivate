"use client";

// Visor compacto del mapa de aportes: arrastre con puntero, zoom y encuadre sin agrandar la página.
// El umbral de arrastre evita confundir los clics de navegación con el desplazamiento del dibujo.
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import Button from "@/components/ui/Button";
import { ampliarMapa, encuadrarMapa, ZOOM_MAXIMO, ZOOM_MINIMO, type VistaDelMapa } from "@/lib/gamificacion/mapa-de-aportes-vista";

type Arrastre = { id: number; x: number; y: number; origen: VistaDelMapa; movido: boolean };

export default function LienzoDelMapa({ children, ancho, alto }: { children: ReactNode; ancho: number; alto: number }) {
  const caja = useRef<HTMLDivElement>(null);
  const gesto = useRef<Arrastre | null>(null);
  const bloquearClick = useRef(false);
  const [vista, setVista] = useState<VistaDelMapa>({ x: 0, y: 0, escala: 1 });
  const [listo, setListo] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const idAyuda = useId();

  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    let anchoAnterior = 0;
    let altoAnterior = 0;
    const medir = () => {
      const nuevoAncho = el.clientWidth;
      const nuevoAlto = el.clientHeight;
      if (!nuevoAncho || !nuevoAlto || (nuevoAncho === anchoAnterior && nuevoAlto === altoAnterior)) return;
      if (!anchoAnterior || !altoAnterior) {
        setVista({ x: (nuevoAncho - ancho) / 2, y: (nuevoAlto - alto) / 2, escala: 1 });
        setListo(true);
      } else {
        const dx = (nuevoAncho - anchoAnterior) / 2;
        const dy = (nuevoAlto - altoAnterior) / 2;
        setVista((actual) => ({ ...actual, x: actual.x + dx, y: actual.y + dy }));
      }
      anchoAnterior = nuevoAncho;
      altoAnterior = nuevoAlto;
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [ancho, alto]);

  function centrar() {
    const el = caja.current;
    if (el?.clientWidth && el.clientHeight) setVista(encuadrarMapa(el.clientWidth, el.clientHeight, ancho, alto));
  }

  function zoom(factor: number) {
    const el = caja.current;
    if (!el) return;
    setVista((actual) => ampliarMapa(actual, actual.escala * factor, { x: el.clientWidth / 2, y: el.clientHeight / 2 }));
  }

  function comenzar(evento: PointerEvent<HTMLDivElement>) {
    if (evento.button !== 0 || !evento.isPrimary || gesto.current) return;
    bloquearClick.current = false;
    if ((evento.target as HTMLElement).closest("[data-controles-del-mapa]")) return;
    gesto.current = { id: evento.pointerId, x: evento.clientX, y: evento.clientY, origen: vista, movido: false };
  }

  function mover(evento: PointerEvent<HTMLDivElement>) {
    const actual = gesto.current;
    if (!actual || actual.id !== evento.pointerId) return;
    const dx = evento.clientX - actual.x;
    const dy = evento.clientY - actual.y;
    if (!actual.movido && Math.hypot(dx, dy) < 5) return;
    if (!actual.movido) {
      actual.movido = true;
      bloquearClick.current = true;
      evento.currentTarget.setPointerCapture(evento.pointerId);
      setArrastrando(true);
    }
    evento.preventDefault();
    setVista({ ...actual.origen, x: actual.origen.x + dx, y: actual.origen.y + dy });
  }

  function terminar(evento: PointerEvent<HTMLDivElement>, cancelado = false) {
    const actual = gesto.current;
    if (!actual || actual.id !== evento.pointerId) return;
    gesto.current = null;
    bloquearClick.current = !cancelado && actual.movido;
    setArrastrando(false);
    if (evento.currentTarget.hasPointerCapture(evento.pointerId)) evento.currentTarget.releasePointerCapture(evento.pointerId);
  }

  function teclado(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.target !== evento.currentTarget) return;
    const paso = evento.shiftKey ? 60 : 20;
    const desplazamientos: Record<string, [number, number]> = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] };
    const cambio = desplazamientos[evento.key];
    if (cambio) {
      evento.preventDefault();
      setVista((actual) => ({ ...actual, x: actual.x + cambio[0], y: actual.y + cambio[1] }));
    } else if (evento.key === "Home") {
      evento.preventDefault();
      centrar();
    }
  }

  return <div ref={caja} role="region" aria-label="Grafo de aportes desplazable" aria-describedby={idAyuda} tabIndex={0}
    className={`relative h-[clamp(260px,48vh,380px)] w-full touch-none select-none overflow-hidden rounded-lg border border-system-200 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${arrastrando ? "cursor-grabbing" : "cursor-grab"}`}
    onPointerDown={comenzar} onPointerMove={mover} onPointerUp={terminar} onPointerCancel={(evento) => terminar(evento, true)}
    onLostPointerCapture={(evento) => terminar(evento, true)} onKeyDown={teclado}
    onClickCapture={(evento) => {
      if (evento.detail === 0) { bloquearClick.current = false; return; }
      if ((evento.target as HTMLElement).closest("[data-controles-del-mapa]")) { bloquearClick.current = false; return; }
      if (bloquearClick.current) { bloquearClick.current = false; evento.preventDefault(); evento.stopPropagation(); }
    }}
  >
    <div className="absolute left-0 top-0 origin-top-left will-change-transform" style={{ width: ancho, height: alto, transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.escala})`, visibility: listo ? "visible" : "hidden" }}>
      {children}
    </div>
    <div data-controles-del-mapa className="absolute right-3 top-3 z-20 flex cursor-default items-center gap-1 rounded-lg border border-system-200 bg-white/95 p-1 shadow-sm">
      <Button type="button" size="sm" className="!size-9 max-md:!size-11 !p-0" aria-label="Reducir grafo" title="Reducir" disabled={vista.escala <= ZOOM_MINIMO} onClick={() => zoom(1 / 1.2)}>−</Button>
      <span className="w-10 text-center text-12 text-system-600" aria-live="polite">{listo ? `${Math.round(vista.escala * 100)}%` : "—"}</span>
      <Button type="button" size="sm" className="!size-9 max-md:!size-11 !p-0" aria-label="Ampliar grafo" title="Ampliar" disabled={vista.escala >= ZOOM_MAXIMO} onClick={() => zoom(1.2)}>+</Button>
      <Button type="button" size="sm" className="!px-2" aria-label="Ajustar el grafo al espacio disponible" onClick={centrar}>Centrar</Button>
    </div>
    <p id={idAyuda} className="pointer-events-none absolute bottom-3 left-3 rounded bg-white/95 px-2 py-1 text-11 text-system-600">
      Arrastra para mover · Flechas para desplazar · Inicio para centrar
    </p>
  </div>;
}
