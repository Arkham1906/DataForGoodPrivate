"use client";

// Lista de /reportes-y-apelaciones del panel (2026-12-05, a pedido del usuario: junta los reportes de supervisores
// —antes /tickets— y las apelaciones —antes /apelaciones— y los muestra como conversación). Cada caso es un renglón
// que se despliega con su conversación (components/sistema/Conversacion): lo que pidió el supervisor o apeló la persona
// a la izquierda y tu respuesta a la derecha. Si está pendiente, se responde ahí mismo, al pie, como en un chat:
// reportes con "Aprobar" / "Rechazar" (resolverTicketDelPanel, lib/tickets/acciones.ts) y apelaciones con
// "Aceptar apelación" / "No procede" (resolverApelacionDelPanel, lib/apelaciones/acciones.ts). Las reglas no cambiaron:
// una sola respuesta por caso y es final; los dos preguntan antes (components/sistema/useConfirmacion).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import Button from "@/components/sistema/Button";
import { CajaDeRespuesta, Contexto, Conversacion, Mensaje } from "@/components/sistema/Conversacion";
import { ListaDeRenglones, RenglonDesplegable } from "@/components/sistema/Renglones";
import Tag from "@/components/sistema/Tag";
import { MarcaDelUsuario } from "@/components/pendientes/PendientesDelUsuario";
import { useConfirmacion } from "@/components/sistema/useConfirmacion";
import { resolverApelacionDelPanel } from "@/lib/apelaciones/acciones";
import {
  NOMBRE_DE_DECISION,
  NOMBRE_DE_ESTADO,
  RESPUESTA_MAXIMA,
  RESPUESTA_MINIMA,
  efectoDeAceptar,
  tituloDeDecision,
  type DecisionApelada,
  type EstadoDeApelacion,
} from "@/lib/apelaciones/reglas";
import { resolverTicketDelPanel } from "@/lib/tickets/acciones";
import {
  NOMBRE_DE_ESTADO_DE_TICKET,
  RESPUESTA_MAXIMA_DE_TICKET,
  RESPUESTA_MINIMA_DE_TICKET,
  type EstadoDeTicket,
  type TipoDeTicket,
} from "@/lib/tickets/reglas";

export type ReporteParaPanel = {
  clase: "reporte";
  id: string;
  tipo: TipoDeTicket;
  estado: EstadoDeTicket;
  supervisor: { id: string | null; nombre: string };
  persona: { id: string; nombre: string } | null;
  campana: { id: string; nombre: string } | null;
  pedido: string;
  motivo: string | null;
  origen: "sanciones" | "reportes" | "rechazo" | null;
  reportes: number;
  fechaTexto: string;
  resueltoTexto: string | null;
  respuesta: string | null;
};

export type ApelacionParaPanel = {
  clase: "apelacion";
  id: string;
  estado: EstadoDeApelacion;
  decision: DecisionApelada;
  decisionTexto: string;
  motivo: string;
  respuesta: string | null;
  fechaTexto: string;
  resueltoTexto: string | null;
  persona: { id: string; nombre: string };
  sigueVigente: boolean;
};

export type CasoParaPanel = ReporteParaPanel | ApelacionParaPanel;

const TONO: Record<EstadoDeTicket | EstadoDeApelacion, "warn" | "ok" | "danger"> = {
  pendiente: "warn",
  aprobado: "ok",
  aceptada: "ok",
  rechazado: "danger",
  rechazada: "danger",
};

const ORIGEN: Record<"sanciones" | "reportes" | "rechazo", string> = {
  sanciones: "desde Sanciones",
  reportes: "al resolver reportes",
  rechazo: "al rechazar su campaña",
};

const CLASE_TEXTAREA =
  "w-full rounded border border-system-300 bg-white px-3.5 py-2.5 text-sm text-system-900 outline-none transition-colors focus:border-brand-600";
const CLASE_ENLACE = "font-semibold text-brand-600 hover:underline";

/* ── reporte de supervisor ─────────────────────────────────────────────────────── */

