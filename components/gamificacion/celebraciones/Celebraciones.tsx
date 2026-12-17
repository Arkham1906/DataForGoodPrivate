"use client";

// Celebraciones de la app (2026-11-16; lienzo aprobado el mismo día; RF-GAM-84). Documento:
// claude/pantallas-v12/celebracion-propuesta.md. Va una sola vez en ShellDeUsuario.
//
// Arma una cola de pasos y los muestra uno a uno en un <dialog> nativo:
//   racha (si el envío la hizo crecer) → rango (uno solo, aunque hayan sido varios) → medallas (todas juntas).
// De dónde salen:
//   - Al cargar la app y con cada aviso en vivo (EVENTO_NOTIFICACIONES): GET /api/progreso/celebraciones, las
//     pendientes de rango y medalla. Así salen en vivo cuando aceptan el aporte que hizo subir, o al volver.
//   - La pantalla de aportar avisa con EVENTO_CELEBRAR_RACHA el cambio de racha que devolvió POST /api/aportes; la
//     racha va primero y después se piden las pendientes (Llama Constante puede subir con el mismo envío).
//     2026-11-19: la medalla o el rango del mismo envío llegan en vivo antes que la racha y esperan en la cola sin
//     mostrarse; la racha se pone delante de ellos. Solo se respeta (queda primero) un paso que ya se vio en pantalla.
// «Siguiente» marca vistas las del paso y pasa al otro; «Cerrar», un enlace o Esc marcan vistas todas las de la cola.
// Espera su turno (2026-11-17): mientras otra ventana modal de la app esté abierta, o mientras haya en la página un
// elemento con `data-pausar-celebraciones` (aportar lo pone mientras envía y mientras muestra "Aporte enviado"), la cola
// se guarda y no se muestra; sale en cuanto se cierra o se quita. Antes la celebración que llegaba en vivo con el mismo
// envío (rango, medalla) se abría encimada con "Aporte enviado".
// Objetos ganados: cada objeto que entró al inventario tiene su paso después de las medallas (CelebracionDeObjetoGanado);
// se marca visto como los demás.
// Sorpresas (2026-12-04): la misión sorpresa completada tiene su paso (CelebracionDeSorpresa) después de los objetos
// ganados; se marca vista con objeto_celebrado_en, igual que ellos.
// Sorpresa recién aparecida (2026-12-04): un paso por misión nueva (CelebracionDeSorpresaNueva), después de las completadas;
// se marca vista con aparicion_celebrada_en.
// Reto del día (2026-12-04): la ventana de hoy y los resultados sin ver (terminado, se acabó el tiempo) entran al final de
// la cola, después de lo demás (CelebracionDelReto); se marcan vistos con `reto` en el POST.
// Objetos (2026-11-19): el protector o potenciador de una misión difícil que no cabe en el inventario va al final de la
// cola, un paso por objeto (CelebracionDeObjeto). No se marca visto: lo quita la decisión. Cerrar la cola con Esc lo deja
// para la siguiente visita (enCola evita que vuelva a salir en esta).
// Pantallas de concentración (2026-12-06, lienzo «11. Celebraciones en espera»): en aportar, crear campaña y revisar un
// aporte (`data-pantalla-de-concentracion`) la cola se guarda y la barra superior muestra el chip «🎉 N celebraciones»
// (lib/gamificacion/celebraciones-en-espera.ts). Salen al pulsarlo o al salir de la pantalla. La racha se guarda en el
// navegador hasta que acaba el día: si se cierra la pestaña mientras espera, sale en la siguiente carga.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { ETAPAS_VISUALES, etapaVisual, proximoCambioDeEtapa } from "@/lib/gamificacion/avatar-figura";
import { EVENTO_NOTIFICACIONES } from "@/lib/notificaciones/tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import {
  EVENTO_CELEBRACIONES,
  EVENTO_CELEBRAR_RACHA,
  type CambioDeRacha,
  type CelebracionDeBienvenida as DatosDeBienvenida,
  type CelebracionDeMedalla,
  type CelebracionDeRango as DatosDeRango,
  type CelebracionDeRol as DatosDeRol,
  type CelebracionesPendientes,
  type ObjetoGanado,
  type ObjetoPorDecidir,
  type SorpresaGanada,
  type SorpresaNueva,
} from "@/lib/gamificacion/celebraciones-tipos";
import type { CelebracionDelReto as DatosDelReto } from "@/lib/gamificacion/reto-tipos";
import {
  ATRIBUTO_DE_CONCENTRACION,
  esperaPorConcentracion,
  guardarRacha,
  olvidarRacha,
  publicarEspera,
  rachaGuardada,
  reiniciarLiberacion,
  suscribirEspera,
} from "@/lib/gamificacion/celebraciones-en-espera";
import CelebracionDeBienvenida from "./CelebracionDeBienvenida";
import CelebracionDeRacha from "./CelebracionDeRacha";
import CelebracionDeRango from "./CelebracionDeRango";
import CelebracionDeRol from "./CelebracionDeRol";
import CelebracionDeAvatar, { type DatosDeAvatar } from "./CelebracionDeAvatar";
import CelebracionDeMedallas from "./CelebracionDeMedallas";
import CelebracionDeObjetoGanado from "./CelebracionDeObjetoGanado";
import CelebracionDeObjeto from "./CelebracionDeObjeto";
import CelebracionDeSorpresa from "./CelebracionDeSorpresa";
import CelebracionDeSorpresaNueva from "./CelebracionDeSorpresaNueva";
import CelebracionDelReto from "./CelebracionDelReto";
import { EnfoqueDeCelebraciones } from "./enfoque-de-celebraciones";

