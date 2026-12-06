// Tipos del Reto del día (2026-12-04; lienzo «6. Reto del día» aprobado el mismo día). Documento:
// claude/reto-del-dia-propuesta.md y claude/reto-del-dia-implementacion.md. Sin imports de servidor: los usan el
// servidor (reto-del-dia.ts) y los componentes cliente.

import CONFIGURACION from "@/lib/datos/reto-del-dia.json";

/** Hora (Tepic) del día siguiente a la que se cierra el podio de un reto: lib/datos/reto-del-dia.json. */
export const HORA_DE_CIERRE = Number(CONFIGURACION.podio.cierreHora);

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

/** Lo que un aporte recién enviado hizo en el reto (para «Aporte enviado», RF-GAM-105). */
export type AvanceDelReto = { cumplidos: number; total: number; terminado: boolean };

/** Momento del reto que va a la cola de celebraciones. «podio»: «Así quedó el podio» del reto de ayer (patch 14); «corona»: lo mismo para el top 3, con la corona (patch 15). */
export type MomentoDelReto = "ventana" | "terminado" | "vencido" | "podio" | "corona";

/** Una persona del podio cerrado: nombre ya listo para mostrar («Carlos P.»), nunca EXP (RF-GAM-91). */
export type FilaDelPodio = {
  usuarioId: number;
  nombre: string;
  lugar: number;
  segundos: number;
  esYo: boolean;
};

/** El podio cerrado de un día: las 3 primeras personas y dónde quedó quien mira (sin «cuánto falta»: RF-GAM-93). */
export type ResumenDelPodio = {
  fecha: string;
  /** Personas que aparecen en la tabla de ese día. */
  de: number;
  lideres: FilaDelPodio[];
  yo: { lugar: number; segundos: number } | null;
  /** Racha de retos de quien mira (días seguidos); la ventana la dice desde 2. */
  racha: number;
  /** Solo en «corona»: hasta cuándo dura, según el día en que se abre la ventana. */
  coronaHasta?: "hoy" | "manana";
};

/**
 * La línea del reto en Inicio sobre el podio (patch 14). Casos, del más reciente reto terminado de hoy o de ayer:
 *   en_revision: algún aporte sigue sin decidir; espera_cierre: ya está confirmado y el podio aún no sale;
 *   rechazado: se rechazó un aporte, no entra al podio; en_podio: ya salió y quedó en un lugar;
 *   tarde: se aceptó después del cierre; no_alcanzo: a la hora del cierre seguía sin revisarse.
 * `cierraHoy`: el cierre es a las 12:00 de hoy (reto de ayer) o de mañana (reto de hoy).
 */
export type LineaDelPodio = {
  caso: "en_revision" | "espera_cierre" | "rechazado" | "en_podio" | "tarde" | "no_alcanzo";
  fecha: string;
  cierraHoy: boolean;
  lugar?: number;
  de?: number;
};

export type CelebracionDelReto = {
  momento: MomentoDelReto;
  fecha: string;
  minutos: number;
  pasos: PasoDelReto[];
  segundosTotales: number | null;
  recompensa: RecompensaDelReto | null;
  /** Solo en el momento «podio». */
  podio?: ResumenDelPodio;
};

/** Lo que se envía a POST /api/progreso/celebraciones para marcar vistos los pasos del reto. */
export type RetoVisto = { fecha: string; momento: MomentoDelReto };

/** Evento de ventana: el reto cambió (empezó, avanzó); el chip y la tarjeta lo vuelven a pedir. */
export const EVENTO_RETO = "dataforgood:reto";