function ResponderReporte({ t }: { t: ReporteParaPanel }) {
  const router = useRouter();
  const id = useId();
  const [respuesta, setRespuesta] = useState("");
  const { pedirConfirmacion, ventana, ocupado } = useConfirmacion();
  const largo = respuesta.trim().length;
  const sobre = t.persona ? t.persona.nombre : `«${t.campana?.nombre ?? "la campaña"}»`;

  function aprobar() {
    pedirConfirmacion({
      pregunta: `¿Seguro que quieres aprobar: ${t.pedido.toLowerCase()} para ${sobre}?`,
      detalle: (
        <>
          <p>
            {t.tipo === "sancion"
              ? `Se aplica ahora a ${sobre} con el motivo que escribió el supervisor, y se le avisa.${t.reportes > 0 ? " Los reportes ligados quedan resueltos." : ""} Si es una suspensión o un baneo, deja de poder entrar.`
              : t.pedido.startsWith("Publicar")
                ? "Los aportes aprobados de la campaña quedan disponibles para cualquiera en Datos abiertos; se avisa a quien la organiza y a quienes aportaron."
                : "Los datos no se publican y quien organiza la campaña recibe el motivo."}
          </p>
          <p>{t.supervisor.nombre} recibe el aviso. No se puede deshacer desde aquí.</p>
        </>
      ),
      textoConfirmar: "Sí, aprobar",
      textoOcupado: "Aprobando…",
      accion: () => resolverTicketDelPanel(t.id, true, ""),
      alTerminar: () => router.refresh(),
    });
  }

  function rechazar() {
    pedirConfirmacion({
      pregunta: `¿Seguro que quieres rechazar el reporte de ${t.supervisor.nombre}?`,
      detalle: (
        <p>
          No se aplica nada. {t.supervisor.nombre} recibe tu respuesta
          {t.reportes > 0 ? " y los reportes vuelven a su bandeja" : ""}
          {t.tipo === "datos_abiertos" ? " y puede volver a decidir sobre los datos" : ""}. No se puede deshacer.
        </p>
      ),
      textoConfirmar: "Sí, rechazar",
      textoOcupado: "Guardando…",
      peligro: true,
      accion: () => resolverTicketDelPanel(t.id, false, respuesta),
      alTerminar: () => router.refresh(),
    });
  }

  return (
    <CajaDeRespuesta>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-system-900">
        Responder a {t.supervisor.nombre}{" "}
        <span className="font-normal text-system-500">(el mensaje es obligatorio si rechazas; al aprobar no se envía)</span>
      </label>
      <textarea
        id={id}
        value={respuesta}
        onChange={(e) => setRespuesta(e.target.value)}
        maxLength={RESPUESTA_MAXIMA_DE_TICKET}
        rows={2}
        placeholder="Escribe por qué no se aprueba. El supervisor lo lee tal cual."
        className={CLASE_TEXTAREA}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-[12px] ${largo < RESPUESTA_MINIMA_DE_TICKET ? "text-system-500" : "text-success-700"}`}>
          {largo} / {RESPUESTA_MINIMA_DE_TICKET} caracteres mínimos para rechazar
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="danger" disabled={ocupado || largo < RESPUESTA_MINIMA_DE_TICKET} onClick={rechazar}>
            Rechazar
          </Button>
          <Button size="sm" variant="primary" disabled={ocupado} onClick={aprobar}>
            Aprobar
          </Button>
        </div>
      </div>
      {ventana}
    </CajaDeRespuesta>
  );
}

function ConversacionDeReporte({ t }: { t: ReporteParaPanel }) {
  return (
    <>
      {/* Los enlaces van aquí: dentro del botón del renglón no cabe un enlace. */}
      <p className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-system-600">
        {t.persona ? (
          <Link href={`/usuarios/${t.persona.id}`} className={CLASE_ENLACE}>
            Ver ficha de {t.persona.nombre}
          </Link>
        ) : null}
        {t.campana ? (
          <Link href={`/supervisar/${t.campana.id}`} className={CLASE_ENLACE}>
            Ver la campaña «{t.campana.nombre}»
          </Link>
        ) : null}
        {t.supervisor.id ? (
          <Link href={`/usuarios/supervisores/${t.supervisor.id}`} className={CLASE_ENLACE}>
            Ver la actividad de {t.supervisor.nombre}
          </Link>
        ) : null}
      </p>

      <Conversacion etiqueta={`Conversación con ${t.supervisor.nombre}`}>
        <Mensaje de="ellos" autor={`${t.supervisor.nombre} (supervisor)`} cuando={t.fechaTexto}>
          <span className="font-semibold">
            Pide: {t.pedido}
            {t.persona ? ` para ${t.persona.nombre}` : ""}
            {t.campana ? ` en «${t.campana.nombre}»` : ""}
          </span>
          {t.origen || t.reportes > 0 ? (
            <span className="mt-0.5 block text-[12px] text-system-500">
              {[t.origen ? `Lo pidió ${ORIGEN[t.origen]}` : null, t.reportes > 0 ? `${t.reportes} ${t.reportes === 1 ? "reporte ligado" : "reportes ligados"}` : null]
                .filter(Boolean)
                .join(" · ")}
            </span>
          ) : null}
          {t.motivo ? (
            <span className="mt-2 block">
              <span className="block text-[12px] font-semibold text-system-600">
                {t.tipo === "sancion" ? "Motivo (lo leerá la persona):" : "Motivo para no publicar:"}
              </span>
              «{t.motivo}»
            </span>
          ) : null}
        </Mensaje>

        {t.estado !== "pendiente" ? (
          <Mensaje de="tu" autor="Tú" cuando={t.resueltoTexto}>
            <span className="font-semibold">{t.estado === "aprobado" ? "Aprobado: se aplicó tal cual." : "Rechazado: no se aplicó."}</span>
            {t.respuesta ? <span className="mt-1 block">{t.respuesta}</span> : null}
          </Mensaje>
        ) : null}
      </Conversacion>

      {t.estado === "pendiente" ? <ResponderReporte t={t} /> : null}
    </>
  );
}

/* ── apelación ─────────────────────────────────────────────────────────────── */

function ResponderApelacion({ a }: { a: ApelacionParaPanel }) {
  const router = useRouter();
  const id = useId();
  const [respuesta, setRespuesta] = useState("");
  const { pedirConfirmacion, ventana, ocupado } = useConfirmacion();
  const largo = respuesta.trim().length;
  const corta = largo < RESPUESTA_MINIMA;

  function resolver(aceptar: boolean) {
    pedirConfirmacion(
      aceptar
        ? {
            pregunta: `¿Seguro que quieres aceptar la apelación de ${a.persona.nombre}?`,
            detalle: (
              <>
                <p>{a.sigueVigente ? efectoDeAceptar(a.decision.clase) : "La decisión ya no está en pie (se levantó o terminó): solo queda constancia."}</p>
                <p>{a.persona.nombre} recibe tu respuesta. No se puede deshacer.</p>
              </>
            ),
            textoConfirmar: "Sí, aceptar",
            textoOcupado: "Aceptando…",
            accion: () => resolverApelacionDelPanel(a.id, true, respuesta),
            alTerminar: () => router.refresh(),
          }
        : {
            pregunta: `¿Seguro que quieres rechazar la apelación de ${a.persona.nombre}?`,
            detalle: (
              <p>
                La decisión se mantiene y {a.persona.nombre} recibe tu respuesta. No puede volver a apelarla. No se puede
                deshacer.
              </p>
            ),
            textoConfirmar: "Sí, no procede",
            textoOcupado: "Guardando…",
            peligro: true,
            accion: () => resolverApelacionDelPanel(a.id, false, respuesta),
            alTerminar: () => router.refresh(),
          },
    );
  }

  return (
    <CajaDeRespuesta>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-system-900">
        Responder a {a.persona.nombre}
      </label>
      <textarea
        id={id}
        value={respuesta}
        onChange={(e) => setRespuesta(e.target.value)}
        maxLength={RESPUESTA_MAXIMA}
        rows={3}
        placeholder="Explica por qué la aceptas o por qué no procede. La persona lo lee tal cual."
        className={CLASE_TEXTAREA}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-[12px] ${corta ? "text-system-500" : "text-success-700"}`}>
          {largo} / {RESPUESTA_MINIMA} caracteres mínimos
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="danger" disabled={ocupado || corta} onClick={() => resolver(false)}>
            No procede
          </Button>
          <Button size="sm" variant="primary" disabled={ocupado || corta} onClick={() => resolver(true)}>
            Aceptar apelación
          </Button>
        </div>
      </div>
      {ventana}
    </CajaDeRespuesta>
  );
}