const T = TEXTOS.celebraciones;

type Paso =
  | { clave: string; tipo: "bienvenida"; bienvenida: DatosDeBienvenida }
  | { clave: string; tipo: "racha"; racha: CambioDeRacha }
  | { clave: string; tipo: "rango"; rango: DatosDeRango }
  | { clave: string; tipo: "avatar"; avatar: DatosDeAvatar }
  | { clave: string; tipo: "rol"; rol: DatosDeRol }
  | { clave: string; tipo: "medallas"; medallas: CelebracionDeMedalla[] }
  | { clave: string; tipo: "ganado"; ganado: ObjetoGanado }
  | { clave: string; tipo: "sorpresa"; sorpresa: SorpresaGanada }
  | { clave: string; tipo: "sorpresaNueva"; nueva: SorpresaNueva }
  | { clave: string; tipo: "objeto"; objeto: ObjetoPorDecidir }
  | { clave: string; tipo: "reto"; reto: DatosDelReto };

const RUTA = `${BASE_PATH}/api/progreso/celebraciones`;

function marcarVistas(pasos: Paso[]) {
  // El paso del avatar lleva las filas del ascenso que lo trajo: se marcan vistas cuando él termina (2026-12-03).
  const rangos = pasos.flatMap((p) => (p.tipo === "rango" ? p.rango.ids : p.tipo === "avatar" ? p.avatar.ids : []));
  const roles = pasos.flatMap((p) => (p.tipo === "rol" ? p.rol.ids : []));
  const medallas = pasos.flatMap((p) => (p.tipo === "medallas" ? p.medallas.flatMap((m) => m.ids) : []));
  const objetos = pasos.flatMap((p) => (p.tipo === "ganado" ? [p.ganado.instanciaId] : p.tipo === "sorpresa" ? [p.sorpresa.instanciaId] : []));
  const apariciones = pasos.flatMap((p) => (p.tipo === "sorpresaNueva" ? [p.nueva.instanciaId] : []));
  const reto = pasos.flatMap((p) => (p.tipo === "reto" ? [{ fecha: p.reto.fecha, momento: p.reto.momento }] : []));
  const bienvenida = pasos.some((p) => p.tipo === "bienvenida");
  if (!bienvenida && roles.length === 0 && rangos.length === 0 && medallas.length === 0 && objetos.length === 0 && apariciones.length === 0 && reto.length === 0) return;
  // keepalive: el enlace «Ver tu trayectoria» navega en seguida.
  void fetch(RUTA, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bienvenida, roles, rangos, medallas, objetos, apariciones, reto }), keepalive: true }).catch(() => {});
}

function textoDeSiguiente(paso: Paso | undefined): string | null {
  if (!paso) return null;
  if (paso.tipo === "racha") return T.siguiente.racha;
  if (paso.tipo === "bienvenida") return T.siguiente.bienvenida;
  if (paso.tipo === "reto") return T.siguiente.reto;
  if (paso.tipo === "objeto" || paso.tipo === "ganado" || paso.tipo === "sorpresa" || paso.tipo === "sorpresaNueva") return T.siguiente.objeto;
  if (paso.tipo === "avatar") return T.siguiente.avatar;
  if (paso.tipo === "rol") return paso.rol.tipo === "ganado" ? T.siguiente.rolGanado(paso.rol.roles.length) : T.siguiente.rolPerdido;
  return paso.tipo === "rango" ? T.siguiente.rango : T.siguiente.medallas(paso.medallas.length, paso.medallas[0]?.nombre ?? "");
}

