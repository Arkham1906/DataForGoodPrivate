// Diccionario de textos de gamificación: un solo lugar para cambiar lo que la persona lee, sin buscar en cada
// componente. Sin imports de servidor: lo usan componentes cliente y de servidor.
//
// Cómo se usa:
// - Una sección por pantalla o componente (mapaDeAportes, …). `ayudas` reúne las explicaciones de los íconos de
//   información: una por concepto, la misma en todas las pantallas.
// - Texto fijo: una cadena. Texto con datos: una función que recibe los datos y devuelve la cadena; así el plural y el
//   orden de las palabras se cambian aquí también.
// - Las reglas no viven aquí: un texto puede decir «3 de 5», pero los números los calcula el código.
//
// Cómo se escribe (guía de tono, RNF-GAM-15): frases cortas, primero lo que la persona gana o tiene que hacer, sin
// palabras internas (factor, periodo, base, cuota, trayectoria). Tres ideas viven solo en su ayuda y no se repiten en
// otros textos: que la racha no espera a que acepten el aporte (ayudas.racha), que un rango no se pierde
// (ayudas.rango) y que un nivel de medalla no se pierde (ayudas.medallas).

import { ENFOQUE_ACTIVO } from "./enfoque-activo";
import { HORA_DE_CIERRE } from "./reto-tipos";

