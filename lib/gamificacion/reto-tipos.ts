// Tipos del Reto del día (2026-12-04; lienzo «6. Reto del día» aprobado el mismo día). Documento:
// claude/reto-del-dia-propuesta.md y claude/reto-del-dia-implementacion.md. Sin imports de servidor: los usan el
// servidor (reto-del-dia.ts) y los componentes cliente.

export type TipoDePaso = "texto" | "foto" | "video" | "audio" | "documento";

/** Qué pasó con el potenciador: entregada; pendiente (no cupo: se decide en la ventana «ya tienes el máximo»); cambiada por un protector; perdida. */
export type RecompensaDelReto =
  "entregada" | "pendiente" | "cambiada" | "perdida";

export type PasoDelReto = {
  campanaId: string;
  campana: string;
  tipo: TipoDePaso;
  /** Hora en que se cumplió (ISO), o null. */
  cumplidoEn: string | null;
};

/**
 * Dónde está la persona con el reto de hoy:
 *   sin_reto: hoy no hay campañas para armarlo, o ninguna le sirve (cuota, creadora, baneada).
 *   disponible: puede empezar; el reloj no corre hasta que lo haga.
 *   en_curso: el reloj corre.
 *   terminado / vencido: ya tiene resultado.
 */
export type EstadoDelReto =
  "sin_reto" | "disponible" | "en_curso" | "terminado" | "vencido";

export type RetoDeHoy = {
  /** «YYYY-MM-DD» en Tepic. */
  fecha: string;
  estado: EstadoDelReto;
  minutos: number;
  pasos: PasoDelReto[];
  cumplidos: number;
  /** Con el reloj del servidor (RNF-GAM-12): segundos que quedan; solo en curso. */
  segundosRestantes: number | null;
  /** Lo que tardó, solo terminado. */
  segundosTotales: number | null;
  /** Qué pasó con el potenciador al terminar: lo recibió, o ya tenía el máximo. */
  recompensa: RecompensaDelReto | null;
};

/** Momento del reto que va a la cola de celebraciones. */
export type MomentoDelReto = "ventana" | "terminado" | "vencido";

export type CelebracionDelReto = {
  momento: MomentoDelReto;
  fecha: string;
  minutos: number;
  pasos: PasoDelReto[];
  segundosTotales: number | null;
  recompensa: RecompensaDelReto | null;
};

/** Lo que se envía a POST /api/progreso/celebraciones para marcar vistos los pasos del reto. */
export type RetoVisto = { fecha: string; momento: MomentoDelReto };

/** Evento de ventana: el reto cambió (empezó, avanzó); el chip y la tarjeta lo vuelven a pedir. */
export const EVENTO_RETO = "dataforgood:reto";