const MARCO = "celebracion m-0 max-h-none max-w-none border-0 p-0 overflow-y-auto";
const CLASE_DE_VENTANA: Record<Paso["tipo"], string> = {
  bienvenida: `${MARCO} mt-auto w-full max-h-[92dvh] rounded-t-3xl bg-white text-system-900 shadow-2xl backdrop:bg-system-900/55 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[520px] sm:rounded-2xl`,
  rango: `${MARCO} fixed inset-0 h-dvh w-full bg-brand-950 text-white`,
  avatar: `${MARCO} fixed inset-0 h-dvh w-full bg-brand-950 text-white`,
  racha: `${MARCO} fixed inset-0 h-dvh w-full bg-[var(--fuego-50)] text-system-900`,
  // Teléfono: hoja pegada abajo. Desde sm: ventana centrada.
  rol: `${MARCO} mt-auto w-full max-h-[92dvh] rounded-t-3xl bg-white text-system-900 shadow-2xl backdrop:bg-system-900/55 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[480px] sm:rounded-2xl`,
  medallas: `${MARCO} mt-auto w-full max-h-[92dvh] rounded-t-3xl bg-white text-system-900 shadow-2xl backdrop:bg-system-900/55 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[520px] sm:rounded-2xl`,
  ganado: `${MARCO} mt-auto w-full max-h-[92dvh] rounded-t-3xl bg-white text-system-900 shadow-2xl backdrop:bg-system-900/55 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[480px] sm:rounded-2xl`,
  sorpresa: `${MARCO} mt-auto w-full max-h-[92dvh] rounded-t-3xl bg-white text-system-900 shadow-2xl backdrop:bg-system-900/55 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[480px] sm:rounded-2xl`,
  sorpresaNueva: `${MARCO} mt-auto w-full max-h-[92dvh] rounded-t-3xl bg-white text-system-900 shadow-2xl backdrop:bg-system-900/55 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[480px] sm:rounded-2xl`,
  objeto: `${MARCO} mt-auto w-full max-h-[92dvh] rounded-t-3xl bg-white text-system-900 shadow-2xl backdrop:bg-system-900/55 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[480px] sm:rounded-2xl`,
  reto: `${MARCO} mt-auto w-full max-h-[92dvh] rounded-t-3xl bg-white text-system-900 shadow-2xl backdrop:bg-system-900/55 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[480px] sm:rounded-2xl`,
};

/** ¿Hay que esperar? Una pausa pedida por la pantalla, o una ventana modal que no sea de las celebraciones (`:modal` = abierta con showModal()). */
function hayQueEsperar(): boolean {
  if (document.querySelector("[data-pausar-celebraciones]")) return true;
  if (esperaPorConcentracion()) return true;
  return Array.from(document.querySelectorAll("dialog")).some((ventana) => {
    if (ventana.classList.contains("celebracion")) return false;
    try {
      return ventana.matches(":modal");
    } catch {
      return ventana.open;
    }
  });
}

/**
 * Avisa cuando se abre, se cierra o se quita del DOM cualquier <dialog>, cuando se pone o quita una pausa o una pantalla
 * de concentración, o cuando el chip pide ver las celebraciones.
 */
function suscribirAVentanas(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["open", "data-pausar-celebraciones", ATRIBUTO_DE_CONCENTRACION],
  });
  const dejarDeOir = suscribirEspera(avisar);
  return () => {
    observador.disconnect();
    dejarDeOir();
  };
}

/** Cómo se nombra cada paso en la etiqueta del chip. El avatar va con su rango. */
const NOMBRE_EN_EL_CHIP: Record<Paso["tipo"], string | null> = {
  bienvenida: "semana de bienvenida",
  racha: "racha",
  rango: "rango",
  avatar: null,
  rol: "roles",
  medallas: "medallas",
  ganado: "objetos",
  sorpresa: "sorpresas",
  sorpresaNueva: "sorpresas",
  objeto: "objetos",
  reto: "Retos diarios",
};