function ConversacionDeApelacion({ a }: { a: ApelacionParaPanel }) {
  return (
    <>
      <p className="mb-3 text-[12px]">
        <Link href={`/usuarios/${a.persona.id}`} className={CLASE_ENLACE}>
          Ver ficha de {a.persona.nombre}
        </Link>
      </p>

      <Conversacion etiqueta={`Conversación con ${a.persona.nombre}`}>
        <Contexto>
          <span className="font-semibold text-system-900">Decisión apelada: {tituloDeDecision(a.decision)}</span>
          <span className="block text-[12px] text-system-500">
            {a.decisionTexto} · la tomó {a.decision.aplicadaPor}
          </span>
          <span className="mt-1 block">«{a.decision.motivo || "No se registró un motivo."}»</span>
        </Contexto>

        <Mensaje de="ellos" autor={a.persona.nombre} cuando={`apeló el ${a.fechaTexto}`}>
          {a.motivo}
        </Mensaje>

        {a.estado !== "pendiente" ? (
          <Mensaje de="tu" autor="Tú" cuando={a.resueltoTexto}>
            <span className="font-semibold">
              {a.estado === "aceptada" ? "Aceptada: se deshizo la decisión." : "No procede: la decisión se mantiene."}
            </span>
            {a.respuesta ? <span className="mt-1 block">{a.respuesta}</span> : null}
          </Mensaje>
        ) : null}
      </Conversacion>

      {a.estado === "pendiente" ? (
        <>
          {!a.sigueVigente && (
            <p className="mt-3 text-[12.5px] text-warning-800">
              Esta decisión ya no está en pie (se levantó o terminó) mientras esperaba: aceptar solo deja constancia.
            </p>
          )}
          <ResponderApelacion a={a} />
        </>
      ) : null}
    </>
  );
}