const nf = new Intl.NumberFormat("es-MX");
const n = (valor: number) => nf.format(valor);
const MESES_DEL_PODIO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** Multiplicadores y factores con al menos un decimal, como en el SRS: ×1.0, ×1.25, ×2.0. */
const nfDecimal = new Intl.NumberFormat("es-MX", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const d = (valor: number) => nfDecimal.format(valor);
const plural = (cuenta: number, uno: string, varios: string) => (cuenta === 1 ? uno : varios);
/** +0.5 → «50 %». */
const pct = (bonificacion: number) => `${n(Math.round(bonificacion * 100))} %`;

/** Cómo se dice el tipo de dato de un paso del Reto del día («una foto»). */
const TIPOS_DE_PASO: Record<string, string> = {
  foto: "una foto",
  video: "un video",
  audio: "un audio",
  texto: "un texto",
  documento: "un documento",
};

/** Medallas: unidad de cada medida (campo `mide` del catálogo), en singular y plural. */
const UNIDADES_DE_MEDALLA: Record<string, readonly [string, string]> = {
  aportes_aceptados: ["aporte aceptado", "aportes aceptados"],
  aportes_excepcionales: ["aporte Excepcional", "aportes Excepcionales"],
  racha_maxima: ["día de racha máxima", "días de racha máxima"],
  campanas_completadas: ["campaña completada", "campañas completadas"],
  campanas_distintas: ["campaña distinta", "campañas distintas"],
  exp_total: ["EXP", "EXP"],
  tipos_distintos: ["tipo de dato", "tipos de dato"],
  aceptados_consecutivos: ["aceptado seguido", "aceptados seguidos"],
  rachas_recuperadas: ["racha reavivada", "rachas reavivadas"],
  aportes_en_potenciador: ["aporte en un potenciador", "aportes en un potenciador"],
  tematicas_distintas: ["temática distinta", "temáticas distintas"],
  campanas_publicadas: ["campaña publicada como datos abiertos", "campañas publicadas como datos abiertos"],
  primera_semana_completa: ["primera semana completa", "primeras semanas completas"],
  multimedia_aceptados: ["foto, video o audio aceptado", "fotos, videos o audios aceptados"],
  textos_descritos: ["texto o documento bien descrito", "textos o documentos bien descritos"],
  campanas_pioneras: ["campaña pionera", "campañas pioneras"],
  multimedia_en_su_enfoque: ["foto, video o audio aceptado", "fotos, videos o audios aceptados"],
  textos_descritos_en_su_enfoque: ["texto o documento bien descrito", "textos o documentos bien descritos"],
  campanas_pioneras_en_su_enfoque: ["campaña pionera", "campañas pioneras"],
  logros_de_enfoque: ["medalla de enfoque", "medallas de enfoque"],
  campanas_aceptadas: ["campaña aceptada", "campañas aceptadas"],
  aportes_revisados: ["aporte revisado", "aportes revisados"],
  campanas_dictaminadas: ["campaña dictaminada", "campañas dictaminadas"],
};

/**
 * Medallas: la siguiente meta de cada medida, dicha como una acción («Logra 15 aportes aceptados»), al estilo de los logros
 * de Duolingo. La clave es el campo `mide` del catálogo; una medida sin entrada usa la unidad («15 aportes aceptados»).
 */
const META_DE_LOGRO: Record<string, (meta: number) => string> = {
  aportes_aceptados: (m) => `Logra ${n(m)} ${plural(m, "aporte aceptado", "aportes aceptados")}`,
  aportes_excepcionales: (m) => `Consigue ${n(m)} ${plural(m, "aporte Excepcional", "aportes Excepcionales")}`,
  racha_maxima: (m) => `Llega a una racha de ${n(m)} ${plural(m, "día", "días")}`,
  campanas_completadas: (m) => `Completa la meta de aportes de ${n(m)} ${plural(m, "campaña", "campañas")}`,
  campanas_distintas: (m) => `Logra un aporte aceptado en ${n(m)} ${plural(m, "campaña", "campañas distintas")}`,
  exp_total: (m) => `Gana ${n(m)} EXP`,
  tipos_distintos: (m) => `Logra aportes aceptados de ${n(m)} tipos de dato distintos`,
  aceptados_consecutivos: (m) => `Logra ${n(m)} aportes aceptados seguidos, sin un rechazo`,
  rachas_recuperadas: (m) => `Reaviva tu racha ${n(m)} ${plural(m, "vez", "veces")}`,
  aportes_en_potenciador: (m) => `Logra ${n(m)} aportes aceptados enviados con un mismo potenciador`,
  tematicas_distintas: (m) => `Logra un aporte aceptado en ${n(m)} ${plural(m, "temática", "temáticas distintas")}`,
  campanas_publicadas: (m) =>
    `Ten un aporte aceptado en ${n(m)} ${plural(m, "campaña publicada", "campañas publicadas")} como datos abiertos`,
  multimedia_aceptados: (m) => `Logra ${n(m)} ${plural(m, "foto, video o audio aceptado", "fotos, videos o audios aceptados")}`,
  textos_descritos: (m) =>
    `Logra ${n(m)} ${plural(m, "texto o documento aceptado", "textos o documentos aceptados")} con descripción de 120 caracteres o más`,
  campanas_pioneras: (m) => `Queda entre los 10 primeros aportes aceptados de ${n(m)} ${plural(m, "campaña", "campañas")}`,
  multimedia_en_su_enfoque: (m) => `Logra ${n(m)} ${plural(m, "foto, video o audio aceptado", "fotos, videos o audios aceptados")}`,
  textos_descritos_en_su_enfoque: (m) =>
    `Logra ${n(m)} ${plural(m, "texto o documento aceptado", "textos o documentos aceptados")} con descripción de 120 caracteres o más`,
  campanas_pioneras_en_su_enfoque: (m) =>
    `Queda entre los 10 primeros aportes aceptados de ${n(m)} ${plural(m, "campaña", "campañas")}`,
  logros_de_enfoque: () => "Llega al primer nivel de las tres medallas de enfoque",
  campanas_aceptadas: (m) => `Logra que se acepten ${n(m)} ${plural(m, "campaña tuya", "campañas tuyas")}`,
  aportes_revisados: (m) => `Revisa ${n(m)} ${plural(m, "aporte", "aportes")} de otras personas`,
  campanas_dictaminadas: (m) => `Dictamina ${n(m)} ${plural(m, "campaña", "campañas")}`,
};

/** «una foto», «un audio»: el tipo de dato con su artículo, para «con una foto o un video». */
const UN_TIPO: Record<string, string> = {
  foto: "una foto",
  video: "un video",
  audio: "un audio",
  texto: "un texto",
  documento: "un documento",
};

export const TEXTOS = {
  /** Íconos de información (gamificacion/Ayuda): la etiqueta es el título de la ventana y el texto, su contenido. */
  ayudas: {
    exp: {
      etiqueta: "Qué es la EXP",
      texto: "Son tus puntos de experiencia. Los ganas cuando aceptan tus aportes y cuando completas retos. Con ellos subes de rango.",
    },
    rango: {
      etiqueta: "Qué es un rango",
      texto: "Es tu nivel en la plataforma. Hay 20. Subes cuando cumples todo lo que pide tu rango. Un rango que alcanzas no se pierde.",
    },
    racha: {
      etiqueta: "Qué es la racha",
      texto:
        "Son los días seguidos en que envías al menos un aporte. El día cuenta desde que envías el aporte: no tienes que esperar a que lo acepten. Si un día no envías nada, vuelve a cero, salvo que tengas un protector.",
    },
    sobresalientes: {
      etiqueta: "Qué cuenta como Sobresaliente o superior",
      texto: "Un aporte Excepcional también cuenta como Sobresaliente o superior.",
    },
    rachaMaxima: {
      etiqueta: "Qué es la racha máxima",
      texto: "Es tu racha más larga. Es la que piden los rangos y la medalla Llama Constante.",
    },
    aportaronHoy: {
      etiqueta: "Qué significa «aportaron hoy»",
      texto: "Son las personas distintas que enviaron un aporte a esta campaña hoy. Solo vemos el total, nunca quiénes.",
    },
    protector: {
      etiqueta: "Qué es un protector",
      texto: "Cuida tu racha un día que no envíes aportes. Se usa solo. Puedes tener hasta 3.",
    },
    potenciador: {
      etiqueta: "Qué es un potenciador",
      texto:
        "Durante 15 minutos, los aportes que envíes ganan 50 % más EXP cuando los acepten. Se activa solo cuando estás en la plataforma.",
    },
    estrellas: {
      etiqueta: "Qué significan las estrellas",
      texto: "Quien revisa tu aporte le pone de 1 a 5 estrellas al aceptarlo. Más estrellas, más EXP. Una vez puestas, no cambian.",
    },
    medallas: {
      etiqueta: "Cómo funcionan las medallas",
      texto:
        "Suben de nivel con lo que haces en la plataforma, por ejemplo, con tus aportes aceptados. No dan EXP ni te suben de rango. Un nivel que consigues es tuyo para siempre.",
    },
    nombreOculto: {
      etiqueta: "Por qué no veo su nombre",
      texto: "Ves el nombre y lo que da un rango cuando es el siguiente. Del que sigue después ves una pista.",
    },
    cambioDeMisiones: {
      etiqueta: "Cuándo cambian los retos",
      texto: "Las semanales cambian cada lunes a medianoche.",
    },
    movimientos: {
      etiqueta: "Cómo se guardan tus movimientos",
      texto: "Aquí nada se borra. Si se descuenta EXP, aparece como un movimiento nuevo.",
    },
    subtematicas: {
      etiqueta: "Dónde aparece cada campaña",
      texto: "Si una campaña tiene varias subtemáticas, aparece en la que más se repite entre tus campañas. Las demás se ven al elegirla.",
    },
    lideresPorRango: {
      etiqueta: "Cómo se ordena por rango",
      texto: "Ordena por rango. Si dos personas tienen el mismo rango, va primero quien tiene más EXP.",
    },    enfoque: {
      etiqueta: "Qué es el enfoque",
      texto:
        "Tu enfoque dice cómo te gusta aportar. No es tu especialidad (a qué te dedicas o qué estudias). Cambia el estilo de tu avatar, algunos mensajes y te da una medalla propia. No cambia la EXP que ganas ni las campañas en las que puedes aportar. Puedes cambiarlo una vez cada 7 días.",
    },
  },

  /** Ventana única de racha, racha máxima y protector (2026-12-10). */
  ayudaDeRacha: {
    titulo: "Cómo funciona tu racha",
    ejemplo: "Ejemplo: encender la racha",
    envias: "Envías un aporte",
    pie: "Basta con enviarlo: la llama se enciende antes de que lo acepten.",
    maxima: "Racha máxima",
    protector: "Protector",
  },
  /** Ventana de la pestaña Medallas (2026-12-10). */
  ayudaDeMedallas: {
    ejemplo: (medalla: string) => `Ejemplo: ${medalla}`,
    sinNivel: "Sin desbloquear",
    nivel: (numero: number, nombre: string) => `Nivel ${n(numero)} · ${nombre}`,
    pie: "La medalla empieza en gris. Al llegar a cada meta sube de nivel y cambian su dibujo y su listón.",
  },

  /** Encabezado de «Mi progreso». */
  progreso: {
    encabezado: "Lo que has logrado al aportar.",
    error: "Todavía no podemos mostrar tu progreso. Intenta de nuevo en unos minutos.",
  },

  /** Bloque de progreso de Inicio cuando no hay datos. */
  inicio: {
    sinProgreso: "Tu rango, tus retos y tu racha están en Mi progreso.",
    /** Tarjeta de rango simplificada (2026-12-16, pedido del Dr.): sin conteos ni rango siguiente; invita a Mi progreso. */
    rango: {
      animo: {
        aPunto: "Estás a un paso de subir de rango.",
        nueva: "Tu primer aporte aceptado empieza tu camino.",
        normal: "Descubre cómo subir de rango y todo lo que ya lograste.",
        ultimo: "Llegaste al último rango. Tus medallas siguen subiendo de nivel.",
      },
      explora: "Explora",
      cifras: "Tus cifras",
      exp: "EXP",
      medallas: "Medallas",
      clasificacion: "Clasificación",
      lugar: (lugar: number) => `#${n(lugar)}`,
      anillo: (cumplidos: number, total: number) => `Avance al siguiente rango: ${n(cumplidos)} de ${n(total)} requisitos.`,
      anilloCompleto: "Completaste todos los rangos.",
    },
    /** «Para hoy» (2026-12-16, pedido del Dr.): racha y misiones del reto en tarjetas, cada una con su acción. */
    paraHoy: {
      titulo: "Para hoy",
      racha: "Racha",
      aportarHoy: "Aportar hoy",
      verRacha: "Ver tu racha",
      reto: (i: number) => `Reto ${n(i)}`,
      retos: "Retos diarios",
      cambiar: (i: number) => `Cambiar el reto ${n(i)} por otro`,
      seApaga: (horas: number) => `Se apaga en ${n(horas)} h`,
      porRevelar: "Se revela al empezar",
      deCuantos: (hechos: number, total: number) => `${n(hechos)} de ${n(total)}`,
    },
    /** Tarjeta de rango de Inicio (2026-12-03, propuesta C del lienzo «TarjetaRango»). */
    tarjeta: {
      ultimoRango: (total: number) => `Rango ${n(total)} de ${n(total)} · el último`,
      llevas: (cumplidos: number, total: number) => `Ya llevas ${n(cumplidos)} de ${n(total)}.`,
      empieza: "Empieza aquí.",
      /** Se pega a textoQueFalta sin su punto final: «Te falta 1 aporte Sobresaliente para subir al rango 7.». */
      subesAl: (numero: number) => `para subir al rango ${n(numero)}.`,
      completaste: (total: number) => `Completaste los ${n(total)} rangos. Tus medallas siguen subiendo de nivel.`,
      siguiente: (nombre: string) => `Siguiente: ${nombre}`,
      verLogros: "Ver tus medallas",
      barra: (cumplidos: number, total: number) =>
        `${n(cumplidos)} de ${n(total)} requisitos cumplidos.`,
      racha: {
        dias: (dias: number) => `Racha de ${n(dias)} ${plural(dias, "día", "días")}`,
        sinRacha: "Sin racha",
        primerAporte: "Tu primer aporte la enciende",
        unAporte: "Un aporte hoy la enciende",
        seApaga: (horas: number) => `Aporta hoy: se apaga en ${n(horas)} h`,
        conProtector: (horas: number) => `Aporta hoy: quedan ${n(horas)} h`,
        yaAportaste: "Ya aportaste hoy",
        enPausa: "En pausa hoy",
      },
    },
  },

  /** Racha: tarjeta de los últimos 7 días y calendario. */
  racha: {
    titulo: "Días de racha",
    sinRacha: "Sin racha",
    dias: (dias: number) => `${n(dias)} ${plural(dias, "día", "días")}`,
    maxima: (dias: number) => `Máxima: ${n(dias)} ${plural(dias, "día", "días")}.`,
    dia: {
      confirmado: "Enviaste al menos un aporte. Este día cuenta para tu racha.",
      protegido: "Un protector cuidó tu racha. Este día no suma, pero tu racha no se rompió.",
      suspendido: "Tu racha estuvo pausada este día por una suspensión.",
      hoy: "Envía un aporte hoy para que el día cuente.",
      sinActividad: "Este día no enviaste aportes.",
    },
  },

  /** Avisos (notificaciones) del módulo. */
  avisos: {
    /** Títulos de los avisos que aún vivían en el código (RA-GAM-35, 2026-12-06). */
    rangoTitulo: "Subiste de rango",
    misionCompletadaTitulo: "Reto completado",
    /** «Envía un aporte de foto. Suma a lo que piden los rangos.» (misión sin recompensa propia). */
    misionSinRecompensa: (nombre: string) => `${nombre}. Suma a lo que piden los rangos.`,
    rango: (numero: number, nombre: string) => `Alcanzaste el rango ${n(numero)}, ${nombre}.`,
    rangos: (cuantos: number, numero: number, nombre: string) =>
      `Subiste ${n(cuantos)} rangos de una vez y llegaste al ${n(numero)}, ${nombre}.`,
    logroTitulo: (nombre: string) => `Medalla: ${nombre}`,
    /** Al elegir un enfoque por primera vez aparece su logro, que estaba oculto (decisiones del 26 nov). */
    logroDesbloqueadoTitulo: "¡Desbloqueaste una medalla nueva!",
    logroDesbloqueado: (nombre: string, meta: string) => `${nombre} ya está en tus medallas. Tu primera meta: ${meta.charAt(0).toLowerCase()}${meta.slice(1)}.`,
    /** «Subiste a Brote: llegaste a 15 aportes aceptados.» */
    medalla: (nivel: string, hecho: string) => `Subiste a ${nivel}${hecho ? `: ${hecho}` : ""}.`,
    rachaTerminadaTitulo: "Tu racha se interrumpió",
    rachaTerminada: (dias: number) => `Tu racha de ${n(dias)} ${plural(dias, "día", "días")} terminó. Envía un aporte hoy para empezar otra.`,
    /** Los protectores cubrieron unos días, pero no todos los que faltaban: un solo aviso en lugar de varios «sigue». */
    protectoresNoAlcanzaronTitulo: "Tus protectores no alcanzaron",
    protectoresNoAlcanzaron: (usados: number, dias: number) =>
      `Usaste ${n(usados)} ${plural(usados, "protector", "protectores")}, pero no alcanzaron para todos los días sin aportes y tu racha de ${n(dias)} ${plural(dias, "día", "días")} terminó. Envía un aporte hoy para empezar otra.`,
    rachaEnRiesgoTitulo: "Tu racha sigue viva",
    rachaEnRiesgo: (dias: number) => `Llevas ${n(dias)} días seguidos aportando. Un aporte hoy la mantiene.`,
    rachaPorEmpezarTitulo: "Empieza una racha",
    rachaPorEmpezar: "Un aporte hoy es tu primer día de racha. Cada día seguido suma.",
    /** Objetos del avatar de rangos que la persona ya había alcanzado antes de que existieran (D2, 2026-11-29). */
    objetosRetroactivosTitulo: "Tienes objetos nuevos para tu avatar",
    objetosRetroactivos: (nombres: readonly string[]) =>
      nombres.length === 1
        ? `Por los rangos que ya alcanzaste, recibiste: ${nombres[0]}.`
        : `Por los rangos que ya alcanzaste, recibiste ${n(nombres.length)} objetos: ${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}.`,
  },

  /** Avatar: «Cómo te ves» y lo equipado (2026-11-29, /api/avatar). */
  avatar: {
    /** Etapa del avatar de 6 (Inicio y sendero de rangos): «Etapa 2 de 6». */
    etapa: (etapa: number, total: number) => `Etapa ${n(etapa)} de ${n(total)}`,
    errores: {
      cuerpo: "Elige un cuerpo de la lista.",
      piel: "Elige uno de los tres tonos de piel.",
      peinado: "Elige uno de los peinados de la lista.",
      colorPelo: "Elige uno de los colores de pelo de la lista.",
      colorTunica: "Elige uno de los colores de túnica de la lista.",
      colorTunicaSinRol: "Ese color de túnica es de un rol que hoy no tienes.",
      colorCapa: "Elige uno de los colores de capa de la lista.",
      colorCapaSinRol: "Ese color de capa es de un rol que hoy no tienes.",
      hombro: "Elige si tu ave va al lado o en el hombro.",
      bigote: "Elige uno de los bigotes de la lista, o ninguno.",
      barba: "Elige una de las barbas de la lista, o ninguna.",
      ranura: "Ese lugar del avatar no existe.",
      objeto: "Indica qué objeto quieres ponerle a tu avatar.",
      noLoTienes: "Ese objeto todavía no es tuyo.",
      otraRanura: "Ese objeto va en otro lugar del avatar.",
      pose: "Solo los objetos de la mano se pueden llevar colgados o en la mano.",
    },
    /** Pantalla /progreso/avatar, pestaña Avatar de «Mi progreso» (2026-11-29). */
    pantalla: {
      titulo: "Avatar",
      cargando: "Cargando tu avatar…",
      cargandoNota: "Primero llega el frente (0°). Las flechas de giro esperan a tener los 7 ángulos.",
      error: "No pudimos cargar tu avatar. Recarga la página para intentarlo de nuevo.",
      eyebrow: (rango: number, etapa: number, total: number) => `Rango ${n(rango)} · Etapa ${n(etapa)} de ${n(total)}`,
      figura: (nombre: string, etapa: number) => `Tu avatar, ${nombre}, etapa ${n(etapa)}`,
      compania: (nombre: string) => `Tu compañía: ${nombre}`,
      giroEscritorio: "Arrastra la figura o usa las flechas para girarla. La compañía no gira.",
      giroMovil: "Desliza la figura para girarla.",
      girarIzquierda: "Girar a la izquierda",
      girarDerecha: "Girar a la derecha",
      angulo: (grados: number) => `${n(grados)}°`,
      anguloActual: (grados: number) => `Vista a ${n(grados)} grados`,
      soloTu: "Tu avatar se muestra en tu perfil de participante cuando apareces en la clasificación.",
      pestanas: { etiqueta: "Qué quieres cambiar", objetos: "Objetos", comoTeVes: "Cómo te ves" },
      /** Franja con la que abre la pestaña (2026-12-03; lienzo «5. Criterio común»). */
      franja: {
        etiqueta: (total: number) => `de ${n(total)} objetos`,
        contexto: (etapa: number, totalDeEtapas: number, proximo: number | null) =>
          `Etapa ${n(etapa)} de ${n(totalDeEtapas)} · ${proximo ? `la próxima llega en el rango ${n(proximo)}` : "ya es la última"}`,
        comoFunciona: "Cómo se ganan",
        etiquetaDeLaAyuda: "Cómo se ganan los objetos",
        ayuda: [
          "Los ganas al subir de rango o en un reto sorpresa. Un objeto por lugar.",
          "Los objetos de sorpresa no se ven hasta que los ganas.",
          "Los de rol los llevas mientras tengas ese rol: tener una campaña aceptada, activa o en pausa, revisar en una campaña que no ha terminado, o ser supervisor.",
        ] as readonly string[],
      },
      introObjetos: "Un objeto por lugar. Los ganas al subir de rango, en un reto sorpresa o con un rol.",
      introComoTeVes: "Elige cómo se ve tu figura. Puedes cambiarlo cuando quieras.",
      redibujando: "Dibujando tu avatar…",
      ranuras: { cabeza: "Cabeza", cuello: "Cuello", espalda: "Espalda", mano: "Mano", compania: "Compañía" },
      nada: "Nada",
      nadaEn: (ranura: string) => `Nada en ${ranura}`,
      deTotal: (tienes: number, total: number) => `${n(tienes)} de ${n(total)}`,
      rango: (numero: number) => `Rango ${n(numero)}`,
      sorpresa: "Sorpresa",
      porDescubrir: (cuantos: number) => `${n(cuantos)} por descubrir`,
      bloqueadoPorRango: (nombre: string, numero: number) => `${nombre}, se gana en el rango ${n(numero)}`,
      /** Etiqueta corta del rol que da un objeto (esquina de la casilla y pie de la casilla bloqueada). */
      roles: { creador: "Creador", revisor: "Revisor", supervisor: "Supervisor", semanal: "Semanal" } as Record<string, string>,
      rolDe: { creador: "Rol creador", revisor: "Rol revisor", supervisor: "Rol supervisor", semanal: "Retos semanales" } as Record<string, string>,
      bloqueadoPorRol: (nombre: string, rol: string) =>
        rol === "semanal"
          ? `${nombre}, anda escondido: completa los retos semanales para encontrarlo`
          : `${nombre}, se lleva con el rol de ${rol === "creador" ? "creador de campañas" : rol === "revisor" ? "revisor de aportes" : "supervisor"}`,
      sinRolTitulo: (nombres: readonly string[]) => `Ya no llevas puesto: ${nombres.join(", ")}.`,
      sinRolTexto: "Se guarda en tu inventario y vuelve en cuanto recuperes el rol.",
      /** El dragón de los retos semanales no «se quita»: se escapa y hay que encontrarlo. */
      escapadoTitulo: (nombre: string) => `El ${nombre.toLowerCase()} se escapó`,
      escapadoTexto: "Salió a buscar nuevos retos. Completa los retos semanales y vuelve a volar con tu avatar.",
      bloqueadoPorSorpresa: (cuantos: number) => `${n(cuantos)} ${plural(cuantos, "objeto", "objetos")} por descubrir en un reto sorpresa`,
      puesto: "Puesto",
      unoALaVez: (nombres: readonly string[]) => `${nombres.join(" o ")}: uno a la vez.`,
      unoALaVezCorto: "Uno a la vez",
      comoLoLleva: "Cómo lo lleva",
      poses: { colgado: "Colgado", mano: "En la mano" },
      sinColgar: {
        camara: "Con la cámara puesta, este objeto va en la mano para que no se tapen.",
        binoculares: "Con los binoculares puestos, este objeto va en la mano para que no se tapen.",
        lupa: "Con la lupa puesta, este objeto va en la mano para que no se tapen.",
        catalejo: "Con el catalejo puesto, este objeto va en la mano para que no se tapen.",
      } as Record<string, string>,
      pasaALaMano: (objeto: string) => `${objeto} pasó a la mano para no taparse con lo del cuello.`,
      verDeEspalda: "Ver de espalda",
      verDeEspaldaDe: (nombre: string) => `Ver de espalda: ${nombre}`,
      /** Ficha de un objeto de espalda (2026-12-03; lienzo aprobado el 29 nov). */
      ficha: {
        origen: (origen: string) => `Espalda · ${origen}`,
        sorpresa: "Reto sorpresa",
        deFrente: "De frente",
        deEspalda: "De espalda",
        ponermela: "Ponérmela",
        quitarmela: "Quitármela",
        cerrar: "Cerrar",
      },
      cuerpo: "Cuerpo",
      cuerpos: { masculino: "Masculino", mujer: "Mujer", otro: "Neutro" } as Record<string, string>,
      piel: "Tono de piel",
      tono: (numero: number) => `Tono ${n(numero)}`,
      peinado: "Peinado",
      peinados: {
        lienzo: "Lienzo", fleco: "Fleco", rizado: "Rizado", melena: "Melena", coleta: "Coleta", chongo: "Chongo",
        largo: "Largo", rizadolargo: "Rizado largo", libro: "Libro", modcut: "Mod cut",
      } as Record<string, string>,
      colorDePelo: "Color de pelo",
      coloresDePelo: {
        negro: "Negro", "castano-oscuro": "Castaño oscuro", "castano-claro": "Castaño claro", rubio: "Rubio",
        pelirrojo: "Pelirrojo", canoso: "Canoso",
      } as Record<string, string>,
      colorDePeloNota: "También tiñe el bigote y la barba.",
      colorDeTunica: "Color de túnica",
      tunicaBase: "El de tu etapa",
      tunicaBaseNota: "Siempre disponible",
      coloresDeTunica: {
        naranja: "Naranja", rojo: "Rojo", rosa: "Rosa", verde: "Verde", turquesa: "Turquesa", gris: "Gris",
        azul: "Azul", morado: "Morado", mostaza: "Mostaza",
      } as Record<string, string>,
      gruposDeTunica: { creador: "Creador de campañas", revisor: "Revisor de aportes", supervisor: "Supervisor" } as Record<string, string>,
      tunicaDelRol: { creador: "creador de campañas", revisor: "revisor de aportes", supervisor: "supervisor" } as Record<string, string>,
      tunicaSinRol: (rol: string) => `Rol ${rol}`,
      tunicaEnUso: "En uso",
      tunicaNota: "Cada rol da sus colores. Si pierdes el rol, la túnica vuelve al color de tu etapa y tu color se guarda para cuando lo recuperes.",
      colorDeCapa: "Color de capa y pedestal",
      coloresDelAtuendo: "Colores de tu atuendo",
      pestanaTunica: "Túnica",
      pestanaCapa: "Capa y pedestal",
      colorElegido: (nombre: string) => `Elegido: ${nombre}.`,
      capaBase: "Los de siempre",
      capaNota: (conCapa: boolean) =>
        conCapa
          ? "Cambia la capa y el aro del pedestal. Cada rol da sus colores, como en la túnica."
          : "Cambia el aro del pedestal. Desde la etapa 5 también tiñe tu capa. Cada rol da sus colores, como en la túnica.",
      capaAviso: (color: string, rol: string) =>
        `Tu color ${color.toLowerCase()} de capa es del rol ${rol}. Mientras no lo tengas se ven los colores de siempre; vuelve cuando recuperes el rol.`,
      dondeVa: "Dónde va",
      alLado: "Al lado",
      enElHombro: "En el hombro",
      tunicaAviso: (color: string, rol: string) =>
        `Tu color ${color.toLowerCase()} es del rol ${rol}. Mientras no lo tengas se ve el color de tu etapa; vuelve cuando recuperes el rol.`,
      bigote: "Bigote",
      bigotes: { ninguno: "Ninguno", clasico: "Clásico", manubrio: "Manubrio", morsa: "Morsa" } as Record<string, string>,
      barba: "Barba",
      barbas: { ninguna: "Ninguna", perilla: "Perilla", corta: "Corta", larga: "Larga" } as Record<string, string>,
      asiSeVe: "Así se ve tu avatar ahora.",
      sinGuardar: "Tienes cambios sin guardar.",
      guardar: "Guardar",
      guardando: "Guardando…",
      descartar: "Descartar",
      reintentar: "Reintentar",
      guardado: "Tu avatar quedó guardado.",
      noSeGuardo: "No se pudo guardar tu avatar. Revisa tu conexión e inténtalo de nuevo.",
      noEstaEnTuInventario: (ranura: string) => `Ese objeto ya no está en tu inventario. Elige otro para ${ranura}.`,
      sinObjetosTitulo: "Aún no tienes objetos",
      sinObjetos: (nombre: string, rango: number) => `Tu primer objeto llega en el rango ${n(rango)}: ${nombre}. Mientras, puedes elegir cómo te ves.`,
      elegirComoTeVes: "Elegir cómo te ves",
    },
  },

  /** Camino de rangos (pestaña Progreso), su tabla de requisitos y la ficha de cada rango. */
  camino: {
    /** Lo que el avatar gana al llegar a un rango (ficha de rango, 2026-11-29). */
    /** Fila «Tu siguiente parada» del sendero: avisa que su ficha trae algo del avatar (2026-11-30). */
    incluye: (partes: readonly string[]) => `Incluye ${partes.join(" y ")}`,
    incluyeEtapa: "nueva etapa del avatar",
    incluyeObjeto: "un objeto para tu avatar",
    /** Botón de la tarjeta «Tu rango»: la ficha es el único lugar donde se ven las recompensas. */
    verLoQueRecibes: (rango: number) => `Ver qué recibes en el rango ${n(rango)}`,
    etapaNueva: (etapa: number, total: number) => `Nueva etapa del avatar: etapa ${n(etapa)} de ${n(total)}`,
    etapaPasada: (etapa: number, total: number) => `Tu avatar pasó a la etapa ${n(etapa)} de ${n(total)}`,
    objeto: (nombre: string) => `Objeto para tu avatar: ${nombre}`,
    objetoRecibes: "Lo recibes al llegar a este rango. Lo equipas en Avatar.",
    objetoTuyo: "Ya lo tienes en tu inventario.",
    guia: "Arriba está lo que ya lograste y abajo lo que sigue. Toca un rango para ver qué pide.",
    intro: (actual: number, total: number) => {
      if (actual >= total) return `Llegaste a la cumbre: recorriste los ${n(total)} rangos.`;
      if (actual === total - 1) return `Te falta un paso. Del rango ${n(total)}, el último, ya puedes ver todo.`;
      if (actual === 1) return "Envía tu primer aporte para subir al rango 2. Cada rango que subes te muestra más del camino.";
      return `Vas avanzando. Del rango ${n(actual + 1)} ya ves todo y del ${n(actual + 2)}, una pista.`;
    },
    /** Franja con la que abre la pestaña (2026-12-03; lienzo «5. Criterio común»). El contexto es `intro`. */
    /** 2026-12-17: la tabla de requisitos pasó a la ventana de «Cómo se sube»; el botón lo dice. */
    franja: {
      etiqueta: (total: number) => `de ${n(total)} rangos`,
      comoFunciona: "Cómo se sube y qué pide cada rango",
      etiquetaDeLaAyuda: "Cómo se sube de rango",
    },
    notaUltimo: "Llegaste al último rango.",
    notaAvistado: (numero: number) => `Verás su nombre cuando llegues al rango ${n(numero)}.`,
    tablaTitulo: "Lo que pide cada rango",
    tablaCaption: "Lo que pide cada rango. La fila marcada es el tuyo.",
    tablaUltimo: "Es el último: no hay nada que completar después.",
    tablaNota:
      "Cuando cumples todo lo que pide tu rango, pasas al siguiente. «Sobresalientes o más» cuenta los aportes Sobresalientes y Excepcionales; «Excepcionales», solo esos. La racha es la más larga que hayas logrado, aunque después la pierdas.",
    /** Panel de tu rango dentro del sendero (2026-12-17): sin el conteo «Cumples N de M». */
    completasTuRango: "Completas tu rango cuando cumplas todo a la vez.",
    estasAqui: (rango: number) => `Estás aquí · Rango ${n(rango)}`,
    horizonte: (actual: number, total: number) => {
      if (actual >= total) return "Ya conoces todos los rangos. Aquí ves lo que pidió cada uno.";
      if (actual >= total - 1) return "Ya puedes ver todos los rangos.";
      const primero = actual + 3;
      if (primero > total) return `Del rango ${n(total)} ya tienes una pista. Verás su nombre cuando sea tu siguiente rango.`;
      return primero === total
        ? `Del rango ${n(total)} ves lo que pide; lo demás se descubre al acercarte.`
        : `De los rangos ${n(primero)} a ${n(total)} ves lo que piden; lo demás se descubre al acercarte.`;
    },
    fichaUltimo: "Es el último rango.",
    completo: "Cumpliste todo. En un momento subes al siguiente rango.",
    avatarDetalle: "Tu avatar cambia con tu nuevo rango.",
    completoEtiqueta: "Camino completo",
    completoTitulo: "Llegaste al último rango",
    completoTexto: (total: number) => `Llegaste al rango ${n(total)}, el último. Tus medallas siguen subiendo con cada aporte aceptado.`,
    verLogros: "Ver tus medallas",
  },

  /** «Cómo calificaron tus aportes», en Mis aportes. */
  calificaciones: {
    titulo: "Cómo calificaron tus aportes",
    vacio: "Todavía no tienes aportes calificados. Cada aporte aceptado recibe una calificación, de Suficiente a Excepcional.",
    resumen: (calificados: number, altos: number, maximos: number) =>
      `${n(calificados)} ${plural(calificados, "aporte aceptado", "aportes aceptados")}: ${n(altos)} ${plural(altos, "Sobresaliente o superior", "Sobresalientes o superiores")} y ${n(maximos)} ${plural(maximos, "Excepcional", "Excepcionales")}.`,
    pie: "Para subir de rango cuentan los Sobresalientes o superiores y los Excepcionales. Un aporte Excepcional cuenta en los dos.",
  },

  mapaDeAportes: {
    titulo: "Tu mapa de aportes",
    resumen: (campanas: number, tematicas: number, aceptados: number, enRevision: number) =>
      `${n(campanas)} ${plural(campanas, "campaña", "campañas")} en ${n(tematicas)} ${plural(tematicas, "temática", "temáticas")}, ` +
      `${n(aceptados)} ${plural(aceptados, "aporte aceptado", "aportes aceptados")}` +
      (enRevision > 0 ? ` y ${n(enRevision)} en revisión.` : "."),
    vacioTitulo: "Tu mapa todavía está vacío",
    vacioTexto: "Cada campaña en la que aportes aparecerá aquí, con un punto por cada aporte.",
    vacioIntereses: "Tus intereses",
    vacioCta: "Explorar campañas",
    vacioPie: "Envía tu primer aporte para subir al rango 2.",
    centro: "Tú",

    filtrosEtiqueta: "Mostrar en el mapa",
    filtros: {
      todos: "Todos",
      excepcionales: "Excepcionales",
      altos: "Sobresalientes o más",
      enRevision: "En revisión",
    },

    leyenda: {
      excepcional: "Excepcional",
      alto: "Sobresaliente",
      aceptado: "Suficiente a Muy bueno",
      enRevision: "En revisión",
    },

    recorteDeCampanas: (ocultas: number) =>
      `${n(ocultas)} ${plural(ocultas, "campaña con menos aportes no cabe", "campañas con menos aportes no caben")} en esta vista. Elige una temática para consultar sus aportes.`,
    recorteDePuntos: (ocultos: number) => `+${n(ocultos)}`,
    recorteAlAcercarse: (ocultas: number) =>
      `${n(ocultas)} ${plural(ocultas, "campaña con menos aportes no cabe", "campañas con menos aportes no caben")} en esta vista. Puedes consultar sus aportes en el listado de la temática.`,

    // Panel de inspección
    recientesTipo: "Tu actividad",
    recientesTitulo: "Explora tus aportes",
    recientesResumen: "Elige una temática para acercarte a sus subtemáticas y campañas, o un punto para ver ese aporte.",
    recientesResumenTelefono: "Elige una temática para ver sus subtemáticas y campañas.",
    volverARecientes: "Volver al mapa",
    volverA: (nombre: string) => `Volver a ${nombre}`,

    tematicaTipo: "Temática",
    tematicaResumen: (campanas: number) =>
      `Participas en ${n(campanas)} ${plural(campanas, "campaña", "campañas")} de esta temática.`,
    tematicaListaTitulo: "Campañas",
    campanaAportes: (aportes: number) => `${n(aportes)} ${plural(aportes, "aporte", "aportes")}`,

    campanaTipo: (tematica: string) => `Campaña de ${tematica}`,
    metaColectiva: (todos: number, meta: number, tuyos: number) =>
      `${n(todos)} de ${n(meta)} aportes aprobados entre todas las personas que participan. ${n(tuyos)} ${plural(tuyos, "es tuyo", "son tuyos")}.`,
    sinMeta: (todos: number, tuyos: number) =>
      `${n(todos)} ${plural(todos, "aporte aprobado", "aportes aprobados")} entre todas las personas que participan. ${n(tuyos)} ${plural(tuyos, "es tuyo", "son tuyos")}.`,
    barraAria: (meta: number, todos: number, tuyos: number) => `Meta ${n(meta)}, aprobados ${n(todos)}, tuyos ${n(tuyos)}`,
    barraNota: "Verde oscuro: tu parte. Verde claro: el resto de la comunidad.",
    cuotaCompleta: (bono: number) => `Completaste la meta de aportes de esta campaña: ganaste ${n(bono)} EXP extra.`,
    cuotaAvance: (tuyos: number, cuota: number) => `Tu meta de aportes: ${n(Math.min(tuyos, cuota))} de ${n(cuota)}.`,
    resultadosTitulo: "Aportes seleccionados",
    resultadosCuenta: (cuantos: number) => `${n(cuantos)} ${plural(cuantos, "aporte", "aportes")}`,

    aporteTipo: (tipo: string, campana: string) => `${tipo} en ${campana}`,
    aporteSinDescripcion: "Aporte sin descripción",
    aporteCalificacion: "Calificación",
    aporteExp: "EXP",
    aporteEstado: "Estado",
    aporteTipoDeDato: "Tipo",
    aporteEnviado: "Enviado",
    aporteCampana: "Campaña",
    aporteCalculo: "Cálculo",
    calculoPendiente: "Sabrás cuánta EXP te da cuando lo acepten.",
    calculo: (base: number, calidad: string, factor: string | null, exp: number, motivoFactor: string) =>
      `${n(base)} EXP del tipo × ${calidad} por la calificación${factor ? ` × ${factor} de extra ${motivoFactor}` : ""} = ${n(exp)} EXP`,
    motivoDelFactor: (potenciador: boolean) => (potenciador ? "(potenciador)" : ""),
    notaPendiente: "Todavía lo están revisando.",
    notaRechazado: "Este aporte no fue aceptado, así que no recibe estrellas ni EXP.",
    verDetalle: "Ver el detalle del aporte",

    filtroTipo: "Filtro",
    filtroTitulo: (nombre: string, cuantos: number) => (cuantos === 1 ? `Tu aporte ${nombre}` : `Tus aportes ${nombre}`),
    filtroResumen: (aportes: number, campanas: number) =>
      `${n(aportes)} ${plural(aportes, "aporte", "aportes")} en ${n(campanas)} ${plural(campanas, "campaña", "campañas")}. Consulta el listado debajo del mapa.`,
    filtroSinCoincidencias: "Ningún aporte coincide con este filtro todavía.",
    /** Cómo se nombra cada filtro dentro de una frase («Tus aportes Sobresalientes o superiores»). */
    filtroEnFrase: {
      excepcionales: "Excepcionales",
      altos: "Sobresalientes o superiores",
      enRevision: "en revisión",
    },

    telefonoCampanasTitulo: "Tus campañas",
    telefonoTematicasTitulo: "Tus temáticas",

    // Acercamiento por temática (2026-11-13)
    acercarseA: (tematica: string) => `Acercarse a ${tematica}`,
    migaGeneral: "Todas tus temáticas",
    migaVolver: "Todas las temáticas",
    migasEtiqueta: "Dónde estás en el mapa",
    escapeAyuda: "Con la tecla Escape vuelves un paso atrás.",
    regresoDesdeNodos: "Para regresar, pulsa el nodo padre marcado con ←. También puedes usar Escape.",
    detalleDelPunto: "Detalle del aporte seleccionado",
    todasLasSubtematicas: "Todas las subtemáticas",
    todasLasCampanas: "Todas las campañas",
    subtematicaOtras: "Otras",
    subtematicaSin: "Sin subtemática",
    subtematicaAria: (nombre: string) => `Subtemática ${nombre}`,
    tematicaResumenAcercada: (campanas: number, subtematicas: number, aceptados: number, enRevision: number) =>
      `${n(campanas)} ${plural(campanas, "campaña", "campañas")} en ${n(subtematicas)} ${plural(subtematicas, "subtemática", "subtemáticas")}. ` +
      `${n(aceptados)} ${plural(aceptados, "aporte aceptado", "aportes aceptados")}` +
      (enRevision > 0 ? ` y ${n(enRevision)} en revisión.` : "."),
    subtematicasTitulo: "Subtemáticas",
    subtematicaTipo: (tematica: string) => `Subtemática de ${tematica}`,
    subtematicaResumen: (campanas: number) => `${n(campanas)} ${plural(campanas, "campaña tuya", "campañas tuyas")}.`,
    otrasAgrupa: (nombres: string[]) => `Agrupa: ${nombres.join(", ")}.`,
    campanasDeSubtematica: (campanas: number) => `${n(campanas)} ${plural(campanas, "campaña", "campañas")}`,
    tambienEn: "También en",
    tambienEnConLinea: (nombres: string[]) => `La línea punteada del mapa la une con ${nombres.join(", ")}.`,
    tambienEnSinLinea: "Ninguna otra de tus campañas está ahí, así que no tiene nodo en el mapa.",
    campanaTipoConSubtematica: (subtematica: string) => `Campaña · ${subtematica}`,

    estados: {
      aceptado: "Aceptado",
      pendiente: "En revisión",
      rechazado: "Rechazado",
    },
  },
  /** Ícono de EXP con su recuadro, en el detalle de una campaña (sustituye a «N XP por aporte aprobado»). */
  expPorAporte: {
    etiqueta: "EXP",
    abrir: "Ver cuánta EXP da cada aporte en esta campaña",
    titulo: "EXP que puedes ganar en esta campaña",
    rango: (minimo: number, maximo: number) => (minimo === maximo ? `${n(minimo)} EXP` : `${n(minimo)} a ${n(maximo)} EXP`),
    nota: "Por cada aporte aceptado con cuenta. La cantidad depende del tipo y de la calificación; los rangos no incluyen bonificaciones.",
    notaPotenciador: (bonificacion: number) => `Con un potenciador activo ganas ${n(Math.round(bonificacion * 100))} % más.`,
    cargando: "Cargando…",
    error: "No pudimos consultar los rangos de EXP. Intenta de nuevo en un momento.",
  },
  /** Resumen de tu cuota en Mis aportes de una campaña. */
  cuotaDeCampana: {
    aceptados: (exp: number) => `aceptados · ${n(exp)} EXP`,
  },
  /** Distintivo de rango en Mi cuenta (A6). */
  cuenta: {
    rango: (numero: number, nombre: string) => `Rango ${n(numero)} · ${nombre}`,
    rangoAria: (numero: number, nombre: string) => `Rango ${n(numero)}, ${nombre}. Ver tus rangos`,
  },
  /**
   * Textos por enfoque (RF-GAM-119): solo estos cuatro momentos cambian con el enfoque. Lo que no esté aquí, o un enfoque
   * sin entrada, usa el texto común (deEnfoque). Ninguna variante nombra un tipo de aporte: alguien con DataTracker
   * también puede enviar textos.
   */
  porEnfoque: {
    tracker: {
      rango: "Tu lente ya ve lo que otros pasan por alto.",
      logroSube: "¡Tu lente encontró algo nuevo!",
      rachaCrece: "Hoy también saliste a mirar: tu racha sigue encendida.",
    },
    collector: {
      rango: "Tu bitácora suma otra página importante.",
      logroSube: "¡Tu bitácora ganó una página!",
      rachaCrece: "Hoy también escribiste en tu bitácora: tu racha sigue encendida.",
    },
    explorer: {
      rango: "Tu mapa tiene un territorio nuevo.",
      logroSube: "¡Tu mapa se hizo más grande!",
      rachaCrece: "Hoy también abriste camino: tu racha sigue encendida.",
    },
  } as Record<string, Partial<Record<"rango" | "logroSube" | "rachaCrece", string>>>,
  /** Filtro por enfoque en Líderes, categoría Rango (decisión del 26 nov). */
  /** Aportes destacados de cada campaña (RF-GAM-110 rehecho; lienzo «13. Aportes destacados», 2026-12-06). */
  destacados: {
    titulo: "Aportes destacados",
    subtitulo: "Los mejor calificados de esta campaña",
    estrellas: (calificacion: number) => `${n(calificacion)} de 5 estrellas`,
    preferencia: {
      interruptor: "Mostrar mis aportes destacados en las campañas",
      encendida: (nombre: string) =>
        `Cuando un aporte tuyo esté entre los mejor calificados, sale en la campaña con tu nombre (${nombre}).`,
      apagada: "Tus aportes no salen como destacados en ninguna campaña.",
      error: "No pudimos guardar el cambio. Inténtalo de nuevo.",
    },
  },
  lideres: {
    enfoque: "Enfoque",
    todos: "Todos",
    porEnfoque: (nombre: string) => `Quienes más alto han llegado con ${nombre}.`,
    vacioPorEnfoque: (nombre: string) => `Todavía nadie con ${nombre} ha subido de rango.`,
    /** Aparecer u ocultarse (RF-GAM-95), en la ventana de Preferencias de Mi cuenta. */
    visibilidad: {
      interruptor: "Aparecer en la clasificación",
      encendida: ENFOQUE_ACTIVO
        ? "Apareces con tu nombre y la inicial de tu apellido, tu rango y tu enfoque, también en la página principal."
        : "Apareces con tu nombre y la inicial de tu apellido y tu rango, también en la página principal.",
      apagada: "No apareces en ninguna tabla de líderes. Tu progreso, tus rangos y tus medallas siguen igual.",
      error: "No pudimos guardar el cambio. Inténtalo de nuevo.",
    },
    enElPodio: "Estás en el podio",
    tuLugar: (lugar: number, total: number) => `Estás en el lugar ${n(lugar)} de ${n(total)}.`,
    sinLugar: "Todavía no apareces en esta tabla.",
    irATuPosicion: "Ir a tu posición",
    verDesdeElPrimero: "Ver desde el 1.º",
    saltados: (cuantas: number) => `${n(cuantas)} ${cuantas === 1 ? "persona" : "personas"} más`,
    ocultoAviso: "No apareces en esta tabla porque elegiste ocultarte.",
    ocultoEnlace: "Cambiarlo en Preferencias",
  },
  /** Enfoque (RF-GAM-115, 116): último paso del registro, ventana para cuentas sin enfoque y Mi cuenta. */
  enfoque: {
    paso: "Paso 5 de 5 · Tu enfoque",
    pregunta: "¿Cómo te gusta aportar?",
    elige: "Elige el que más se parezca a ti. Podrás cambiarlo después en Mi cuenta.",
    noEsEspecialidad: "No es tu especialidad.",
    diferencia: "Tu especialidad es a qué te dedicas o qué estudias; tu enfoque es cómo te gusta aportar en DataForGood.",
    queCambia: "Cambia el estilo de tu avatar y te da una medalla propia. No cambia la EXP que ganas ni las campañas en las que puedes aportar.",
    finalizar: "Finalizar y explorar campañas",
    finalizarCorto: "Finalizar",
    guardando: "Guardando…",
    ventana: {
      antetitulo: "Algo nuevo en DataForGood",
      titulo: "Elige tu enfoque",
      guardar: "Guardar mi enfoque",
    },
    cuenta: {
      antetitulo: "Gamificación",
      titulo: "Tu enfoque",
      cambiar: "Cambiar enfoque",
      sinEnfoque: "Aún no eliges tu enfoque.",
      elegir: "Elegir enfoque",
      podrasCambiarlo: (fecha: string) => `Podrás cambiarlo de nuevo el ${fecha}.`,
    },
    cambio: {
      titulo: "Cambiar tu enfoque",
      actual: "Tu enfoque actual",
      aviso: (nombre: string, dias: number) =>
        `Tu avatar tomará el estilo de ${nombre}. Lo que ya ganaste se queda igual. Después podrás cambiarlo otra vez en ${n(dias)} ${plural(dias, "día", "días")}.`,
      eligeOtro: "Elige un enfoque distinto al actual.",
      boton: (nombre: string) => `Cambiar a ${nombre}`,
      cancelar: "Cancelar",
      listo: (nombre: string) => `Listo: ahora tu enfoque es ${nombre}.`,
    },
    errores: {
      cargar: "No pudimos cargar los enfoques.",
      guardar: "No pudimos guardar tu enfoque. Revisa tu conexión e inténtalo de nuevo.",
      espera: (fecha: string) => `Cambiaste tu enfoque hace poco. Podrás cambiarlo de nuevo el ${fecha}.`,
      noDisponible: "Ese enfoque ya no se puede elegir. Elige otro.",
      reintentar: "Intentar de nuevo",
    },
  },
  /** Lo que se pierde al eliminar la cuenta (A6). */
  baja: {
    sePierde: (rango: number, nombre: string, exp: number, medallas: number) =>
      `Al borrarse la cuenta se pierden tu rango ${n(rango)} (${nombre}), tus ${n(exp)} EXP` +
      (medallas > 0 ? `, tus ${n(medallas)} ${plural(medallas, "medalla", "medallas")}` : "") +
      " y todo tu progreso; no se pueden recuperar.",
    filaEtiqueta: "Rango y experiencia",
    filaValor: (rango: number, exp: number) => `Rango ${n(rango)} y ${n(exp)} EXP se pierden`,
  },
  /** Pestaña Historial de EXP de Mi progreso (2026-11-14; lienzo aprobado el mismo día). */
  historialDeExp: {
    titulo: "Historial de EXP",
    total: "EXP acumulada",
    /** Nombres cortos para la línea de la franja: «Aportes +118 · Misiones +25 · Bonos 0». */
    desgloseCorto: { aportes: "Aportes", misiones: "Retos", bonos: "Bonos", descuentos: "Descuentos", ajustes: "Ajustes" },
    movimientos: "Movimientos",
    filtrosEtiqueta: "Filtrar movimientos",
    filtros: { todos: "Todos", aporte: "Aportes", mision: "Retos", bono: "Bonos", descuento: "Descuentos" },
    enCamino: (cuantos: number) =>
      `${n(cuantos)} ${plural(cuantos, "aporte aceptado", "aportes aceptados")} con EXP en camino.`,
    enCaminoDetalle: "Aparecerá aquí en uno o dos minutos.",

    tipos: {
      aporte: "Aporte aceptado",
      mision: "Reto",
      bono: "Bono por meta de campaña",
      descuento: "Descuento por reporte",
      ajuste: "Ajuste de EXP",
    },
    periodicidad: (periodicidad: string) =>
      periodicidad === "diaria"
        ? "Reto diario"
        : periodicidad === "semanal"
          ? "Reto semanal"
          : periodicidad === "inicio"
            ? "Reto de tu primera semana"
            : "Reto",
    /** «Foto · Muy bueno»; las estrellas van como ícono al lado (CalificacionConNombre). */
    tituloAporte: (tipo: string | null, nombre: string) => `${tipo ? `${tipo} · ` : ""}${nombre}`,
    tituloAporteSinDatos: "Aporte aceptado",
    tituloBono: (cuota: number) => `Completaste la meta de ${n(cuota)} ${plural(cuota, "aporte", "aportes")}`,
    tituloBonoSinDatos: "Completaste la meta de aportes de una campaña",
    tituloDescuento: "Se descontó un aporte reportado",
    tituloAjuste: "Ajuste de EXP",
    campanaBorrada: "Campaña que ya no existe",
    hoy: "Hoy",
    ayer: "Ayer",
    expAria: (exp: number) => (exp < 0 ? `Se descontaron ${n(-exp)} EXP` : `Ganaste ${n(exp)} EXP`),
    totalDelDiaAria: (exp: number) => `Total del día: ${exp < 0 ? "menos " : ""}${n(Math.abs(exp))} EXP`,

    detalle: {
      calculo: "Cálculo",
      factor: "Extra",
      enviado: "Enviado",
      recompensa: "Recompensa",
      periodo: "Válida",
      limites: "Límites",
      motivo: "Motivo",
      devuelve: "Se descuentan",
    },
    /** «20 EXP por ser foto × 1.75 por ser Sobresaliente × 1.5 de extra = 53 EXP» (sin el paso del redondeo). */
    calculoAporte: (base: number, tipo: string | null, multCalidad: number, nivel: string | null, factor: number, exp: number) =>
      `${n(base)} EXP ${tipo ? `por ser ${tipo.toLowerCase()}` : "del tipo"} × ${d(multCalidad)} ${nivel ? `por ser ${nivel}` : "por la calificación"}` +
      (factor !== 1 ? ` × ${d(factor)} de extra` : "") +
      ` = ${n(exp)} EXP`,
    factorAporte: (potenciador: number, multCampana: number, bienvenida = 0) =>
      [
        potenciador > 0 ? `${pct(potenciador)} más, porque enviaste con un potenciador activo` : null,
        bienvenida > 0 ? `${pct(bienvenida)} más de tu semana de bienvenida` : null,
        multCampana !== 1 ? `${d(multCampana - 1)} del multiplicador de la campaña` : null,
      ]
        .filter(Boolean)
        .join(" y "),
    calculoBono: (porcentaje: number, referencia: number, sinLimites: number, exp: number) =>
      `${n(porcentaje)} % de los ${n(referencia)} EXP que te dieron esos aportes = ` +
      (sinLimites === exp ? `${n(exp)} EXP` : `${n(sinLimites)}, ajustado a ${n(exp)} EXP`),
    limitesBono: (minimo: number, maximo: number) => `Entre ${n(minimo)} y ${n(maximo)} EXP`,
    notaBono: () => "Se cuenta sin el extra de los potenciadores y se da una sola vez por campaña.",
    recompensaMision: (exp: number) => `${n(exp)} EXP del reto`,
    notaMision: "Suma a tu EXP, pero no cuenta como aporte.",
    motivoDescuento: (tipo: string | null, aceptadoEl: string | null) =>
      `Un reporte rechazó ${tipo ? `tu aporte de ${tipo.toLowerCase()}` : "un aporte tuyo"}` +
      (aceptadoEl ? ` que se aceptó el ${aceptadoEl}.` : "."),
    devuelve: (exp: number) => `Los ${n(exp)} EXP que sumó ese aporte`,
    marcaDescontado: (fecha: string) => `Descontado el ${fecha}`,
    notaDescontado: (fecha: string) => `Un reporte descontó esta EXP el ${fecha}. Este movimiento se conserva tal como fue.`,
    verAporte: "Ver el aporte",
    verOriginal: "Ver el movimiento original",
    verDescuento: "Ver el descuento",

    cargando: "Cargando movimientos…",
    primerMovimiento: "Este es tu primer movimiento de EXP.",
    paginacionEtiqueta: "Páginas de movimientos",
    rangoDePagina: (desde: number, hasta: number, total: number) =>
      `${n(desde)}–${n(hasta)} de ${n(total)} ${plural(total, "movimiento", "movimientos")}`,
    vacioFiltro: "Todavía no tienes movimientos de este tipo.",
    /** Filtros de la lista (2026-12-17, pedido del Dr.: más opciones; lienzo «EXP: más opciones de filtro», opción A). */
    mas: {
      periodo: "Periodo",
      campana: "Campaña",
      todasLasCampanas: "Todas las campañas",
      orden: "Ordenar por",
      soloAportes: "Solo aportes:",
      soloAportesEtiqueta: "Filtros de aportes",
      altos: "Sobresaliente o más",
      excepcional: "Excepcional",
      potenciador: "Con potenciador",
      tipoDeDatoEtiqueta: "Tipo de dato",
      desde: "Desde",
      hasta: "Hasta",
      aplicar: "Aplicar",
      quitar: "Quitar filtros",
      abrir: "Más filtros",
      resumen: (cuantos: number, exp: number) =>
        `${n(cuantos)} ${plural(cuantos, "movimiento", "movimientos")} · ${exp < 0 ? "−" : "+"}${n(Math.abs(exp))} EXP con estos filtros`,
      vacio: "No hay movimientos con estos filtros.",
    },
    errorPagina: "No se pudieron cargar los movimientos.",
    reintentar: "Intentar de nuevo",

    vacioTitulo: "Aquí verás cada EXP que ganes",
    vacioTexto:
      "Tu primer aporte aceptado te da EXP. Los retos y los bonos por meta de campaña también aparecerán aquí.",
    vacioCta: "Explorar campañas",
    error: "Todavía no podemos mostrar tu historial de EXP. Intenta de nuevo en unos minutos.",
    cargandoPagina: "Cargando tu historial de EXP…",

    comoTitulo: "Cómo se calcula",
    comoEtiqueta: "Cómo se calcula tu EXP",
    comoTambien: "Además",
    comoEjemploPie: "Sin potenciador ni otras bonificaciones.",
    comoFormula: "Tu EXP = EXP del tipo de aporte × extra por estrellas × extra del potenciador",
    comoRedondeo: ", sin decimales.",
    comoBase: (base: number) => `${n(base)} EXP`,
    comoTiposEtiqueta: "EXP por tipo de aporte",
    comoCalificacionesEtiqueta: "Extra por estrellas",
    comoMultiplicador: (multiplicador: number) => `×${d(multiplicador)}`,
    comoPotenciador: (bonificacion: number) => `Si envías con un potenciador activo, ganas ${pct(bonificacion)} más.`,
    comoBienvenida: (bonificacion: number, dias: number) =>
      `En tus primeros ${n(dias)} días ganas ${pct(bonificacion)} más. Si además tienes un potenciador, se suman.`,
    comoBono: (porcentaje: number, cuotaMinima: number, minimo: number, maximo: number) =>
      `Si completas la meta de aportes de una campaña, recibes ${n(porcentaje)} % de la EXP de esos aportes, entre ${n(minimo)} y ${n(maximo)} EXP. Solo en campañas con meta de ${n(cuotaMinima)} aportes o más.`,
    comoMisiones: "Cada reto da una cantidad fija de EXP.",
    comoDescuento: "Si un reporte rechaza un aporte que ya estaba aceptado, se descuenta la EXP que te dio.",
    comoPie: "Si estos valores cambian, la EXP que ya ganaste se queda igual.",
  },
  /**
   * Pestaña «Medallas» de Mi progreso (vuelve a «Medallas» el 2026-12-05, a pedido del Dr.). Cada medalla dice su siguiente
   * meta como una acción y anima cuando falta poco.
   */
  medallas: {
    titulo: "Medallas",
    introNueva: "Tu primer aporte aceptado ya avanza varios a la vez.",
    /** Franja con la que abre la pestaña (2026-12-03; lienzo «5. Criterio común»). */
    franja: {
      etiqueta: (total: number) => `de ${n(total)} medallas`,
      niveles: (conseguidos: number, total: number) => `${n(conseguidos)} de ${n(total)} niveles conseguidos`,
      comoFunciona: "Cómo suben de nivel",
    },
    deTotal: (total: number) => ` de ${n(total)}`,
    cerca: "Más cerca de subir",
    /** Tablero por categoría (2026-12-17, pedido del Dr.; lienzo «Medallas: tablero por categoría», opción A). */
    tablero: {
      titulo: "Por categoría",
      conseguidas: (total: number) => `de ${n(total)} conseguidas`,
      ver: "Ver",
      verAria: (grupo: string) => `Ver las medallas de ${grupo}`,
      aria: (grupo: string, con: number, total: number) => `${grupo}: ${n(con)} de ${n(total)} medallas conseguidas`,
    },
    /** «Faltan 2 aportes aceptados para Brote»; sin unidad conocida, «Faltan 2 para Brote». */
    faltanPara: (faltan: number, nivel: string, unidad = "") =>
      `${plural(faltan, "Falta", "Faltan")} ${n(faltan)}${unidad ? ` ${unidad}` : ""} para ${/^nivel \d+$/i.test(nivel.trim()) ? nivel.trim().toLowerCase() : nivel}`,
    grupos: { aportes: "Aportes", calidad: "Calidad", constancia: "Constancia", campanas: "Campañas y causas", rol: "Tu papel en la comunidad" } as Record<string, string>,
    resumenDeGrupo: (con: number, total: number) => `${n(con)} de ${n(total)} conseguidas`,

    sinNivel: "Por conseguir",
    /** Etiqueta de las medallas secretas ya ganadas (2026-12-05, Primeros Pasos). */
    secreta: "Secreta",
    /** Esquina superior izquierda de cada tarjeta (2026-11-30). */
    nivelCorto: (nivel: number) => `Nivel ${n(nivel)}`,
    /** «Arbusto · nivel 3 de 5»; si el nivel no tiene nombre propio («Nivel 3»), solo «Nivel 3 de 5». */
    nivelDe: (nombre: string, nivel: number, total: number) =>
      /^nivel \d+$/i.test(nombre.trim()) ? `Nivel ${n(nivel)} de ${n(total)}` : `${nombre} · nivel ${n(nivel)} de ${n(total)}`,
    nivelMaximo: (nombre: string) => `Nivel máximo · ${nombre}`,
    para: (nivel: string) => `Para ${nivel}`,
    /** Etiqueta del siguiente nivel en la tarjeta: anima cuando falta poco. */
    paraConAnimo: (nivel: string, faltan: number, porcentaje: number) =>
      faltan === 1 ? `¡Solo falta 1 para ${nivel}!` : porcentaje >= 75 ? `¡Ya casi llegas a ${nivel}!` : `Para ${nivel}`,
    /** La siguiente meta como acción: «Logra 15 aportes aceptados». */
    meta: (mide: string | null, valor: number, unidad: string): string => {
      const f = mide ? META_DE_LOGRO[mide] : undefined;
      return f ? f(valor) : `${n(valor)} ${unidad}`.trim();
    },
    /** Lo que se logró al subir de nivel, para el aviso: «llegaste a 15 aportes aceptados». */
    hecho: (valor: number, unidad: string) => (unidad ? `llegaste a ${n(valor)} ${unidad}` : ""),
    completa: "Conseguiste todos sus niveles",
    avance: (valor: number, meta: number) => `${n(valor)} de ${n(meta)}`,
    tarjetaAria: (nombre: string, estado: string, siguiente: string, avance: string) =>
      `${nombre}, ${estado}. ${siguiente}: ${avance}. Abre su ficha.`,

    fichaPosicion: (posicion: number, total: number) => `${n(posicion)} de ${n(total)}`,
    anterior: (nombre: string) => `Ver la medalla anterior: ${nombre}`,
    siguiente: (nombre: string) => `Ver la medalla siguiente: ${nombre}`,
    cerrar: "Cerrar",
    valorHoy: (unidad: string, faltan: number | null, nivel: string | null) =>
      `${unidad}.` +
      (faltan !== null && nivel
        ? ` ${faltan === 1 ? "¡Te falta solo 1" : `Te faltan ${n(faltan)}`} para ${nivel}${faltan === 1 ? "!" : "."}`
        : " Conseguiste todos sus niveles."),
    nivelesTitulo: "Niveles",
    umbral: (valor: number, unidad: string) => `${n(valor)} ${unidad}`,
    alcanzadoEl: (fecha: string) => `Conseguido el ${fecha}`,
    alcanzado: "Conseguido",
    porAlcanzar: "Por conseguir",
    notas: {
      aceptados_consecutivos:
        "Cuenta tu mejor serie de aportes aceptados sin un rechazo en medio. La cifra puede bajar si rechazan uno después.",
    } as Record<string, string>,
    /** Unidad de lo que mide cada medalla, en singular o plural (campo `mide` del catálogo); "" si no la conoce. */
    unidad: (mide: string | null, cantidad: number): string => {
      const u = mide ? UNIDADES_DE_MEDALLA[mide] : undefined;
      return u ? plural(cantidad, u[0], u[1]) : "";
    },

    error: "Todavía no podemos mostrar tus medallas. Intenta de nuevo en unos minutos.",
    cargando: "Cargando tus medallas…",
  },
  /** Misiones de inicio en /progreso/misiones (2026-11-18; SRS v1.4: RF-GAM-103). */
  /**
   * Semana de bienvenida (2026-12-05; RF-GAM-106; lienzo «9. Semana de bienvenida»): celebración única, tarjeta del
   * menú lateral y franja de Inicio en teléfono. Sin signos de exclamación (RNF-GAM-15).
   */
  bienvenida: {
    eyebrow: "Tu primera semana",
    titulo: (bonificacion: number, dias: number) => `Tus aportes valen ${pct(bonificacion)} más de EXP durante ${n(dias)} días`,
    /** «el domingo 13 a las 18:20», en hora de Tepic. */
    fin: (iso: string) => {
      const f = new Date(iso);
      const dia = f.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", timeZone: "America/Mazatlan" });
      const hora = f.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Mazatlan" });
      return `el ${dia} a las ${hora}`;
    },
    texto: (fin: string) => `Cuenta todo lo que envíes hasta ${fin}. Si además tienes un potenciador, se suman.`,
    misionesTitulo: "Retos de tu primera semana",
    explorar: "Explorar campañas",
    verMisiones: "Ver mis retos",
    menuTitulo: "Semana de bienvenida",
    suma: (bonificacion: number) => `+${pct(bonificacion)} de EXP`,
    conPotenciador: (total: number) => `Con tu potenciador: +${pct(total)} de EXP`,
    diasAria: (dia: number, dias: number) => `Día ${n(dia)} de ${n(dias)} de tu semana de bienvenida`,
    franja: (bonificacion: number) => `Semana de bienvenida · +${pct(bonificacion)} de EXP`,
    franjaDetalle: (quedan: number, completadas: number, total: number) =>
      `${plural(quedan, "Queda", "Quedan")} ${n(quedan)} ${plural(quedan, "día", "días")}. ${n(completadas)} de ${n(total)} retos completados.`,
  },

  /** Guía de la primera semana (2026-12-05; lienzo «9. Semana de bienvenida», tableros D y E). */
  /** Chip de la barra superior con las celebraciones en espera (2026-12-06, lienzo «11. Celebraciones en espera»). */
  celebracionesEnEspera: {
    texto: (cantidad: number) => `${n(cantidad)} ${plural(cantidad, "celebración", "celebraciones")}`,
    /** «Tus celebraciones te esperan: racha y Reto del día. Púlsalo para verlas.» */
    etiqueta: (nombres: string[]) => {
      const lista = nombres.length <= 1 ? nombres.join("") : `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
      return `Tus celebraciones te esperan${lista ? `: ${lista}` : ""}. Púlsalo para verlas.`;
    },
  },
  /** Resumen en «Aporte enviado» (RF-GAM-105; lienzo «10. Tarjeta al enviar», versión D, 2026-12-06). */
  resumenDelEnvio: {
    siLoAceptan: "Si lo aceptan",
    exp: (minimo: number, maximo: number) => `${n(minimo)} a ${n(maximo)} EXP`,
    /** Teléfono: «Si lo aceptan ganas de 30 a 60 EXP (incluye…)». */
    ganasDe: "Si lo aceptan ganas de",
    bono: (origen: "potenciador" | "bienvenida" | "ambos", bonificacion: number) =>
      origen === "ambos"
        ? `Incluye +${pct(bonificacion)} de tu potenciador y bienvenida`
        : origen === "potenciador"
          ? `Incluye +${pct(bonificacion)} de tu potenciador`
          : `Incluye +${pct(bonificacion)} de bienvenida`,
    racha: (dia: number, crecio: boolean) => (crecio ? `Día ${n(dia)} de tu racha.` : "Ya contaste hoy en tu racha."),
    reto: "Completaste 3 retos diarios: elige tu recompensa.",
    mision: (nombre: string) => `Completaste «${nombre}».`,
  },
  guia: {
    porQue: {
      i_guarda_campana: "Las campañas que guardas quedan a mano en Explorar, en Favoritas.",
      i_inscripcion: "Elige una campaña para aportar en ella.",
      i_primer_aporte: "Tu primer aporte te sube al rango 2, sin esperar la revisión.",
      i_primer_aceptado: "Quien revisa le pone de 1 a 5 estrellas: más estrellas, más EXP.",
      i_dos_dias: "Aportar en días distintos enciende tu racha.",
    } as Record<string, string>,
    paraTi: "Ver campañas para ti",
    explorar: "Explorar campañas",
    verCampana: (nombre: string) => `Ver «${nombre}»`,
    aportarA: (nombre: string) => `Aportar a «${nombre}»`,
    aportar: "Aportar",
    misAportes: "Ver mis aportes",
    racha: "Ver mi racha",
    resumen: (completadas: number, total: number, exp: number, expTotal: number) =>
      `${n(completadas)} de ${n(total)} pasos · ${n(exp)} de ${n(expTotal)} EXP`,
    paso: (numero: number, total: number) => `Paso ${n(numero)} de ${n(total)}`,
    pasoCorto: (numero: number) => `Paso ${n(numero)}`,
    completada: "Completado",
    avance: (progreso: number, objetivo: number) => `${n(progreso)} de ${n(objetivo)}`,
    completaTitulo: "Completaste tu primera semana",
    completaDetalle: (total: number, exp: number) => `${n(total)} de ${n(total)} pasos · ${n(exp)} EXP`,
    completaBono: (bonificacion: number, fin: string) => `Tus aportes valen +${pct(bonificacion)} hasta ${fin}.`,
    medallaAlt: "Medalla Primeros Pasos",
  },

  misionesDeInicio: {
    titulo: "Tu primera semana",
    plazo: "Desaparecen en",
    filtro: "Primera semana",
    nombreDelPeriodo: "Primera semana",
    comoCuentan: "Tus primeros 7 días tienes retos extra. Los que no completes desaparecen al terminar la semana.",
  },

  /**
   * Tarjetas de misión (2026-11-19; SRS v1.4: RF-GAM-43, 122; lienzo aprobado el mismo día): cuándo cuenta, la etiqueta
   * de las difíciles y la recompensa.
   */
  /** Botones de la paginación numerada (components/gamificacion/Paginacion.tsx). */
  paginacion: {
    paginaAnterior: "Página anterior",
    paginaSiguiente: "Página siguiente",
    irAPagina: (pagina: number) => `Página ${n(pagina)}`,
  },
  misiones: {
    /** Franja de los retos semanales con el dragón (2026-12-17). */
    dragonVuela: "el dragón vuela contigo",
    titulo: "Retos",
    intro: "Retos que cambian cada día y cada semana. Cada uno que completas te da EXP y te acerca al siguiente rango.",
    completadas: (total: number) => `${plural(total, "reto completado", "retos completados")} en total`,
    metaDelRango: (rango: number, meta: number, faltan: number) =>
      faltan <= 0
        ? `Ya tienes los retos para completar tu rango ${n(rango)}.`
        : `Completar tu rango ${n(rango)} pide ${n(meta)}: ${faltan === 1 ? "te falta 1" : `te faltan ${n(faltan)}`}.`,
    error: "Todavía no podemos mostrar tus retos. Intenta de nuevo en unos minutos.",
    diarias: "Diarias",
    /** «Retos semanales»: al completar los 3 se encuentra al dragón, que vuela con el avatar esa semana. */
    semanales: "Retos semanales",
    /** Ventana ⓘ del reto semanal (2026-12-15): cuándo cambian las misiones y qué da completarlas. */
    ayudaDelRetoSemanal: {
      titulo: "Retos semanales",
      cuando: "Los retos semanales cambian cada lunes a medianoche.",
      premioTitulo: "Qué ganas al completar los 3",
      premio: "Encuentras al dragón y vuela con tu avatar hasta el domingo.",
      ejemplo: "Ejemplo",
      alt: "Dragón, la mascota de los retos semanales",
      pie: "Cada lunes el dragón se escapa a buscar nuevos retos. Complétalos otra vez y lo vuelves a encontrar.",
      exp: "Cada reto sigue dando su EXP, completes o no los 3.",
    },
    /** Fechas en que vale el grupo de misiones. */
    vigencia: (fechas: string) => `Válidas: ${fechas}`,
    comoCuentanTitulo: "Cómo cuentan",
    /** Botón de la franja que abre «Cómo cuentan» (2026-12-03: sustituye al recuadro azul cielo). */
    comoCuentanEtiqueta: "Cómo cuentan los retos",
    completada: "Completado",
    /** Retos semanales y sorpresa (2026-12-16: se llaman «retos»). */
    completado: "Completado",
    /** Para lector de pantalla junto a «2/3». */
    avance: (progreso: number, objetivo: number) => `${n(progreso)} de ${n(objetivo)}`,
    historialTitulo: "Retos completados",
    completadaEl: (fecha: string) => `completado el ${fecha}`,
    cuenta: {
      envio: "Cuenta al enviar",
      aceptacion: "Cuenta cuando lo aceptan",
    },
    /** «+20 EXP» o «1 protector». */
    recompensa: (texto: string) => (texto.endsWith("EXP") ? `+${texto}` : texto),
    recibiste: (texto: string) => `Recibiste ${texto.endsWith("EXP") ? `+${texto}` : texto}`,
    /** Notificación al completarla: «recibiste 20 EXP», «ganaste 1 protector». */
    ganaste: (texto: string) => (texto.endsWith("EXP") ? `recibiste ${texto}` : `ganaste ${texto}`),
    comoCuentan: [
      "«Cuenta al enviar»: avanza en cuanto envías el aporte.",
      "«Cuenta cuando lo aceptan»: avanza cuando lo aceptan, aunque sea días después, y cuenta para el día en que lo enviaste.",
      "Retos semanales: si completas los 3 retos de la semana, encuentras al dragón y vuela con tu avatar hasta el domingo. El lunes se escapa; completa los de la nueva semana para encontrarlo otra vez. Sigues recibiendo la EXP de cada reto.",
      "Algunas semanas sale un reto sorpresa: en lugar de EXP, te da un objeto para tu avatar. La tarjeta no dice cuál; lo descubres al completarlo.",
    ] as readonly string[],
    /** Misión sorpresa (2026-12-04; lienzo «4. Misiones»): el objeto nunca se nombra antes de ganarlo (RNF-GAM-14). */
    sorpresa: {
      etiqueta: "Reto sorpresa",
      pistaDelObjeto: "Pista del objeto",
      /** Chip de la tarjeta: lo que queda de la semana. */
      quedan: (tiempo: string) => `Quedan ${tiempo}`,
      /** Dónde irá en el avatar, sin decir cuál es. */
      lugar: {
        cabeza: "Para la cabeza de tu avatar",
        cuello: "Para el cuello de tu avatar",
        espalda: "Para la espalda de tu avatar",
        mano: "Para la mano de tu avatar",
        compania: "Una compañía para tu avatar",
      } as Record<string, string>,
      faltaUno: "Te falta 1 para descubrirla.",
      /** Ya completada (con su objeto a la vista). */
      descubriste: (quien: string) => `Descubriste ${quien}`,
      verEnAvatar: "Ver en mi avatar",
      vencida: "La sorpresa se fue sin abrir",
      vencidaDetalle: (nombre: string, progreso: number, objetivo: number) => `${nombre} · ${n(progreso)}/${n(objetivo)}. Puede volver otra semana.`,
      filtro: "Retos sorpresa",
      /** Notificaciones. */
      avisoTitulo: "Reto sorpresa",
      aviso: "Esta semana tienes un reto sorpresa.",
      completadaTitulo: "Reto sorpresa completado",
      completada: (quien: string) => `Descubriste ${quien}. Ya está en tu avatar.`,
      /** Celebración al aparecer (2026-12-04). El título lleva el único signo de exclamación (RNF-GAM-15). */
      aparicion: {
        eyebrow: "Reto sorpresa",
        titulo: "¡Esta semana tienes una sorpresa!",
        texto: "Completa el reto para ganar un objeto para tu avatar.",
        ver: "Ver el reto",
        mastarde: "Más tarde",
      },
      /** Celebración al completarla. */
      celebracion: {
        eyebrow: "Reto sorpresa completado",
        titulo: (quien: string) => `¡Era yo, ${quien}!`,
        descubiertas: (lugar: string, tienes: number, total: number) => `${lugar} · ${n(tienes)} de ${n(total)} sorpresas descubiertas`,
        ponermelo: "Ponérmelo",
        mastarde: "Más tarde",
      },
    },
    historialPaginas: "Páginas del historial de retos",
    historialRango: (desde: number, hasta: number, total: number) =>
      `${n(desde)}–${n(hasta)} de ${n(total)} ${plural(total, "reto", "retos")}`,
  },

  /**
   * Protectores y potenciadores ganados en misiones (2026-11-19; lienzo de misiones aprobado el mismo día): la ventana
   * «ya tienes el máximo» y lo que dice la tarjeta de la misión según qué pasó con el objeto.
   */
  inventario: {
    nombre: (objeto: "protector" | "potenciador") => `1 ${objeto}`,
    completada: (mision: string) => `Reto completado: ${mision}`,
    /** El premio del Reto del día que no cupo usa la misma ventana (2026-12-04). */
    retoTerminado: "Retos diarios terminados",
    tituloLleno: (objeto: "protector" | "potenciador") => (objeto === "protector" ? "Ya tienes 3 protectores" : "Ya tienes 4 potenciadores"),
    tituloAmbos: "Tu inventario está lleno",
    tienes: (objeto: "protector" | "potenciador", protectores: number, activo: boolean, enEspera: number) =>
      objeto === "protector"
        ? `Tus protectores: ${n(protectores)} de 3`
        : `Tus potenciadores: ${activo ? "1 activo y " : ""}${n(enEspera)} en espera`,
    tienesAmbos: (protectores: number, potenciadores: number) => `${n(protectores)} protectores y ${n(potenciadores)} potenciadores`,
    noCabe: (objeto: "protector" | "potenciador", alternativa: "protector" | "potenciador") =>
      `Es lo máximo que puedes ${objeto === "protector" ? "guardar" : "tener"}, así que este ${objeto} no cabe. ¿Lo cambias por un ${alternativa}?`,
    noCabeAmbos: (objeto: "protector" | "potenciador") =>
      `Tienes el máximo de protectores y de potenciadores, así que este ${objeto} no cabe y se pierde. Cuando uses alguno, podrás guardar los que ganes después.`,
    explica: {
      protector: "Cuida tu racha un día que no envíes aportes. Puedes tener hasta 3.",
      potenciador: "Durante 15 minutos, tus aportes ganan 50 % más EXP. Si ya tienes uno activo, este espera su turno.",
    },
    nota: (objeto: "protector" | "potenciador") =>
      `Si eliges «No, gracias», pierdes el ${objeto}. Si cierras esta ventana, te volvemos a preguntar la próxima vez.`,
    cambiar: (alternativa: "protector" | "potenciador") => `Cambiar por un ${alternativa}`,
    noGracias: "No, gracias",
    entendido: "Entendido",
    perdidoTitulo: (objeto: "protector" | "potenciador") => (objeto === "protector" ? "Un protector no cupo" : "Un potenciador no cupo"),
    perdidoMensaje: (objeto: "protector" | "potenciador") =>
      `Tenías el máximo y el ${objeto} de tu reto se perdió. Lo que ya tenías sigue igual.`,
    /** Aviso cuando un protector cubre un día sin aportes (2026-11-20, RF-GAM-28, 61). */
    protectorUsadoTitulo: "Un protector cuidó tu racha",
    protectorUsadoMensaje: (dia: string, racha: number, quedan: number) =>
      `Cubrió el ${new Date(`${dia}T12:00:00Z`).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })} y tu racha sigue en ${n(racha)} ${racha === 1 ? "día" : "días"}. ${quedan === 0 ? "Ya no te quedan protectores." : `Te ${quedan === 1 ? "queda 1 protector" : `quedan ${n(quedan)} protectores`}.`}`,
    /** Fila de protectores en la racha de Inicio y en el calendario. */
    protectores: (cuantos: number, maximo: number) => `Protectores: ${n(cuantos)} de ${n(maximo)}`,
    /** Tarjeta de la misión completada, según qué pasó con su objeto. */
    /** Celebración del objeto que entró al inventario. */
    ganado: {
      eyebrow: "Recompensa de tu reto difícil",
      eyebrowAlVolver: "Mientras no estabas",
      titulo: (objeto: "protector" | "potenciador") => (objeto === "protector" ? "¡Ganaste un protector!" : "¡Ganaste un potenciador!"),
      enEspera: (cuantos: number, maximo: number) => `En espera: ${n(cuantos)} de ${n(maximo)}`,
      activo: "Ya está activo.",
      activoAlVolver: "Lo ganaste cuando aceptaron tu aporte y se activó al volver.",
      dondeVerlo: "Mientras dure, lo ves en el menú de la izquierda o, en el teléfono, en la burbuja.",
      espera: (reloj: string | null) =>
        reloj ? `Empieza solo cuando termine el que tienes activo (quedan ${reloj}).` : "Empieza solo cuando termine el que tienes activo.",
      usado: "Se activó y terminó mientras no estabas.",
      protectorSolo: "Se usa solo, sin que hagas nada, el día que no envíes aportes.",
    },
    tarjeta: {
      pendiente: (texto: string) => `${texto} · por decidir: tu inventario está lleno`,
      cambiada: (texto: string) => `Recibiste ${texto} a cambio`,
      perdida: (texto: string) => `${texto} · no cupo`,
    },
  },

  /** Potenciador en el menú lateral y en la burbuja de teléfono*/
  potenciadorFlotante: {
    titulo: "Potenciador activo",
    suma: (bonificacion: number) => `${pct(bonificacion)} más EXP en lo que envías ahora.`,
    enEspera: (cuantos: number) => (cuantos === 1 ? "1 más en espera." : `${n(cuantos)} más en espera.`),
    reloj: (segundos: number) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`,
    quedan: (segundos: number) => {
      const min = Math.floor(segundos / 60);
      const seg = segundos % 60;
      return `Quedan ${n(min)} ${min === 1 ? "minuto" : "minutos"} y ${n(seg)} ${seg === 1 ? "segundo" : "segundos"}`;
    },
    burbuja: (segundos: number) =>
      `Potenciador activo. Quedan ${n(Math.floor(segundos / 60))} min ${n(segundos % 60)} s. Toca para ver el detalle.`,
    mover: "Mantén presionada la burbuja y arrástrala para moverla.",
    cerrar: "Cerrar",
  },

  /**
   * Pestaña Resumen de «Mi progreso» (2026-11-23; lienzo «Resumen e Inicio compacto»). Rehecha el 2026-11-29 con las
   * decisiones del 28 nov (lienzo «Resumen con mejoras»): encabezado «uno más», metas a pocos aportes con su parte
   * rayada, avance dotado y norma social. Tono: «uno más», sin nombrar marcas y sin presionar (RF-GAM-62).
   */
  resumen: {
    // Los textos de RangoCompacto, que sigue en /inicio.
    rango: (actual: number, total: number) => `Rango ${n(actual)} de ${n(total)}`,
    etapa: (etapa: number) => `Etapa ${n(etapa)} de tu avatar`,
    paraCompletar: "Para completar tu rango",
    requisitos: (cumplidos: number, total: number) => `${n(cumplidos)} de ${n(total)} requisitos`,
    luegoPasas: (numero: number) => `Al cumplirlos, subes al rango ${n(numero)}.`,
    ultimoRango: "Llegaste al último rango.",
    verProgreso: "Ver tu progreso",
    verRangos: "Ver tus rangos",

    /** «a 1 aporte»: lo que le falta a una meta cercana. Solo sale con 3 aportes o menos (lib/gamificacion/uno-mas.ts). */
    aUnAporte: (aportes: number) => `a ${n(aportes)} ${plural(aportes, "aporte", "aportes")}`,
    /** Lo que lee el lector de pantalla de una barra con parte rayada. */
    barra: (hecho: number, meta: number, aportes: number | null) =>
      `${n(hecho)} de ${n(meta)}.${aportes === null ? "" : ` ${plural(aportes, "Falta", "Faltan")} ${n(aportes)} ${plural(aportes, "aporte", "aportes")}; la parte rayada es lo que sumaría el próximo.`}`,

    /**
     * Encabezado oscuro. El título es siempre «Un aporte más» y la frase de abajo rota un día cada una
     * (indiceDeFraseDelDia). Frases del tono «uno más» aprobadas en el lienzo (28 nov): la broma de «uno más» con premio
     * de verdad, sin signos de exclamación (RNF-GAM-15: uno por pantalla como máximo).
     */
    hero: {
      titulo: "Un aporte más",
      frases: [
        "Aquí no hace falta suerte: cada aporte cuenta.",
        "Ya casi. En serio, solo uno.",
        "Este sí trae premio. Todos lo traen.",
        "Uno más y no te quedas con las ganas.",
      ],
      /** Con la racha en 0 (y no es su primer aporte): la frase empuja a encenderla. */
      sinRacha: "Uno y ya tienes racha.",
      primerAporte: { titulo: "Tu primer aporte", texto: "Con uno solo empieza tu camino." },
      racha: {
        /** Con la racha sin contar hoy: a cuánto llega si envías un aporte. */
        alargar: (dias: number) => `Hoy llegas a ${n(dias)} ${plural(dias, "día", "días")}`,
        antesDeMedianoche: "antes de medianoche",
        /** Hoy ya cuenta. */
        mantiene: (dias: number) => `Racha de ${n(dias)} ${plural(dias, "día", "días")}`,
        yaCuenta: "hoy ya cuenta",
        empezar: "Empieza tu racha",
        conUnAporte: "con un aporte hoy",
      },
      mision: {
        lista: "Reto listo",
        alAceptarse: "al aceptarse",
        /** Lo que el próximo aporte debe tener: «con una foto», «con una foto o un video», «en una campaña nueva para ti». */
        requisito: (tipos: string[], novedad: "tipo" | "campana" | "tematica" | null) => {
          if (tipos.length > 0) return `con ${tipos.map((t) => UN_TIPO[t] ?? t).join(" o ")}`;
          if (novedad === "tipo") return "de un tipo nuevo";
          if (novedad === "campana") return "en una campaña nueva para ti";
          if (novedad === "tematica") return "en una temática nueva para ti";
          return "";
        },
      },
      rango: { titulo: (numero: number) => `Rango ${n(numero)}`, yaLlevas: (cumplidos: number, total: number) => `ya llevas ${n(cumplidos)} de ${n(total)}` },
      aportar: "Aportar",
      /** Ficha de la campaña elegida para el aporte (2026-12-15): el nombre arriba y, abajo, cuántas personas aportaron hoy
       *  (solo con el umbral cumplido; sin la cifra dice «campaña elegida»). Sin campaña, pide elegir una. */
      campana: {
        elegida: "campaña elegida",
        aportaronHoy: (aportaronHoy: number) => `${n(aportaronHoy)} aportaron hoy`,
        elegir: "Elige una campaña",
        paraAportar: "para aportar",
      },
      /** ⓘ junto a la campaña sugerida: de 1 a 3 razones (lienzo aprobado el 28 nov). */
      porQue: {
        etiqueta: "Por qué te sugerimos esta campaña",
        interes: (tematica: string) => `Es de ${tematica}, uno de tus intereses.`,
        zona: "Está en tu zona.",
        mision: (nombre: string) => `Sirve para tu reto «${nombre}».`,
        hoy: (personas: number) => `${n(personas)} personas aportaron hoy. Solo vemos el total, nunca quiénes.`,
      },
    },

    exp: {
      titulo: "EXP total",
      semana: (exp: number) => `+${n(exp)} esta semana`,
      historial: "Historial →",
      /** Leyenda de «de dónde viene tu EXP» en la tarjeta de arriba (2026-12-10). */
      origenes: { aportes: "Aportes", misiones: "Retos", bonos: "Bonos de campaña" },
      deDonde: "De dónde viene",
      sinExp: "Tu primera EXP llega con tu primer aporte aceptado.",
      /** Barra de EXP: el rango pide más que EXP, así que se dice «EXP para tu rango», no «para completar». */
      expPara: "EXP para tu",
      paraCompletarTu: "Para completar tu",
      rangoN: (numero: number) => `rango ${n(numero)}`,
      /** «Ya llevas el 82 %»: el avance es real, sin regalar nada. */
      yaLlevas: (porcentaje: number) => `Ya llevas el ${n(porcentaje)} %.`,
      unaFotoSuma: (minima: number, maxima: number) => `Una foto suma de ${n(minima)} a ${n(maxima)}.`,
      cumplida: "EXP lista.",
      /** Con la EXP lista, lo que todavía falta para subir (los demás requisitos del rango). */
      faltanRequisitos: (cuantos: number) => `${cuantos === 1 ? "Te falta" : "Te faltan"} ${n(cuantos)} ${plural(cuantos, "requisito más", "requisitos más")} para subir.`,
      /** El rango no pide EXP (o ya la tiene) y se dice lo que sí pide. */
      otrosRequisitos: (cumplidos: number, total: number) => `Llevas ${n(cumplidos)} de ${n(total)} requisitos.`,
      recientes: "EXP reciente",
      vacio: "Todavía no ganas EXP. La ganas cuando aceptan un aporte tuyo o completas un reto.",
    },

    misiones: {
      titulo: "Retos completados",
      /** «1 a un aporte de completarse»; solo cuenta las que de verdad se cumplen con un aporte. */
      aUnAporte: (cuantas: number) => `${n(cuantas)} a un aporte de completarse`,
      cuenta: (hoy: number, totalHoy: number, semana: number, totalSemana: number) =>
        `Hoy ${n(hoy)} de ${n(totalHoy)} · Esta semana ${n(semana)} de ${n(totalSemana)}`,
      verTodas: "Todos tus retos →",
      diaria: "Reto diario",
      semanal: "Reto semanal",
      sorpresa: "Reto sorpresa",
      sinMisiones: "Por ahora no tienes retos.",
      todasCompletas: "Completaste todos tus retos de hoy y de esta semana.",
      /** Tarjeta punteada: las que no caben en las dos tarjetas. «1 misión más hoy · Envía un audio». */
      masMisiones: (cuantas: number, periodicidad: "diaria" | "semanal", primera: string) =>
        `${n(cuantas)} ${plural(cuantas, "reto", "retos")} más ${periodicidad === "diaria" ? "hoy" : "esta semana"} · ${primera}`,
    },

    logros: {
      // Como las demás cifras del Resumen y en el orden que pidió el Dr.: los conseguidos (2026-12-03; antes «por alcanzar»).
      titulo: "Medallas conseguidas",
      deTotal: (total: number) => `de ${n(total)}`,
      aPuntoDeSubir: (cuantos: number) => `${n(cuantos)} a punto de subir`,
      verTodos: "Todas tus medallas →",
      sinCerca: "Sigue aportando: tus próximas medallas aparecerán aquí.",
      /** Línea de cada tarjeta: el nivel al que va. «Hacia Brote»; con nombres «Nivel 2», «Hacia el nivel 2». */
      hacia: (nivel: string) => (/^nivel \d+$/i.test(nivel.trim()) ? `Hacia el ${nivel.trim().toLowerCase()}` : `Hacia ${nivel}`),
      faltan: (cuantos: number) => `${n(cuantos)} más`,
    },

    racha: {
      titulo: "Racha",
      /** «Aporta hoy: se apaga en 5 h»: solo con racha y sin aporte hoy. */
      seApaga: (tiempo: string) => `Aporta hoy: se apaga en ${tiempo}`,
      protectores: (cuantos: number) => `${n(cuantos)} ${plural(cuantos, "protector", "protectores")}`,
      maxima: (dias: number) => `Máxima: ${n(dias)} ${plural(dias, "día", "días")}`,
      verCalendario: "Ver calendario →",
      hoy: "Hoy",
    },

    /**
     * «Tu impacto» (2026-12-05; el Dr. pidió información nueva en el Resumen; sección, no pestaña). Solo datos verdaderos y
     * propios: sin ceros, sin «te falta» y sin comparar con otras personas (RF-GAM-91 y 93). Las descargas son del conjunto
     * completo y el texto lo dice. Sin signos de exclamación (RNF-GAM-15).
     */
    impacto: {
      titulo: "Tu impacto",
      subtitulo: "Lo que han logrado tus aportes",
      datos: { etiqueta: "Datos abiertos", detalle: (conjuntos: number) => `${plural(conjuntos, "conjunto", "conjuntos")} con aportes tuyos` },
      descargas: {
        etiqueta: "Descargas",
        detalle: (conjuntos: number) => `${plural(conjuntos, "del conjunto donde participaste", "de los conjuntos donde participaste")}`,
      },
      metas: { etiqueta: "Metas cumplidas", detalle: (campanas: number) => `${plural(campanas, "campaña donde aportaste", "campañas donde aportaste")}` },
      /** Aportes tuyos que hoy salen como destacados (RF-GAM-110 rehecho, CA-GAM-101; 2026-12-06). */
      destacados: {
        etiqueta: "Destacados",
        detalle: (aportes: number, campanas: number) =>
          `${plural(aportes, "aporte tuyo destacado", "aportes tuyos destacados")} en ${n(campanas)} ${plural(campanas, "campaña", "campañas")}`,
      },
      verConjuntos: "Ver los conjuntos en Datos abiertos →",
      /** Hay aportes aceptados, pero ninguno está en un conjunto publicado ni en una campaña que llegó a su meta. */
      sinResultados:
        "Todavía no hay conjuntos publicados con aportes tuyos. Cuando una campaña en la que aportaste cierre y se publiquen sus datos, aquí verás cuántas veces se descargan.",
      /** Sin aportes aceptados. */
      nuevo: "Tu impacto aparece con tu primer aporte aceptado. Elige una campaña y manda el primero.",
      nuevoSubtitulo: "Lo que lograrán tus aportes",
      explorar: "Explorar campañas",
      dondeAportas: "Dónde has aportado",
      tematicas: "Temáticas",
      tipos: "Tipos de dato",
      sinTematica: "Sin temática",
      aportes: "aportes",
      /** Lo que lee el lector de pantalla de la dona; la leyenda lleva cada cifra. */
      donaAria: (aceptados: number, por: string) => `${n(aceptados)} ${plural(aceptados, "aporte aceptado", "aportes aceptados")}, por ${por}`,
      otrasTematicas: (cuantas: number) => `Otras ${n(cuantas)} temáticas`,
      otrosTipos: (cuantos: number) => `Otros ${n(cuantos)} tipos`,
      verEnElMapa: (tematica: string) => `${tematica}: verla en tu mapa de aportes`,
      verMapa: "Ver tu mapa de aportes →",
      verTematicas: (cuantas: number) => `Ver las ${n(cuantas)} temáticas →`,
      /** Tercera gráfica (2026-12-17, aprobada por el Dr.): cómo se calificaron tus aportes aceptados. */
      calificaciones: "Cómo se calificaron",
      promedio: (promedio: number) => `${promedio.toLocaleString("es-MX", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} promedio`,
      sinCalificaciones: "Tus aportes aceptados todavía no tienen calificación.",
      calificacionesAria: (aportes: number, nombre: string, estrellas: number) =>
        `${nombre}, ${n(estrellas)} ${plural(estrellas, "estrella", "estrellas")}: ${n(aportes)} ${plural(aportes, "aporte", "aportes")}`,
      /** Fichas compactas junto al título (2026-12-17; antes tarjetas grandes). */
      fichas: "Lo que lograron tus aportes",
      fichaDatos: (conjuntos: number) => plural(conjuntos, "conjunto abierto", "conjuntos abiertos"),
      fichaDescargas: (descargas: number) => plural(descargas, "descarga", "descargas"),
      fichaMetas: (metas: number) => plural(metas, "meta cumplida", "metas cumplidas"),
      fichaDestacados: (aportes: number) => plural(aportes, "aporte destacado", "aportes destacados"),
    },
    /** Mosaico del Resumen (2026-12-17; lienzo «Resumen: Mi progreso de un vistazo», opción «B simplificada»). */
    mosaico: {
      objetos: (tiene: number, total: number) => `${n(tiene)} de ${n(total)} objetos`,
      proximaEtapa: (rango: number) => `nueva etapa en el rango ${n(rango)}`,
      todasLasEtapas: "todas las etapas desbloqueadas",
      personaliza: "Personaliza tu avatar",
      verCamino: "Ver tu camino",
      anillo: (cumplidos: number, total: number) => `Avance al siguiente rango: ${n(cumplidos)} de ${n(total)} requisitos.`,
      anilloCompleto: "Completaste todos los rangos.",
      exp: "EXP total",
      expSemana: (exp: number) => `+${n(exp)} esta semana`,
      expDeDonde: {
        aportes: "La mayor parte viene de tus aportes.",
        misiones: "La mayor parte viene de tus retos.",
        bonos: "La mayor parte viene de bonos de campaña.",
      } as Record<string, string>,
      verExp: "Ver tu EXP",
      medallas: "Medallas",
      deTotal: (total: number) => `de ${n(total)}`,
      masCerca: "La más cerca",
      verMedallas: "Ver tus medallas",
      terminados: "Terminados por hoy",
      verRetos: "Ver tus retos",
      /** Tarjetas separadas de retos diarios y semanales (2026-12-17). */
      retosDiarios: "Retos diarios",
      retosSemanales: "Retos semanales",
      sinEmpezarCifra: "Sin empezar",
      empiezaHoy: "Tienes retos esperándote hoy",
      enCurso: "En curso",
      sinRetoHoy: "Hoy no hay reto: no hay campañas disponibles para ti.",
      dragonCompleto: "Completos · el dragón vuela contigo",
      estaSemana: "Esta semana",
      sinSemanales: "Esta semana no tienes retos semanales.",
      clasificacion: "Clasificación",
      porAportes: "por aportes, desde siempre",
      sinLugar: "Aún no apareces. Con tu primer aporte aceptado entras.",
      irAPosicion: "Ir a tu posición",
      aportarHoy: "Aportar hoy",
    },

    error: (que: string) => `Todavía no podemos mostrar ${que}. Intenta de nuevo en unos minutos.`,
  },

  /** Celebraciones de rango, medalla y racha (2026-11-16; lienzo aprobado el mismo día). Reconocen, no presionan (RF-GAM-62). */
  celebraciones: {
    paso: (actual: number, total: number) => `${n(actual)} de ${n(total)}`,
    cerrar: "Cerrar",
    continuar: "Continuar",
    listo: "Listo",
    /** Botón que pasa al siguiente paso de la cola. */
    siguiente: { rolGanado: (cuantos: number) => (cuantos === 1 ? "Siguiente: tu nuevo rol" : "Siguiente: tus nuevos roles"), rolPerdido: "Siguiente: un aviso sobre tu avatar", bienvenida: "Siguiente: tu primera semana", avatar: "Siguiente: tu avatar", racha: "Siguiente: tu racha", rango: "Siguiente: tu nuevo rango", objeto: "Siguiente: tu recompensa", reto: "Siguiente: el reto del día", medallas: (cuantas: number, primera: string) => (cuantas === 1 ? `Siguiente: ${primera}` : `Siguiente: ${n(cuantas)} medallas`) },

    /**
     * Ventanas de cambio de rol del avatar. Al ganar un rol celebra; al perderlo con objetos puestos avisa sin presionar:
     * los objetos se quedan guardados, vuelven con el rol y las medallas no se pierden.
     */
    rol: {
      ganado: {
        eyebrow: "Nuevo rol",
        eyebrowVarios: "Nuevos roles",
        eyebrowSemanal: "Retos semanales",
        titulo: { creador: "Ahora eres creador de campañas", revisor: "Ahora eres revisor", supervisor: "Ahora eres supervisor", semanal: "¡Encontraste al dragón!" } as Record<string, string>,
        tituloVarios: "Tienes nuevos roles",
        motivo: {
          creador: (campana: string | null) => (campana ? `El supervisor aceptó «${campana}». Mientras tengas una campaña en curso, tu avatar puede llevar objetos de creador y cambiar el color de su túnica.` : "Tu campaña fue aceptada. Mientras tengas una campaña en curso, tu avatar puede llevar objetos de creador y cambiar el color de su túnica."),
          revisor: (campana: string | null) => (campana ? `Aceptaste revisar «${campana}». Mientras revises una campaña en curso, tu avatar puede llevar objetos de revisor y cambiar el color de su túnica.` : "Aceptaste revisar una campaña. Mientras revises una campaña en curso, tu avatar puede llevar objetos de revisor y cambiar el color de su túnica."),
          supervisor: () => "Te asignaron como supervisor. Mientras lo seas, tu avatar puede llevar objetos de supervisor y cambiar el color de su túnica.",
          semanal: () => "Completaste los retos de la semana. El dragón vuela con tu avatar hasta el domingo.",
        } as Record<string, (campana: string | null) => string>,
        chipDeLaTunica: "Color de túnica",
        ver: "Ver mis objetos",
        masTarde: "Más tarde",
      },
      perdido: {
        eyebrow: "Tu avatar",
        titulo: { creador: "Ya no tienes una campaña en curso", revisor: "Ya no revisas una campaña en curso", supervisor: "Ya no eres supervisor", semanal: "El dragón se escapó" } as Record<string, string>,
        tituloVarios: "Cambiaron tus roles",
        guardados: {
          creador: "Tus objetos de creador se quedan guardados, pero ya no los llevas puestos.",
          revisor: "Tus objetos de revisor se quedan guardados, pero ya no los llevas puestos.",
          supervisor: "Tus objetos de supervisor se quedan guardados, pero ya no los llevas puestos.",
          semanal: "Salió a buscar nuevos retos.",
        } as Record<string, string>,
        vuelven: {
          creador: "Vuelven cuando el supervisor acepte otra campaña tuya.",
          revisor: "Vuelven cuando aceptes revisar otra campaña.",
          supervisor: "Vuelven cuando seas supervisor otra vez.",
          semanal: "Completa los retos de esta semana para encontrarlo otra vez.",
        } as Record<string, string>,
        soloTunica: {
          creador: "Tu color de túnica de creador se queda guardado y vuelve cuando el supervisor acepte otra campaña tuya.",
          revisor: "Tu color de túnica de revisor se queda guardado y vuelve cuando aceptes revisar otra campaña.",
          supervisor: "Tu color de túnica de supervisor se queda guardado y vuelve cuando seas supervisor otra vez.",
          semanal: "El dragón salió a buscar nuevos retos. Completa los de esta semana para encontrarlo otra vez.",
        } as Record<string, string>,
        tunica: "Tu túnica vuelve al color de tu etapa.",
        medallas: "Tus medallas se quedan contigo.",
        entendido: "Entendido",
      },
    },

    rangoEyebrow: (numero: number, total: number) => `Nuevo rango · ${n(numero)} de ${n(total)}`,
    rangosEyebrow: (cuantos: number, numero: number, total: number) => `Subiste ${n(cuantos)} rangos · ${n(numero)} de ${n(total)}`,
    rangoTexto: "Ya puedes ver lo que pide el siguiente.",
    rangosTexto: (numero: number) => `Llegaste al rango ${n(numero)}.`,
    intermedio: (numero: number, nombre: string) => `También pasaste por el rango ${n(numero)} · ${nombre}`,
    intermedioDetalle: "Se alcanzaron juntos.",
    /** Paso «Tu avatar evolucionó» (2026-11-29): va después del de rango cuando el ascenso cambia la etapa del avatar. */
    avatar: {
      eyebrow: (numero: number, nombre: string) => `Rango ${n(numero)} · ${nombre}`,
      titulo: "Tu avatar evolucionó",
      etapaAntes: (etapa: number) => `Etapa ${n(etapa)}`,
      etapaAhora: (etapa: number, total: number) => `Etapa ${n(etapa)} de ${n(total)}`,
      /** Qué estrena la figura al llegar a cada etapa (la 1 es la de partida). */
      estrena: {
        2: "una franja azul claro en el pecho",
        3: "uniforme con cuello alto y falda",
        4: "cuello verde azulado y hombreras",
        5: "una capa verde azulado",
        6: "plataforma dorada y condecoraciones",
      } as Record<number, string>,
      estrenas: (que: string) => `Estrenas ${que}.`,
      objetosSiguen: "Tus objetos siguen puestos.",
      siguienteCambio: (rango: number) => `Siguiente cambio: rango ${n(rango)}.`,
      ultimaEtapa: "Es la última etapa de tu avatar.",
      antes: (etapa: number) => `Tu avatar antes, etapa ${n(etapa)}`,
      ahora: (etapa: number, total: number) => `Tu avatar ahora, etapa ${n(etapa)} de ${n(total)}`,
      verMiAvatar: "Ver mi avatar",
    },
    insignia: (rango: number) => `Insignia del rango ${n(rango)}`,
    insigniaDetalle: "Ya aparece en tu camino de rangos.",
    coleccionable: (nombre: string) => `Objeto para tu avatar: ${nombre}`,
    coleccionableDetalle: "Ya lo tienes en tu inventario.",
    revelado: (numero: number, nombre: string) => `Se reveló el rango ${n(numero)} · ${nombre}`,
    reveladoDetalle: (avistado: number | null) =>
      "Es el rango que sigue." + (avistado ? ` Y ya puedes ver una pista del ${n(avistado)}.` : ""),
    ultimoRango: "Llegaste al último rango",
    ultimoRangoDetalle: "Recorriste todo el camino.",
    verTrayectoria: "Ver tus rangos",

    medallaEyebrow: "¡Subiste de nivel en una medalla!",
    medallaPrimera: "¡Nueva medalla!",
    medallaSecreta: "¡Medalla secreta!",
    medallaSecretaTexto: (queLaDio: string) => `${queLaDio} Esta medalla no aparece en la lista hasta que alguien la gana.`,
    medallaSalto: (cuantos: number) => `¡Subiste ${n(cuantos)} niveles de una vez!`,
    medallaFuego: "¡Tu racha hizo crecer una medalla!",
    medallasEyebrow: "¡Nuevas medallas!",
    medallasTitulo: (cuantas: number) => `Subiste en ${n(cuantas)} medallas`,
    pasastePor: (nombres: readonly string[]) => `Pasaste por ${nombres.join(", ")}.`,
    verMedallas: "Ver tus medallas",

    racha: {
      alarga: { titulo: (dias: number) => `¡Racha de ${n(dias)} días!`, texto: "Tu primer aporte de hoy la mantuvo encendida." },
      empieza: { titulo: () => "Encendiste tu racha", texto: "Cada día con al menos un aporte la hace crecer." },
      reaviva: { titulo: () => "Reavivaste tu racha", texto: "Volvió a empezar. Cada día seguido la hace crecer." },
    },
    numeroDeRacha: (dias: number) => `${n(dias)} ${plural(dias, "día", "días")} de racha.`,
    semana: "Últimos 7 días",
    /** Inicial de cada día, de domingo a sábado (Date.getUTCDay). */
    inicialesDeDias: ["D", "L", "M", "M", "J", "V", "S"] as readonly string[],
    nombresDeDias: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"] as readonly string[],
    dia: (nombre: string, conAporte: boolean, hoy: boolean) =>
      `${hoy ? "Hoy" : nombre[0].toUpperCase() + nombre.slice(1)}, ${conAporte ? "con aporte" : "sin aporte"}`,
    diaProtegido: (nombre: string) => `${nombre[0].toUpperCase() + nombre.slice(1)}, cubierto con protector`,
  },

  /**
   * Reto del día (2026-12-04; lienzo «6. Reto del día» aprobado el mismo día; patch 13). Tono: cercano, de tú, sin culpa si
   * se acaba el tiempo. Cada pantalla lleva a lo más un signo de exclamación (RNF-GAM-15).
   */
  reto: {
    nombre: "Retos diarios",
    campanasSegunTusTematicas: "Damos prioridad a las campañas de tus temáticas.",
    cuentaParaElRango: (exp: number) => `Cuenta para tu rango · +${exp} EXP`,
    soloPodio: "Cuenta para el podio",
    chipExp: (exp: number) => `+${exp} EXP`,
    chipPodio: "Podio",
    tipoCorto: (tipo: string) => tipo.charAt(0).toUpperCase() + tipo.slice(1),
    avance: (hechos: number, total: number) => `Avance: ${hechos} de ${total} aportes`,
    botonAportar: "Aportar",
    aportarEn: (campana: string) => `Aportar en ${campana}`,
    completadas: (cuantas: number) => (cuantas === 1 ? "completado" : "completados"),
    sinMas: "Por ahora no hay más retos disponibles.",
    confirmadas: (cuantas: number) => `${n(cuantas)} ${cuantas === 1 ? "confirmada" : "confirmadas"}`,
    enRevision: (cuantas: number) => `${n(cuantas)} en revisión`,
    verPodio: "Ver podio",
    /** Ventana de ayuda del reto (2026-12-09). */
    comoFunciona: {
      boton: "Cómo funciona",
      titulo: "Cómo funcionan los retos diarios",
      intro: (horas: number) => `Completa los retos que puedas en ${n(horas)} horas. El tiempo termina antes si llega la medianoche.`,
      pasosTitulo: "Paso a paso",
      pasos: [
        "Pulsa «Empezar»: desde ahí corre tu tiempo.",
        "Elige uno de los retos a la vista y envía lo que pide en su campaña.",
        "Al completarlo aparece otro en su lugar.",
        "Con «Cambiar» pides otro reto; se pierde el avance del que quitas.",
      ],
      ejemplo: "Ejemplo",
      ejemploMision: "Envía 3 aportes",
      ejemploPie: "Con un aporte enviado vas 1 de 3. El reto se completa con el tercero.",
      daTitulo: "Qué da cada reto",
      daExp: (cuantas: number) => `Da EXP y cuenta para tu rango al completarla. Hay ${n(cuantas)} así al día.`,
      daPodio: (hora: number) => `No da EXP. Cuenta para el podio cuando aceptan tus aportes; el podio cierra al día siguiente a las ${hora}:00.`,
      recompensaTitulo: "Recompensa",
      recompensa: (cuantas: number) => `Al completar ${n(cuantas)} retos eliges un potenciador o un protector.`,
    },
    /** v2 (2026-12-06, lienzo «14»): «¿Cuántas misiones logras en 6 horas?». */
    ayuda: (horas: number) => `¿Cuántos retos logras en ${n(horas)} horas?`,
    hasta: (hora: string) => `Hoy, hasta las ${hora}.`,
    /** Una misión: «Envía una foto a «Árboles de Tepic»». */
    mision: (tipo: string, campana: string) => `Envía ${TIPOS_DE_PASO[tipo] ?? "un dato"} a «${campana}»`,
    cambiar: "Cambiar",
    cambiarAria: "Cambiar este reto por otro",
    misiones: (cuantas: number) => (cuantas === 1 ? "reto completado" : "retos completados"),
    recompensaA: (cuantas: number) => `Recompensa a las ${n(cuantas)}`,
    recompensaLista: "Recompensa lista",
    /** «Quedan 3 h 42 min». */
    quedan: (segundos: number) => {
      const h = Math.floor(segundos / 3600);
      const m = Math.floor((segundos % 3600) / 60);
      return h > 0 ? `Quedan ${n(h)} h ${n(m)} min` : m > 0 ? `Quedan ${n(m)} min` : `Quedan ${n(segundos)} s`;
    },
    recompensa: {
      titulo: (cuantas: number) => `Completaste ${n(cuantas)} retos`,
      texto: "Elige tu recompensa y sigue sumando.",
      potenciador: { titulo: "Potenciador", detalle: "+50 % de EXP, 15 min" },
      protector: { titulo: "Protector", detalle: "Cuida un día de tu racha" },
      lleno: "Ya tienes el máximo",
      elegir: (objeto: "potenciador" | "protector") => `Elegir ${objeto}`,
    },
    /** Un paso: «Aporta una foto en Calles de mi colonia». */
    paso: (tipo: string, campana: string) => `Aporta ${TIPOS_DE_PASO[tipo] ?? "un dato"} en ${campana}`,
    pasoCorto: (tipo: string) => `Aporta ${TIPOS_DE_PASO[tipo] ?? "un dato"}`,
    aportar: (tipo: string) => `Aportar ${TIPOS_DE_PASO[tipo] ?? "un dato"}`,
    pasoCumplido: "Listo",
    tiempo: (segundos: number) => {
      const m = Math.floor(segundos / 60);
      const sg = segundos % 60;
      return m > 0 ? `${n(m)} min ${n(sg)} s` : `${n(sg)} s`;
    },
    reloj: (segundos: number) => {
      const h = Math.floor(segundos / 3600);
      const mm = String(Math.floor((segundos % 3600) / 60)).padStart(2, "0");
      const ss = String(segundos % 60).padStart(2, "0");
      return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
    },
    ventana: {
      titulo: "Hoy hay un reto",
      empezar: "Empezar",
      mastarde: "Más tarde",
    },
    chip: {
      etiqueta: "Retos diarios",
      paso: (cumplidos: number) => `${n(cumplidos)} ${cumplidos === 1 ? "reto" : "retos"}`,
      abrir: "Ver los retos diarios",
      panelTitulo: "Tu reto de hoy",
      restante: (reloj: string) => `Te quedan ${reloj}`,
    },
    /** Tarjeta del reto en el menú lateral de escritorio (2026-12-15). */
    menu: {
      titulo: "Retos diarios",
      verMisiones: "Ver retos",
      ocultarMisiones: "Ocultar retos",
      cerrar: "Cerrar",
      completadas: (cumplidas: number) => `${n(cumplidas)} ${cumplidas === 1 ? "completado" : "completados"}`,
    },
    terminado: {
      titulo: (cuantas: number) => `Completaste ${n(cuantas)} ${cuantas === 1 ? "reto" : "retos"}`,
      texto: (hora: string) => `El podio sale mañana a las ${hora}.`,
      /** Qué pasó con el potenciador. Pendiente: no cupo y en la siguiente ventana eliges qué hacer. */
      premio: {
        entregada: "Ganaste un potenciador. Ya es tuyo.",
        cambiada: "Cambiaste el potenciador por un protector. Ya es tuyo.",
        pendiente: "Ya tienes el máximo de potenciadores. En la siguiente ventana eliges qué hacer con este.",
        perdida: "Ya tenías el máximo de potenciadores, así que esta vez no se sumó otro. Mañana vuelve a haber reto.",
      },
      cerrar: "Entendido",
    },
    vencido: {
      titulo: "Se acabó tu tiempo",
      texto: "Esta vez no salió ningún reto.",
      manana: "Mañana hay otro reto.",
      cerrar: "Entendido",
    },
    /** Podio del reto (patch 14): cierra una sola vez, a las 12:00 del día siguiente. */
    podio: {
      hora: `${HORA_DE_CIERRE}:00`,
      /** Nombre accesible de la corona junto al nombre. */
      corona: "Podio del reto de ayer",
      /** «2 de diciembre» desde «2026-12-02». */
      fecha: (iso: string) => {
        const [, mes, dia] = iso.split("-").map(Number);
        return `${dia} de ${MESES_DEL_PODIO[mes - 1]}`;
      },
      /** «3 de diciembre» desde la fecha del reto: el día en que se cierra. */
      fechaDeCierre: (iso: string) => {
        const [anio, mes, dia] = iso.split("-").map(Number);
        const siguiente = new Date(Date.UTC(anio, mes - 1, dia + 1));
        return `${siguiente.getUTCDate()} de ${MESES_DEL_PODIO[siguiente.getUTCMonth()]}`;
      },
      ventana: {
        titulo: "Así quedó el podio",
        antetitulo: (fecha: string) => `Reto del ${fecha}`,
        lugar: (lugar: number, de: number) => (de <= 1 ? "Fuiste la única persona en el podio de ese día." : `Vas ${n(lugar)}.º entre ${n(de)} personas.`),
        vacio: "Nadie más terminó ese reto a tiempo.",
        clasificacion: "Ver clasificación",
        hoy: "Ver el reto de hoy",
        lugarAria: (lugar: number) => `Lugar ${n(lugar)}`,
        tu: "Tú",
        /** Racha de retos en la ventana (desde dos días). */
        racha: (dias: number) => `Racha de retos: ${n(dias)}.`,
        corona: {
          titulo: (lugar: number) => (lugar === 1 ? "¡Quedaste 1.º en el reto!" : `Quedaste ${n(lugar)}.º en el reto`),
          sub: (misiones: string, de: number) => (de <= 1 ? `Completaste ${misiones}.` : `Completaste ${misiones} entre ${n(de)} personas.`),
          texto: (hasta: "hoy" | "manana", hora: string) =>
            `Tu corona aparece junto a tu nombre en la tabla de líderes hasta las ${hora} de ${hasta === "hoy" ? "hoy" : "mañana"}.`,
          aria: (lugar: number) => `Corona del lugar ${n(lugar)}`,
        },
      },
      tabla: {
        ayuda: "Gana quien completa más retos con aportes aceptados; si empatan, el mejor promedio de estrellas.",
        resultados: (fecha: string, cierre: string, hora: string) => `Resultados del ${fecha} · cerrado el ${cierre} a las ${hora}`,
        siguiente: (hora: string) => `El siguiente podio se cierra a las ${hora}.`,
        vacio: (hora: string) => `Todavía no se cierra ningún podio del reto. Cada uno se cierra a las ${hora} del día siguiente.`,
        sinNadie: "Nadie quedó en el podio de ese día.",
        tuLugar: (lugar: number) => `Quedaste ${n(lugar)}.º en este reto.`,
        aria: "Retos diarios",
        /** Periodos propios de la categoría (patch 15). */
        periodo: "Periodo",
        ayer: "Ayer",
        seguidos: "Días de reto seguidos",
        ayudaSeguidos: "Días seguidos con al menos 3 retos diarios aceptados. Hay racha desde dos días.",
        tuRacha: (dias: number) => `Tu racha de retos: ${n(dias)} ${dias === 1 ? "día" : "días"}.`,
        sinRachas: "Todavía nadie tiene una racha viva de retos. 3 retos aceptados cada día la empiezan.",
      },
      linea: {
        en_revision: (cierraHoy: boolean, hora: string) =>
          `Tus retos están en revisión: los que se acepten antes de las ${hora} de ${cierraHoy ? "hoy" : "mañana"} cuentan para el podio.`,
        espera_cierre: (cierraHoy: boolean, hora: string) =>
          `Tus retos aceptados ya cuentan. El podio de ${cierraHoy ? "ayer sale hoy" : "hoy sale mañana"} a las ${hora}.`,
        rechazado: "No se aceptó ninguno de tus retos, así que no entras al podio.",
        en_podio: (lugar: number) => `Ayer quedaste ${n(lugar)}.º en el reto.`,
        /** Top 3: la corona dura hasta que se cierra el siguiente podio. */
        con_corona: (lugar: number, hora: string) => `Ayer quedaste ${n(lugar)}.º. Tu corona dura hasta las ${hora} de mañana.`,
        tarde: "Tus retos se aceptaron después del cierre: no cuentan para el podio de ese día.",
        no_alcanzo: "Tus retos no alcanzaron a revisarse antes del cierre, así que no entran al podio de ese día.",
        ver: "Ver clasificación",
      },
      aviso: {
        podioTitulo: "Salió el podio del reto",
        podioMensaje: (lugar: number, de: number) => `Quedaste ${n(lugar)}.º entre ${n(de)} ${de === 1 ? "persona" : "personas"} en el reto de ayer.`,
        podioCorona: (lugar: number, hora: string) => `Quedaste ${n(lugar)}.º en el reto de ayer. Tu corona dura hasta las ${hora} de mañana.`,
        rechazadoTitulo: "No se aceptó un reto",
        rechazadoMensaje: "Ese aporte no cuenta para el podio. Tus demás retos siguen contando.",
      },
    },
    tarjeta: {
      vencido: "Se acabó tu tiempo. Mañana hay otro.",
      empezar: "Empezar",
    },
  },
} as const;

/** Variante del enfoque para un momento (RF-GAM-119), o null si no hay: quien la usa pone el texto común. */
export function deEnfoque(enfoque: string | null | undefined, momento: "rango" | "logroSube" | "rachaCrece"): string | null {
  return (ENFOQUE_ACTIVO && enfoque && TEXTOS.porEnfoque[enfoque]?.[momento]) || null;
}