/** El <dialog> de un paso: se abre como modal antes de pintarse (sin parpadeo entre pasos) y enfoca su botón principal. */
function Ventana({ clave, tipo, alMostrarse, alEscapar, children }: { clave: string; tipo: Paso["tipo"]; alMostrarse: (clave: string) => void; alEscapar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const ventana = ref.current;
    if (!ventana) return;
    if (!ventana.open) ventana.showModal();
    ventana.querySelector<HTMLElement>("[data-foco]")?.focus();
    alMostrarse(clave);
  }, [clave, alMostrarse]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="celebracion-titulo"
      aria-describedby={tipo === "racha" ? "celebracion-texto" : undefined}
      className={CLASE_DE_VENTANA[tipo]}
      onCancel={(e) => {
        e.preventDefault();
        alEscapar();
      }}
    >
      {children}
    </dialog>
  );
}

export default function Celebraciones({ enfoque = null, usuarioId }: { enfoque?: string | null; usuarioId: string }) {
  const [cola, setCola] = useState<Paso[]>([]);
  const [hechos, setHechos] = useState(0);
  // Ids ya puestos en la cola: un aviso en vivo no repite lo que ya se está mostrando.
  const enCola = useRef(new Set<string>());
  const origen = useRef<HTMLElement | null>(null);
  const colaRef = useRef<Paso[]>([]);
  useLayoutEffect(() => {
    colaRef.current = cola;
  }, [cola]);
  // Clave del paso que ya llegó a verse en pantalla (no basta con ser el primero de la cola: puede estar en espera).
  const pasoVisto = useRef<string | null>(null);

  const agregar = useCallback((nuevos: Paso[], alFrente = false) => {
    if (nuevos.length === 0) return;
    if (colaRef.current.length === 0) origen.current = document.activeElement as HTMLElement | null;
    // Al frente, pero sin tapar el paso que ya se está viendo; uno que aún espera su turno sí queda detrás.
    const visto = pasoVisto.current;
    setCola((c) => {
      if (!alFrente) return [...c, ...nuevos];
      return c.length > 0 && c[0].clave === visto ? [c[0], ...nuevos, ...c.slice(1)] : [...nuevos, ...c];
    });
  }, []);

  const cargar = useCallback(async () => {
    try {
      const respuesta = await fetch(RUTA, { cache: "no-store" });
      if (!respuesta.ok) return;
      const pendientes: CelebracionesPendientes = await respuesta.json();
      const nuevos: Paso[] = [];
      const libres = (prefijo: string, ids: number[]) => ids.every((id) => !enCola.current.has(`${prefijo}${id}`));
      const reservar = (prefijo: string, ids: number[]) => ids.forEach((id) => enCola.current.add(`${prefijo}${id}`));
      // La semana de bienvenida abre la cola (2026-12-05).
      if (pendientes.bienvenida && !enCola.current.has("bienvenida")) {
        enCola.current.add("bienvenida");
        nuevos.push({ clave: "bienvenida", tipo: "bienvenida", bienvenida: pendientes.bienvenida });
      }
      const { rango } = pendientes;
      if (rango && libres("r", rango.ids)) {
        reservar("r", rango.ids);
        nuevos.push({ clave: `rango-${rango.ids.join("-")}`, tipo: "rango", rango });
        // Si el ascenso cambió la etapa del avatar, la figura nueva tiene su propio paso justo después. Se compara la
        // etapa de antes del primer ascenso pendiente con la del último: las recompensas que llegan son solo las del
        // último, y al subir varios rangos de una vez (4 → 6) la etapa nueva viene en uno intermedio (2026-12-03).
        const antes = etapaVisual(Math.max(1, rango.anterior));
        const ahora = etapaVisual(rango.numero);
        if (ahora > antes) {
          const avatar: DatosDeAvatar = {
            ids: rango.ids,
            numero: rango.numero,
            nombre: rango.nombre,
            antes,
            etapa: ahora,
            total: ETAPAS_VISUALES,
            proximo: proximoCambioDeEtapa(rango.numero),
          };
          nuevos.push({ clave: `avatar-${rango.ids.join("-")}`, tipo: "avatar", avatar });
        }
      }
      // Los roles ganados van después del rango y antes de las medallas: la medalla de rol es consecuencia del rol.
      const ganados = pendientes.rolesGanados;
      if (ganados && libres("rl", ganados.ids)) {
        reservar("rl", ganados.ids);
        nuevos.push({ clave: `rol-ganado-${ganados.ids.join("-")}`, tipo: "rol", rol: ganados });
      }
      const medallas = pendientes.medallas.filter((m) => libres("m", m.ids));
      if (medallas.length > 0) {
        medallas.forEach((m) => reservar("m", m.ids));
        nuevos.push({ clave: `medallas-${medallas.flatMap((m) => m.ids).join("-")}`, tipo: "medallas", medallas });
      }
      for (const ganado of pendientes.ganados ?? []) {
        if (enCola.current.has(`g${ganado.instanciaId}`)) continue;
        enCola.current.add(`g${ganado.instanciaId}`);
        nuevos.push({ clave: `ganado-${ganado.instanciaId}`, tipo: "ganado", ganado });
      }
      for (const sorpresa of pendientes.sorpresas ?? []) {
        if (enCola.current.has(`s${sorpresa.instanciaId}`)) continue;
        enCola.current.add(`s${sorpresa.instanciaId}`);
        nuevos.push({ clave: `sorpresa-${sorpresa.instanciaId}`, tipo: "sorpresa", sorpresa });
      }
      for (const nueva of pendientes.sorpresasNuevas ?? []) {
        if (enCola.current.has(`n${nueva.instanciaId}`)) continue;
        enCola.current.add(`n${nueva.instanciaId}`);
        nuevos.push({ clave: `sorpresa-nueva-${nueva.instanciaId}`, tipo: "sorpresaNueva", nueva });
      }
      // Los resultados del reto van antes que los objetos (si el premio no cupo, la decisión llega justo después de «¡Terminaste!»);
      // la ventana de inicio del día, al final de todo.
      const retos = pendientes.reto ?? [];
      const agregarReto = (reto: (typeof retos)[number]) => {
        const llave = `t${reto.momento}${reto.fecha}`;
        if (enCola.current.has(llave)) return;
        enCola.current.add(llave);
        nuevos.push({ clave: `reto-${reto.momento}-${reto.fecha}`, tipo: "reto", reto });
      };
      retos.filter((r) => r.momento !== "ventana").forEach(agregarReto);
      for (const objeto of pendientes.objetos ?? []) {
        if (enCola.current.has(`o${objeto.instanciaId}`)) continue;
        enCola.current.add(`o${objeto.instanciaId}`);
        nuevos.push({ clave: `objeto-${objeto.instanciaId}`, tipo: "objeto", objeto });
      }
      // Un rol perdido con objetos puestos avisa al final, antes de la ventana que abre el día.
      const perdidos = pendientes.rolesPerdidos;
      if (perdidos && libres("rl", perdidos.ids)) {
        reservar("rl", perdidos.ids);
        nuevos.push({ clave: `rol-perdido-${perdidos.ids.join("-")}`, tipo: "rol", rol: perdidos });
      }
      retos.filter((r) => r.momento === "ventana").forEach(agregarReto);
      agregar(nuevos);
    } catch {
      // Sin red no hay celebración: lo pendiente sale en la siguiente carga.
    }
  }, [agregar]);

  useEffect(() => {
    // La cola cambia después de la respuesta, no durante el efecto: es la suscripción a lo pendiente del servidor.
    void cargar();
    const alAviso = () => void cargar();
    // La racha que quedó esperando en otra visita (se cerró la pestaña en una pantalla de concentración).
    const guardada = rachaGuardada(usuarioId);
    if (guardada && !enCola.current.has("racha-guardada")) {
      enCola.current.add("racha-guardada");
      agregar([{ clave: "racha-guardada", tipo: "racha", racha: guardada }], true);
    }
    const alCrecerLaRacha = (evento: Event) => {
      const racha = (evento as CustomEvent<CambioDeRacha>).detail;
      if (racha) {
        guardarRacha(usuarioId, racha);
        agregar([{ clave: `racha-${Date.now()}`, tipo: "racha", racha }], true);
      }
      void cargar();
    };
    window.addEventListener(EVENTO_NOTIFICACIONES, alAviso);
    window.addEventListener(EVENTO_CELEBRACIONES, alAviso);
    window.addEventListener(EVENTO_CELEBRAR_RACHA, alCrecerLaRacha);
    return () => {
      window.removeEventListener(EVENTO_NOTIFICACIONES, alAviso);
      window.removeEventListener(EVENTO_CELEBRACIONES, alAviso);
      window.removeEventListener(EVENTO_CELEBRAR_RACHA, alCrecerLaRacha);
    };
  }, [cargar, agregar, usuarioId]);

  const terminar = useCallback(() => {
    setHechos(0);
    // Lo que llegue después, en una pantalla de concentración, vuelve a esperar con el chip.
    reiniciarLiberacion();
    const volver = origen.current;
    origen.current = null;
    // El foco vuelve a donde estaba, si sigue en la página (tras enviar un aporte ya no está).
    window.setTimeout(() => {
      if (volver?.isConnected) volver.focus();
    }, 0);
  }, []);

  const alSiguiente = useCallback(() => {
    const [actual, ...resto] = colaRef.current;
    if (!actual) return;
    // El rango no se marca visto mientras falte su paso del avatar: si la página se recarga entre los dos, vuelven a salir.
    if (!(actual.tipo === "rango" && resto[0]?.tipo === "avatar")) marcarVistas([actual]);
    if (actual.tipo === "racha") olvidarRacha();
    setCola(resto);
    if (resto.length === 0) terminar();
    else setHechos((h) => h + 1);
  }, [terminar]);

  const alCerrar = useCallback(() => {
    marcarVistas(colaRef.current);
    if (colaRef.current.some((p) => p.tipo === "racha")) olvidarRacha();
    setCola([]);
    terminar();
  }, [terminar]);

  const alMostrarse = useCallback((clave: string) => {
    pasoVisto.current = clave;
  }, []);

  const enEspera = useSyncExternalStore(suscribirAVentanas, hayQueEsperar, () => false);

  // El chip de la barra superior: cuántas esperan por estar en una pantalla de concentración, y cuáles.
  const porConcentracion = useSyncExternalStore(suscribirAVentanas, esperaPorConcentracion, () => false);
  useEffect(() => {
    const guardadas = porConcentracion && cola.length > 0;
    publicarEspera(
      guardadas
        ? { cantidad: cola.length, nombres: [...new Set(cola.flatMap((p) => NOMBRE_EN_EL_CHIP[p.tipo] ?? []))] }
        : { cantidad: 0, nombres: [] },
    );
  }, [cola, porConcentracion]);

  const actual = cola[0];
  // En espera, la cola se guarda (no se pierde ni se marca vista).
  if (!actual || enEspera) return null;
  const total = hechos + cola.length;
  const paso = total > 1 ? T.paso(hechos + 1, total) : null;
  const siguiente = textoDeSiguiente(cola[1]);
  const comunes = { paso, siguiente, alSiguiente, alCerrar };

  return (
    <EnfoqueDeCelebraciones.Provider value={enfoque}>
      <Ventana key={actual.clave} clave={actual.clave} tipo={actual.tipo} alMostrarse={alMostrarse} alEscapar={alCerrar}>
        {actual.tipo === "bienvenida" && <CelebracionDeBienvenida datos={actual.bienvenida} paso={paso} alSiguiente={alSiguiente} />}
        {actual.tipo === "racha" && <CelebracionDeRacha racha={actual.racha} {...comunes} />}
        {actual.tipo === "rango" && <CelebracionDeRango rango={actual.rango} {...comunes} />}
        {actual.tipo === "avatar" && <CelebracionDeAvatar datos={actual.avatar} {...comunes} />}
        {actual.tipo === "rol" && <CelebracionDeRol datos={actual.rol} paso={paso} alSiguiente={alSiguiente} />}
        {actual.tipo === "medallas" && <CelebracionDeMedallas medallas={actual.medallas} {...comunes} />}
        {actual.tipo === "ganado" && <CelebracionDeObjetoGanado datos={actual.ganado} {...comunes} />}
        {actual.tipo === "sorpresa" && <CelebracionDeSorpresa datos={actual.sorpresa} paso={paso} alSiguiente={alSiguiente} />}
        {actual.tipo === "sorpresaNueva" && <CelebracionDeSorpresaNueva datos={actual.nueva} paso={paso} alSiguiente={alSiguiente} />}
        {actual.tipo === "objeto" && <CelebracionDeObjeto datos={actual.objeto} paso={paso} alSiguiente={alSiguiente} />}
        {actual.tipo === "reto" && <CelebracionDelReto datos={actual.reto} paso={paso} alSiguiente={alSiguiente} />}
      </Ventana>
    </EnfoqueDeCelebraciones.Provider>
  );
}
