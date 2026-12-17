// Preferencias de "Comunicación y notificaciones" en /cuenta (2026-10-14). Sin imports de servidor:
// la usan la ventana de Preferencias (cliente), PATCH /api/usuarios/[id]/preferencias y la sesión.
// Todas llegan como notificación de la app (campana, /notificaciones y push), nunca por correo.

import type { TipoDeNotificacion } from "@/lib/notificaciones/tipos";

export type ClaveDePreferencia = "avisosCampanasNuevas" | "avisosAportes" | "recordatorioSemanal" | "resumenMensual" | "notificaciones";

export type Preferencias = Record<ClaveDePreferencia, boolean>;

export const OPCIONES_DE_PREFERENCIAS: {
  clave: ClaveDePreferencia;
  /** Columna de `usuarios`. */
  columna: string;
  titulo: string;
  encendida: string;
  apagada: string;
}[] = [
  {
    clave: "avisosCampanasNuevas",
    columna: "avisos_campanas_nuevas",
    titulo: "Campañas nuevas",
    encendida: "Campañas de tus temáticas en tu zona (hasta 3 al día), las especiales y las parecidas a las que participas.",
    apagada: "No recibes avisos de campañas nuevas.",
  },
  {
    clave: "avisosAportes",
    columna: "avisos_aportes",
    titulo: "Aportes",
    encendida: "Te avisamos cuando aceptan o rechazan uno de tus aportes, y cuando se publican en datos abiertos.",
    apagada: "No recibes avisos del estado de tus aportes; los ves en Mis aportes.",
  },
  {
    clave: "recordatorioSemanal",
    columna: "recordatorio_semanal",
    titulo: "Recordatorios",
    encendida: "Los lunes, si te falta cuota en campañas donde participas o que guardaste y cierran pronto.",
    apagada: "No recibes el recordatorio semanal.",
  },
  {
    clave: "resumenMensual",
    columna: "resumen_mensual",
    titulo: "Newsletter",
    encendida: "El día 1, un resumen del mes: cuántos de tus aportes se aceptaron.",
    apagada: "No recibes el resumen mensual.",
  },
];

/**
 * Interruptor general "Notificaciones" (2026-10-19, en lugar del de "Privacidad", que no hacía nada).
 * Apagado, no llega ninguna notificación (ni a la campana ni como push), salvo las de la cuenta:
 * rol, sanciones e invitaciones de revisor y a supervisar (NOTIFICACIONES_ESENCIALES en lib/notificaciones/notificaciones.ts).
 * Las cuatro opciones de arriba (en la ventana van debajo de este interruptor) conservan su valor y vuelven a valer al encenderlo.
 */
export const PREFERENCIA_GENERAL = {
  clave: "notificaciones" as const,
  columna: "notificaciones_activas",
  titulo: "Notificaciones",
  encendida: "Recibes notificaciones según las opciones de abajo.",
  apagada: "No recibes notificaciones, salvo las de tu cuenta (roles, sanciones e invitaciones para revisar o supervisar).",
};

/**
 * Avisos de tu progreso (RF-GAM-61, RA-GAM-08; 2026-12-06): cada tipo de aviso de gamificación se enciende o apaga por
 * separado. Se guardan en usuario_preferencias.avisos_gamificacion (JSONB, una clave por grupo; la que falta vale
 * true) con el mismo botón «Guardar cambios», y quedan bajo el interruptor general «Notificaciones».
 * Lo que no avisa (y por eso no está): el potenciador (se ve en el menú, RF-GAM-61 1.5), el cierre de campaña (para
 * después) y la propuesta de destacado (ya no existe: los destacados son automáticos).
 */
export type ClaveDeAvisoDeProgreso = "rangos" | "medallas" | "misiones" | "racha" | "reto" | "objetos";

export type AvisosDeProgreso = Record<ClaveDeAvisoDeProgreso, boolean>;

export const AVISOS_DE_PROGRESO: {
  clave: ClaveDeAvisoDeProgreso;
  titulo: string;
  detalle: string;
  tipos: readonly TipoDeNotificacion[];
}[] = [
  { clave: "rangos", titulo: "Rangos", detalle: "Cuando subes de rango.", tipos: ["rango_ascenso"] },
  { clave: "medallas", titulo: "Medallas", detalle: "Cuando una medalla sube de nivel.", tipos: ["medalla_nivel"] },
  {
    clave: "misiones",
    titulo: "Misiones",
    detalle: "Misiones completadas y el reto sorpresa de la semana.",
    tipos: ["mision_completada", "mision_sorpresa"],
  },
  {
    clave: "racha",
    titulo: "Racha",
    detalle: "Si tu racha está en riesgo o terminó, y cuando un protector la cuida.",
    tipos: ["racha_en_riesgo", "racha_por_empezar", "racha_interrumpida", "protector_consumido"],
  },
  { clave: "reto", titulo: "Retos diarios", detalle: "Tu lugar en el podio y los aportes de tus retos que no se aceptaron.", tipos: ["reto_podio", "reto_no_confirmado"] },
  {
    clave: "objetos",
    titulo: "Objetos",
    detalle: "Objetos que no cupieron y objetos nuevos para tu avatar.",
    tipos: ["objeto_perdido", "objetos_retroactivos"],
  },
];

export const AVISOS_DE_PROGRESO_POR_DEFECTO: AvisosDeProgreso = {
  rangos: true,
  medallas: true,
  misiones: true,
  racha: true,
  reto: true,
  objetos: true,
};

/** Lo guardado en avisos_gamificacion, con true en lo que falte o no sea booleano. */
export function leerAvisosDeProgreso(guardado: unknown): AvisosDeProgreso {
  const fuente = guardado && typeof guardado === "object" ? (guardado as Record<string, unknown>) : {};
  return Object.fromEntries(
    AVISOS_DE_PROGRESO.map(({ clave }) => [clave, typeof fuente[clave] === "boolean" ? fuente[clave] : true]),
  ) as AvisosDeProgreso;
}

/** El grupo que apaga un tipo de aviso, o null si ningún grupo de progreso lo controla. */
export function grupoDeAviso(tipo: TipoDeNotificacion): ClaveDeAvisoDeProgreso | null {
  return AVISOS_DE_PROGRESO.find((a) => a.tipos.includes(tipo))?.clave ?? null;
}

/** Todas las que guarda PATCH /api/usuarios/[id]/preferencias. */
export const TODAS_LAS_PREFERENCIAS = [...OPCIONES_DE_PREFERENCIAS, PREFERENCIA_GENERAL];