/* ── lista ─────────────────────────────────────────────────────────────────── */

function clave(c: CasoParaPanel) {
  return `${c.clase}-${c.id}`;
}

/** Los pendientes empiezan abiertos, para responder sin buscar el botón; los resueltos, cerrados. */
export default function ListaDeReportesYApelaciones({ casos }: { casos: CasoParaPanel[] }) {
  // Solo se guardan los que se abrieron o cerraron a mano: así uno pendiente que llega en vivo también sale abierto.
  const [cambiados, setCambiados] = useState<Set<string>>(new Set());
  const abierto = (c: CasoParaPanel) => (c.estado === "pendiente") !== cambiados.has(clave(c));
  const alternar = (k: string) =>
    setCambiados((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(k)) nuevo.delete(k);
      else nuevo.add(k);
      return nuevo;
    });

  return (
    <ListaDeRenglones etiqueta="Reportes de supervisores y apelaciones">
      {casos.map((c) =>
        c.clase === "reporte" ? (
          <RenglonDesplegable
            key={clave(c)}
            abierto={abierto(c)}
            alAlternar={() => alternar(clave(c))}
            idPanel={`caso-${clave(c)}`}
            titulo={<>{c.pedido}<MarcaDelUsuario claves={[`ticket-${c.id}`]} className="ml-2 align-middle" /></>}
            rotulo="Reporte de supervisor"
            detalles={[
              c.tipo === "sancion" ? "Sanción" : "Datos abiertos",
              c.persona ? `Para ${c.persona.nombre}` : null,
              c.campana ? `«${c.campana.nombre}»` : null,
              `De ${c.supervisor.nombre}`,
              `El ${c.fechaTexto}`,
            ]}
            lateral={<Tag tone={TONO[c.estado]}>{NOMBRE_DE_ESTADO_DE_TICKET[c.estado]}</Tag>}
          >
            <ConversacionDeReporte t={c} />
          </RenglonDesplegable>
        ) : (
          <RenglonDesplegable
            key={clave(c)}
            abierto={abierto(c)}
            alAlternar={() => alternar(clave(c))}
            idPanel={`caso-${clave(c)}`}
            titulo={<>{`${c.persona.nombre} apela: ${tituloDeDecision(c.decision)}`}<MarcaDelUsuario claves={[`apelacion-${c.id}`]} className="ml-2 align-middle" /></>}
            rotulo="Apelación"
            detalles={[NOMBRE_DE_DECISION[c.decision.clase], `El ${c.fechaTexto}`]}
            lateral={<Tag tone={TONO[c.estado]}>{NOMBRE_DE_ESTADO[c.estado]}</Tag>}
          >
            <ConversacionDeApelacion a={c} />
          </RenglonDesplegable>
        ),
      )}
    </ListaDeRenglones>
  );
}
