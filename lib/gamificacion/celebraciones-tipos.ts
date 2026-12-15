// Tipos de las celebraciones (2026-11-16; lienzo aprobado el mismo día; RF-GAM-84). Documento:
// claude/pantallas-v12/celebracion-propuesta.md. Sin imports de servidor: los usan el servidor (celebraciones.ts,
// racha.ts) y los componentes cliente (components/gamificacion/celebraciones/).
//
// Hay tres celebraciones: ascenso de rango, nivel de medalla y racha. Las dos primeras salen de rango_ascensos y
// medalla_ascensos con celebracion_vista_en sin fecha (pendientes) y se marcan vistas al cerrarlas: se ven una vez.
// La de racha no se guarda: la devuelve POST /api/aportes cuando el envío alarga, empieza o reaviva la racha.
//
// Ventana «ya tienes el máximo» (2026-11-19; lienzo de misiones aprobado el mismo día): el objeto de una misión difícil
// que no cabe en el inventario entra en la misma cola, después de racha, rango y medallas. No se marca vista: se quita
// al decidir (POST con `objeto`); cerrarla la deja para la siguiente visita (lib/gamificacion/inventario.ts).

import type { ObjetoDeMision } from "./misiones-reglas";
import type { CelebracionDeBienvenida } from "./bienvenida-tipos";
import type { RolDelAvatar } from "./objetos-avatar";

export type { CelebracionDeBienvenida };
import type { CelebracionDelReto, RetoVisto } from "./reto-tipos";

/** Lo que trae un ascenso (rango_ascensos.recompensas, que escribe evaluacion.ts). */
export type RecompensaDeRango =
  | { tipo: "etapa_avatar"; etapa: number }
  | { tipo: "insignia"; rango: number }
  | { tipo: "coleccionable"; nombre: string };

export type CelebracionDeRango = {
  /** Filas de rango_ascensos que esta celebración marca vistas. */
  ids: number[];
  /** Rango que tenía antes del primer ascenso pendiente. */
  anterior: number;
  numero: number;
  nombre: string;
  /** Rangos del catálogo, para «10 de 20». */
  total: number;
  /** Rangos pendientes de celebrar antes del último: se nombran, no se celebran aparte. */
  intermedios: { numero: number; nombre: string }[];
  recompensas: RecompensaDeRango[];
  /** El rango que se revela al subir (RF-GAM-78): el siguiente, con su nombre. */
  siguiente: { numero: number; nombre: string } | null;
  /** El que se avista: solo su número. */
  avistado: number | null;
};

export type CelebracionDeMedalla = {
  /** Filas de medalla_ascensos que esta celebración marca vistas (una por nivel, también los intermedios). */
  ids: number[];
  clave: string;
  nombre: string;
  mide: string | null;
  /** Medallas que miden la racha (Llama Constante): su celebración lleva fuego. */
  conFuego: boolean;
  /** Medalla secreta (2026-12-05, Primeros Pasos): la celebración la anuncia como tal. */
  secreta: boolean;
  /** Lo que mide, en una frase («Completaste todas las misiones…»), para las secretas. */
  descripcion: string;
  /** Nivel antes de los pendientes; 0 si es su primer nivel. */
  nivelAntes: number;
  nivel: number;
  totalNiveles: number;
  nombreDelNivel: string;
  /** Niveles que también se alcanzaron en el salto, sin el último. */
  intermedios: string[];
  /** Ilustración de antes (sin nivel: la del nivel 1, que se dibuja en gris) y la nueva. */
  imagenAntes: string;
  imagen: string;
  /** Listón del nivel nuevo (color de su marco, 2026-12-05); entra detrás de la medalla después de ella. */
  liston: string;
  valor: number;
  siguiente: { nombre: string; umbral: number } | null;
};

/**
 * Cambio de rol del avatar por celebrar. Una ventana junta todos los roles ganados y otra todos los perdidos. Se marca
 * vista con las filas de rol_avisos (`ids`). Al perder un rol solo se avisa si la persona llevaba puesto un objeto o un color de túnica de él.
 */
export type CelebracionDeRol = {
  ids: number[];
  tipo: "ganado" | "perdido";
  roles: {
    rol: RolDelAvatar;
    /** Campaña que dio el rol (creador y revisor); null si no hay una a la mano o el rol no depende de una. */
    campana: string | null;
    /** Objetos del rol: al ganarlo, los que da; al perderlo, los que llevaba puestos y se quedan guardados. */
    objetos: string[];
    /** Al ganarlo siempre es true (el rol da colores de túnica); al perderlo, si llevaba un color de ese rol. */
    tunica: boolean;
  }[];
};

/** Objeto de una misión que no cabe en el inventario. */
export type ObjetoPorDecidir = {
  /** mision_instancias.id. */
  instanciaId: string;
  /** Nombre de la misión que lo dio. */
  mision: string;
  objeto: ObjetoDeMision;
  /** El otro objeto, si cabe; null si también está al máximo (solo se avisa que se pierde). */
  alternativa: ObjetoDeMision | null;
  protectores: number;
  potenciadorActivo: boolean;
  potenciadoresEnEspera: number;
};

