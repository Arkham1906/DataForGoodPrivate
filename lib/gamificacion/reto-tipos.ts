// Tipos del Reto del día. v2 (2026-12-06; lienzo «14. Reto del día v2», decisiones en claude/decisiones-reto-v2-2026-12-06.md):
// la persona pulsa «Empezar» cuando quiera y tiene 6 horas (cortadas a la medianoche de Tepic) para completar todas las
// misiones que pueda; van saliendo una tras otra de sus temáticas. Al completar 3 elige potenciador o protector. El podio
// cuenta las misiones con aporte aceptado. Sin imports de servidor: los usan el servidor (reto-del-dia.ts) y los
// componentes cliente.

import CONFIGURACION from "@/lib/datos/reto-del-dia.json";

/** Hora (Tepic) del día siguiente a la que se cierra el podio de un reto: lib/datos/reto-del-dia.json. */
export const HORA_DE_CIERRE = Number(CONFIGURACION.podio.cierreHora);
/** Horas desde «Empezar» (v2). */
export const HORAS_DEL_RETO = Number(CONFIGURACION.horas);
/** Misiones para ganar la recompensa (v2). */
export const MISIONES_PARA_RECOMPENSA = Number(CONFIGURACION.recompensaCada);
/** Misiones del día que dan EXP y cuentan para el rango; salen de las plantillas más exigentes. */
export const MISIONES_DE_RANGO = Number(CONFIGURACION.deRango.porDia);
/** Máximo de misiones de una misma campaña dentro de un reto (v2). */
export const MISIONES_POR_CAMPANA = Number(CONFIGURACION.porCampana);

/** Lo que se elige al completar 3 misiones (v2). */
export type ObjetoDelReto = "potenciador" | "protector";

export type TipoDePaso = "texto" | "foto" | "video" | "audio" | "documento";

/**
 * Qué pasó con la recompensa: por_elegir (completó 3 y aún no elige); entregada; pendiente (no cupo: se decide en la
 * ventana «ya tienes el máximo»); cambiada por el otro objeto; perdida.
 */
export type RecompensaDelReto =
  "por_elegir" | "entregada" | "pendiente" | "cambiada" | "perdida";

/** Una misión del reto: cumplida (con su hora) o por hacer. Las por hacer van al final (3 a la vista). */
export type PasoDelReto = {
  titulo?: string;
  tematica?: string;
  objetivo?: number;
  avance?: number;
  /** Da EXP y cuenta para el rango: máximo MISIONES_DE_RANGO al día. Las demás cuentan para el podio. */
  deRango?: boolean;
  exp?: number;
  campanaId: string;
  campana: string;
  tipo: TipoDePaso;
  /** Hora en que se cumplió (ISO), o null. */
  cumplidoEn: string | null;
};

/**
 * Dónde está la persona con el reto de hoy:
 *   sin_reto: no hay ninguna campaña donde pueda aportar.
 *   disponible: puede empezar; el reloj no corre hasta que lo haga.
 *   en_curso: el reloj corre (6 horas, sin pasar de la medianoche).
 *   terminado: se acabó su tiempo con al menos una misión; vencido: se acabó sin ninguna.
 */
export type EstadoDelReto =
  "sin_reto" | "disponible" | "en_curso" | "terminado" | "vencido";

export type RetoDeHoy = {
  /** «YYYY-MM-DD» en Tepic. */
  fecha: string;
  estado: EstadoDelReto;
  minutos: number;
  confirmadas?: number;
  pendientes?: number;
  /** Misiones: las cumplidas y, en curso, las 3 por hacer (al final). */
  pasos: PasoDelReto[];
  cumplidos: number;
  /** «22:15»: hasta qué hora tendría (disponible) o tiene (en curso) en Tepic. */
  hasta: string | null;
  /** Con el reloj del servidor (RNF-GAM-12): segundos que quedan; solo en curso. */
  segundosRestantes: number | null;
  /** v1: lo que tardó. v2 no lo usa (null). */
  segundosTotales: number | null;
  /** Qué pasó con el potenciador al terminar: lo recibió, o ya tenía el máximo. */
  recompensa: RecompensaDelReto | null;
};

/** Lo que un aporte recién enviado hizo en el reto (para «Aporte enviado», RF-GAM-105). `terminado`: con este llegó a la recompensa. */
export type AvanceDelReto = { cumplidos: number; total: number; terminado: boolean };

/** Momento del reto que va a la cola de celebraciones. «podio»: «Así quedó el podio» del reto de ayer (patch 14); «corona»: lo mismo para el top 3, con la corona (patch 15). */
export type MomentoDelReto = "ventana" | "terminado" | "vencido" | "podio" | "corona" | "recompensa";

/** Una persona del podio cerrado: nombre ya listo para mostrar («Carlos P.»), nunca EXP (RF-GAM-91). */
export type FilaDelPodio = {
  usuarioId: number;
  nombre: string;
  lugar: number;
  /** Misiones con aporte aceptado (v2). */
  misiones: number;
  esYo: boolean;
};

/** El podio cerrado de un día: las 3 primeras personas y dónde quedó quien mira (sin «cuánto falta»: RF-GAM-93). */
export type ResumenDelPodio = {
  fecha: string;
  /** Personas que aparecen en la tabla de ese día. */
  de: number;
  lideres: FilaDelPodio[];
  yo: { lugar: number; misiones: number } | null;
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
  /** Solo «ventana»: hasta qué hora tendría si empieza ahora («22:15»). */
  hasta?: string | null;
  /** Solo «recompensa»: si cada objeto cabe ahora. */
  opciones?: { objeto: ObjetoDelReto; cabe: boolean }[];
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
