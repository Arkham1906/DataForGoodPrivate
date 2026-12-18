// Tarjeta de misiones de un periodo en /progreso/misiones (2026-11-04; diseño v10, RF-GAM-40, 41, 75): cuándo empieza y
// termina el periodo, cada misión con su avance y su recompensa. El estado se dice con texto, no solo con color.
// Sin estado: Server Component.
//
// 2026-11-19 (SRS v1.4: RF-GAM-43, 122; lienzo «Misiones: Envía/Logra, dificultad y recompensa», aprobado): la recompensa
// va con su ícono (EXP, protector o potenciador), una línea dice
// cuándo cuenta la misión. 2026-11-20: protector y potenciador con su glifo aprobado (escudo naranja, frasco azul).
// 2026-12-03: tarjeta en una línea y sin la línea «Válidas: …» (lienzo «4. Misiones», pedido del Dr.).
// 2026-12-04: sin misiones difíciles (se retiran) y con la misión sorpresa como 4.ª tarjeta semanal.

import TarjetaDeSeccion from "@/components/ui/TarjetaDeSeccion";
import TituloDeSeccion from "@/components/ui/TituloDeSeccion";
import type { ReactNode } from "react";
import Link from "next/link";
import Tag from "@/components/ui/Tag";
import type { GrupoDeMisiones as DatosDelGrupo, MisionVigente } from "@/lib/gamificacion/misiones";
import type { MedidaDeMision } from "@/lib/gamificacion/misiones-reglas";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { BASE_PATH } from "@/lib/base-path";
import { Icono, TRAZOS } from "./celebraciones/piezas";
import BarraDeAvance from "./BarraDeAvance";
import IconoDeMision from "./IconoDeMision";
import { GlifoDeObjeto } from "./ObjetoDeInventario";

const T = TEXTOS.misiones;
const I = TEXTOS.inventario;

// Iconos de prueba de la tabla 4.5 (Lucide, como en el diseño).
const DOCUMENTO = "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8l6 6v12a2 2 0 0 1-2 2zM14 2v6h6M16 13H8M16 17H8";
const CALENDARIO = "M8 2v3M16 2v3M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM3 9h18";
const BRUJULA = "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM16.2 7.8l-2 6.4-6.4 2 2-6.4z";
const ICONOS: Record<MedidaDeMision, string> = {
  aportes: DOCUMENTO,
  dias_distintos: CALENDARIO,
  dias_seguidos: CALENDARIO,
  tipos_distintos: "M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3",
  campanas_distintas: BRUJULA,
  campanas_nuevas: BRUJULA,
  tematicas_distintas: BRUJULA,
  tematicas_nuevas: BRUJULA,
  inscripciones: DOCUMENTO,
  cuotas_completadas: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  campanas_guardadas: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z",
};

// EXP, enviar y aceptado (Lucide); protector y potenciador, su glifo (ObjetoDeInventario).
const ESTRELLA = "M12 3l1.9 5.8L20 10.7l-5.1 3.7L16.8 21 12 17.3 7.2 21l1.9-6.6L4 10.7l6.1-1.9z";
const ICONO_DE_CUENTA = {
  envio: "M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z",
  aceptacion: "M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4L12 14l-3-3",
} as const;
const CLASE_DE_RECOMPENSA = {
  exp: "border-brand-200 bg-brand-50 text-brand-800",
  protector: "border-brand-300 bg-brand-100 text-brand-800",
  potenciador: "border-brand-300 bg-brand-100 text-brand-800",
} as const;

function IconoDeRecompensa({ tipo }: { tipo: "exp" | "potenciador" | "protector" }) {
  return tipo === "exp" ? (
    <Trazo d={ESTRELLA} className="h-[15px] w-[15px]" />
  ) : (
    <GlifoDeObjeto objeto={tipo} className="h-[15px] w-[15px]" />
  );
}