/** Dónde quedó un potenciador ganado al momento de celebrarlo. */
export type PotenciadorGanado =
  | { estado: "activo"; segundosRestantes: number; duracionMinutos: number; bonificacion: number; alVolver: boolean }
  | { estado: "espera"; segundosDelActivo: number | null }
  | { estado: "usado" };

/** Objeto que entró al inventario y falta celebrar («¡Ganaste un protector!»). */
export type ObjetoGanado = {
  /** mision_instancias.id. */
  instanciaId: string;
  /** Nombre de la misión que lo dio. */
  mision: string;
  objeto: ObjetoDeMision;
  /** Protectores que tiene ahora (con el nuevo). */
  protectores: number;
  /** Solo en un potenciador. */
  potenciador: PotenciadorGanado | null;
  potenciadoresEnEspera: number;
};

/**
 * Misión sorpresa completada, por celebrar (2026-12-04; lienzo «4. Misiones»): revela el objeto, que ya es suyo. Se marca
 * vista con mision_instancias.objeto_celebrado_en, como los objetos ganados.
 */
export type SorpresaGanada = {
  /** mision_instancias.id. */
  instanciaId: string;
  objeto: { clave: string; nombre: string; ranura: string };
  /** «los Lentes»: para «¡Era yo, los Lentes!». */
  quien: string;
  /** Cierra la pista de la tarjeta: «Ahora todo se ve más claro.». */
  revelacion: string;
  /** Sorpresas que ya tiene (con esta) y cuántas hay. */
  descubiertas: number;
  total: number;
  /** Huella de las capas del avatar, para pedir el icono del objeto. */
  huella: string;
};

/**
 * Misión sorpresa que acaba de aparecer, por celebrar (2026-12-04). Lleva solo lo que ya muestra la tarjeta: la pista y
 * el lugar del avatar. Nunca el objeto (RNF-GAM-14). Se marca vista con mision_instancias.aparicion_celebrada_en.
 */
export type SorpresaNueva = {
  /** mision_instancias.id. */
  instanciaId: string;
  nombre: string;
  pista: string;
  /** Lugar del avatar al que irá («mano»); sin decir cuál es el objeto. */
  ranura: string;
  /** «3 días 4 h»: lo que queda de la semana. */
  quedan: string;
};

export type CelebracionesPendientes = {
  /** Semana de bienvenida (2026-12-05, RF-GAM-106): una sola vez, la primera de la cola. */
  bienvenida: CelebracionDeBienvenida | null;
  rango: CelebracionDeRango | null;
  /** Roles ganados por celebrar; salen después del rango y antes de las medallas. */
  rolesGanados: CelebracionDeRol | null;
  medallas: CelebracionDeMedalla[];
  /** Objetos entregados por celebrar; van después de rango y medallas. */
  ganados: ObjetoGanado[];
  /** Misiones sorpresa completadas por celebrar; van después de los objetos ganados. */
  sorpresas: SorpresaGanada[];
  /** Misiones sorpresa recién aparecidas; van después de las completadas. */
  sorpresasNuevas: SorpresaNueva[];
  objetos: ObjetoPorDecidir[];
  /** Roles perdidos con objetos puestos; salen al final, antes de la ventana del reto. */
  rolesPerdidos: CelebracionDeRol | null;
  /** Reto del día (2026-12-04): la ventana de hoy y los resultados por celebrar; salen al final de la cola. */
  reto: CelebracionDelReto[];
};

/** Respuesta de la ventana: cambiar por el otro objeto o dejarlo pasar («No, gracias» o «Entendido»). */
export type DecisionDeObjeto = { instancia: string; accion: "cambiar" | "rechazar" };

/** Lo que mide una medalla para que su celebración lleve fuego: la racha (decisión del 2026-11-16). */
export const MEDIDAS_CON_FUEGO: ReadonlySet<string> = new Set(["racha_maxima"]);

/** Día de la fila de la semana en la celebración de racha: los últimos 7 días, hoy al final. */
export type DiaDeLaCelebracion = {
  dia: string;
  conAporte: boolean;
  hoy: boolean;
  /** Cubierto por un protector (2026-11-20): se ve con el escudo; une la racha sin sumar. */
  protegido?: boolean;
};

/**
 * Cambio de la racha que provocó un envío, cuando hay que celebrarlo: el primer aporte del día la alarga, la empieza o
 * la reaviva después de perderla (Fénix). El segundo aporte del día no cambia nada y no devuelve esto.
 */
export type CambioDeRacha = {
  tipo: "alarga" | "empieza" | "reaviva";
  antes: number;
  ahora: number;
  semana: DiaDeLaCelebracion[];
};

/** Evento de ventana de la señal de celebración en vivo (2026-12-05, components/layout/ActualizacionEnVivo.tsx). */
export const EVENTO_CELEBRACIONES = "dataforgood:celebraciones";

/** Evento de ventana con el que la pantalla de aportar avisa a las celebraciones de un CambioDeRacha. */
export const EVENTO_CELEBRAR_RACHA = "dataforgood:celebrar-racha";

/** Lo que se envía a POST /api/progreso/celebraciones para marcar vistas. */
export type CelebracionesVistas = { bienvenida?: boolean; roles?: number[]; rangos: number[]; medallas: number[]; objetos: string[]; apariciones: string[]; reto: RetoVisto[] };