function Trazo({ d, className }: { d: string; className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/** La recompensa de una misión completada: lo que recibió, o qué pasó con su objeto (2026-11-19). */
function recompensaCompletada(mision: MisionVigente): { tipo: "exp" | "potenciador" | "protector"; texto: string; clase: string } | null {
  if (!mision.recompensa || !mision.tipoDeRecompensa) return null;
  const recibida = "border-success-200 bg-success-50 text-success-800";
  const neutra = "border-system-300 bg-white text-system-600";
  const tipo = mision.tipoDeRecompensa;
  if (mision.objeto === "pendiente") return { tipo, texto: I.tarjeta.pendiente(mision.recompensa), clase: neutra };
  if (mision.objeto === "perdida") return { tipo, texto: I.tarjeta.perdida(mision.recompensa), clase: neutra };
  if (mision.objeto === "cambiada" && tipo !== "exp") {
    const otro = tipo === "protector" ? "potenciador" : "protector";
    return { tipo: otro, texto: I.tarjeta.cambiada(I.nombre(otro)), clase: recibida };
  }
  return { tipo, texto: T.recibiste(mision.recompensa), clase: recibida };
}

function Mision({ mision, esReto = false }: { mision: MisionVigente; esReto?: boolean }) {
  const { completada, objetivo, progreso } = mision;
  const hecha = completada ? recompensaCompletada(mision) : null;
  const recompensa =
    !completada && mision.recompensa && mision.tipoDeRecompensa
      ? { tipo: mision.tipoDeRecompensa, texto: T.recompensa(mision.recompensa), clase: CLASE_DE_RECOMPENSA[mision.tipoDeRecompensa] }
      : hecha;
  // Tarjeta limpia (2026-12-03, lienzo «Misiones · propuesta», pedido del Dr.): ícono, nombre y recompensa en una línea;
  // debajo la barra, «2/3» y un ícono de cómo cuenta (avión: al enviar; palomita: al aceptarse) con su texto para lector
  // de pantalla y al pasar el cursor. El estado del objeto (recibido, cambiado, perdido) solo con la misión completada.
  return (
    // 2026-12-17 (pedido del Dr.): cada reto en su propia tarjeta, separada de las demás, con el mismo acomodo horizontal.
    <li className="grid grid-cols-[44px_1fr_auto] items-center gap-x-3.5 gap-y-2 rounded-lg border border-system-200 bg-white p-3.5">
      <span className="row-span-2 self-start">
        <IconoDeMision clave={mision.clave} completada={completada} respaldo={ICONOS[mision.mide]} />
      </span>
      <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <strong className="text-sm text-system-900">{mision.nombre}</strong>
      </p>
      {recompensa ? (
        <span className={`inline-flex items-center gap-1.5 justify-self-end whitespace-nowrap rounded-pill border py-1 pl-2 pr-2.5 text-12 font-bold ${recompensa.clase}`}>
          <IconoDeRecompensa tipo={recompensa.tipo} />
          {recompensa.texto}
        </span>
      ) : (
        <span />
      )}
      <div className="col-span-2 col-start-2 flex items-center gap-2.5">
        <BarraDeAvance progreso={progreso} objetivo={objetivo} completada={completada} />
        {completada ? (
          <span className="whitespace-nowrap text-12 font-bold text-success-800">{esReto ? T.completado : T.completada}</span>
        ) : (
          <span className="whitespace-nowrap font-mono text-12 font-extrabold text-system-700">
            <span className="sr-only">{T.avance(progreso, objetivo)}</span>
            <span aria-hidden="true">
              {progreso}/{objetivo}
            </span>
          </span>
        )}
        {!completada && mision.cuenta !== "accion" && (
          <span className="inline-flex shrink-0 text-system-600" title={T.cuenta[mision.cuenta]}>
            <Trazo d={ICONO_DE_CUENTA[mision.cuenta]} className="h-4 w-4" />
            <span className="sr-only">{T.cuenta[mision.cuenta]}</span>
          </span>
        )}
      </div>
    </li>
  );
}

/**
 * Misión sorpresa (2026-12-04; lienzo «4. Misiones»): tarjeta dorada, la 4.ª de las semanales. Sin completar da una
 * pista en la voz del objeto y dice en qué lugar del avatar va; nunca nombra el objeto (RNF-GAM-14). Completada, lo
 * revela y lleva al avatar.
 */
function Sorpresa({ mision, quedan }: { mision: MisionVigente; quedan: string | null }) {
  const datos = mision.sorpresa;
  if (!datos) return null;
  const S = T.sorpresa;
  const { completada, objetivo, progreso } = mision;
  const faltan = objetivo - progreso;
  return (
    <li className="list-none rounded-lg border border-brand-200 bg-brand-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="inline-flex items-center gap-2 text-12 font-bold text-brand-800">
          <Icono trazo={TRAZOS.regalo} className="h-[18px] w-[18px]" />
          {completada ? `${S.etiqueta} · ${T.completado.toLowerCase()}` : S.etiqueta}
        </p>
        {!completada && quedan && <span className="rounded-pill bg-white px-2.5 py-0.5 text-12 font-bold text-brand-800">{S.quedan(quedan)}</span>}
      </div>
      {completada && datos.descubierto ? (
        <>
          <h3 className="mt-1.5 text-base font-extrabold text-system-900">{S.descubriste(datos.descubierto.quien)}</h3>
          <Link
            href="/progreso/avatar"
            className="mt-1 inline-flex min-h-11 items-center text-13 font-bold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 md:min-h-0"
          >
            {S.verEnAvatar}
          </Link>
          <p className="mt-1 text-12 text-system-700">
            {mision.nombre} · {progreso}/{objetivo}
          </p>
        </>
      ) : (
        <>
          <h3 className="mt-1.5 text-14 font-extrabold text-system-900">{mision.nombre}</h3>
          <p className="mt-1.5 text-13 text-system-800">
            <span className="block text-12 font-semibold text-brand-800">{S.pistaDelObjeto}</span>
            <span className="italic">«{datos.pista}»</span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="text-12 font-semibold text-brand-800">{S.lugar[datos.ranura]}</span>
            <div className="flex min-w-[120px] flex-1 items-center gap-2.5">
              <BarraDeAvance progreso={progreso} objetivo={objetivo} completada={false} />
              <span className="whitespace-nowrap font-mono text-12 font-extrabold text-system-700">
                <span className="sr-only">{T.avance(progreso, objetivo)}</span>
                <span aria-hidden="true">
                  {progreso}/{objetivo}
                </span>
              </span>
              {mision.cuenta !== "accion" && (
                <span className="inline-flex shrink-0 text-system-600" title={T.cuenta[mision.cuenta]}>
                  <Trazo d={ICONO_DE_CUENTA[mision.cuenta]} className="h-4 w-4" />
                  <span className="sr-only">{T.cuenta[mision.cuenta]}</span>
                </span>
              )}
            </div>
          </div>
          {progreso > 0 && faltan === 1 && <p className="mt-2 text-12 font-semibold text-brand-800">{S.faltaUno}</p>}
        </>
      )}
    </li>
  );
}

/** Avance del reto semanal (los círculos de la tarjeta del Reto del día) y lo que da completarlo. */
/** Con `dragon` (rol semanal vigente, 2026-12-17) la franja muestra al dragón que ya vuela con el avatar. */
function FranjaDelRetoSemanal({ hechas, total, dragon = false }: { hechas: number; total: number; dragon?: boolean }) {
  return (
    <div className="mt-1.5 rounded-lg bg-system-50 px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`grid h-[22px] w-[22px] place-items-center rounded-full text-11 font-extrabold ${i < hechas ? "bg-success-700 text-white" : "bg-system-200 text-system-600"}`}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <p className="flex items-center gap-2 text-12 text-system-700">
          {dragon && (
            // eslint-disable-next-line @next/next/no-img-element -- icono del objeto, el mismo de la ayuda de los retos semanales
            <img src={`${BASE_PATH}/api/avatar/iconos/dragon`} alt="" width={32} height={32} className="-my-1.5 h-8 w-8 shrink-0" />
          )}
          <span>
            <strong className="text-base text-system-900">{hechas}</strong> de {total} completados esta semana
            {dragon && ` · ${T.dragonVuela}`}
          </span>
        </p>
      </div>
    </div>
  );
}

export default function GrupoDeMisiones({
  id,
  titulo,
  grupo,
  etiquetaDelPlazo = "Se renuevan en",
  ayuda,
  retoSemanal = false,
  dragon = false,
}: {
  id: string;
  titulo: string;
  grupo: DatosDelGrupo;
  /** Las de inicio no se renuevan: terminan con la semana de bienvenida (2026-11-18). */
  etiquetaDelPlazo?: string;
  /** Íconos de información junto al título. */
  ayuda?: ReactNode;
  /** Reto semanal (2026-12-15): franja de avance y de recompensa bajo el título. */
  retoSemanal?: boolean;
  /** Rol semanal vigente: el dragón vuela con el avatar (se muestra en la franja). */
  dragon?: boolean;
}) {
  const normales = grupo.misiones.filter((m) => !m.sorpresa);
  const hechas = normales.filter((m) => m.completada).length;
  return (
    <TarjetaDeSeccion aria-labelledby={id} className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* «Válidas: …» se quitó (2026-12-03): «Se renuevan en…» ya dice cuándo terminan. */}
        <TituloDeSeccion id={id} ayuda={ayuda}>
          {titulo}
        </TituloDeSeccion>
        {grupo.seRenuevanEn && (
          <Tag tone="info">
            {etiquetaDelPlazo} {grupo.seRenuevanEn}
          </Tag>
        )}
      </div>
      {retoSemanal && normales.length > 0 && <FranjaDelRetoSemanal hechas={hechas} total={normales.length} dragon={dragon} />}
      {grupo.misiones.length === 0 ? (
        <p className="py-3 text-13 text-system-600">{retoSemanal ? "Por ahora no tienes retos aquí." : "Por ahora no tienes retos aquí."}</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {grupo.misiones.filter((m) => !m.sorpresa).map((m) => (
            <Mision key={m.id} mision={m} esReto={retoSemanal} />
          ))}
          {grupo.misiones.filter((m) => m.sorpresa).map((m) => (
            <Sorpresa key={m.id} mision={m} quedan={grupo.seRenuevanEn} />
          ))}
        </ul>
      )}
    </TarjetaDeSeccion>
  );
}
