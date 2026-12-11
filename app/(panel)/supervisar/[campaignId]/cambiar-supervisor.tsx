"use client";

// Recuadro "Supervisor de la campaña" de /supervisar/[campaignId] (2026-12-09, a pedido del usuario: "el superusuario
// puede cambiar al supervisor de una campaña con motivo"). Sale cuando ya la supervisa alguien (un supervisor o el
// SuperUsuario), en cualquier estado. "Cambiar supervisor" abre una ventana con la lista de supervisores activos que
// tienen la temática en su alcance (opcionesDeCambio de lib/supervision/asignacion.ts, sin el creador ni el actual)
// y el motivo, obligatorio. Llama a cambiarSupervisorComoSuperUsuario; el error sale en la misma ventana.

import Link from "next/link";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";

import Button from "@/components/sistema/Button";
import { Textarea } from "@/components/ui/Input";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";
import { cambiarSupervisorComoSuperUsuario, invitarSupervisorComoSuperUsuario } from "@/lib/supervision/acciones-root";
import type { SupervisorElegible } from "@/lib/supervision/asignacion";

const CLASE_SELECT =
  "min-h-[38px] w-full rounded border border-system-300 bg-white px-3 text-sm text-system-900 outline-none transition-colors focus:border-brand-600";

function textoDeCarga(n: number) {
  if (n === 0) return "sin campañas en revisión a su cargo";
  return n === 1 ? "1 campaña en revisión a su cargo" : `${n} campañas en revisión a su cargo`;
}

export default function CambiarSupervisor({
  campaignId,
  nombre,
  status,
  tematica,
  actual,
  supervisores,
}: {
  campaignId: string;
  /** Nombre de la campaña, para el título de la ventana. */
  nombre: string;
  status: string;
  tematica: string;
  /** Quién la supervisa ahora: "el SuperUsuario" o el nombre del supervisor. */
  actual: string;
  supervisores: SupervisorElegible[];
}) {
  const router = useRouter();
  const id = useId();
  const [modo, setModo] = useState<"invitar" | "asignar" | null>(null);
  const [elegido, setElegido] = useState("");
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);

  const temaTexto = tematica || "sin temática";
  const supervisor = supervisores.find((s) => String(s.id) === elegido) ?? null;
  const enRevision = status === "en_revision";

  function abrir(modo: "invitar" | "asignar") {
    setElegido("");
    setMotivo("");
    setError(null);
    setHecho(null);
    setModo(modo);
  }

  async function confirmar() {
    if (!supervisor) {
      setError("Elige a quién pasarle la campaña.");
      return;
    }
    if (!motivo.trim()) {
      setError("Escribe el motivo del cambio.");
      return;
    }
    setOcupado(true);
    setError(null);
    try {
      const resultado = await (modo === "invitar"
        ? invitarSupervisorComoSuperUsuario(campaignId, supervisor.id, motivo)
        : cambiarSupervisorComoSuperUsuario(campaignId, supervisor.id, motivo));
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      setModo(null);
      setHecho(resultado.mensaje);
      router.refresh();
    } catch {
      setError(modo === "invitar" ? "No se pudo enviar la invitación. Intenta de nuevo." : "No se pudo cambiar el supervisor. Intenta de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="mb-5 rounded-lg border border-system-200 bg-white p-4 shadow-sm" aria-labelledby={`${id}-titulo`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-[1_1_20rem]">
          <h2 id={`${id}-titulo`} className="text-[13.5px] font-bold text-system-900">Supervisor de la campaña</h2>
          <p className="mt-0.5 text-[12.5px] text-system-600 [overflow-wrap:anywhere]">
            La supervisa <span className="font-semibold text-system-800">{actual}</span>. Puedes pasarla a otro supervisor
            que tenga «{temaTexto}» entre las temáticas de su especialidad, explicando el motivo.
          </p>
        </div>
        {supervisores.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => abrir("invitar")} disabled={ocupado}>Invitar a participar en la campaña</Button>
            <Button size="sm" variant="secondary" onClick={() => abrir("asignar")} disabled={ocupado}>Asignar directamente</Button>
          </div>
        )}
      </div>

      {supervisores.length === 0 && (
        <p className="mt-2 text-[12.5px] text-system-600">
          No hay otro supervisor activo con «{temaTexto}» en su especialidad, así que no se puede cambiar.{" "}
          <Link href="/sistema/especialidades" className="font-semibold text-brand-700 hover:underline">
            Ir a Especialidades
          </Link>
        </p>
      )}

      {hecho && (
        <p role="status" className="mt-2 text-[12.5px] font-semibold text-success-700">
          {hecho}
        </p>
      )}

      <VentanaDeConfirmacion
        abierto={modo !== null}
        titulo={modo === "invitar" ? `Invitar a supervisar «${nombre}»` : `Asignar directamente «${nombre}»`}
        textoConfirmar={modo === "invitar" ? "Enviar invitación" : "Asignar directamente"}
        textoOcupado={modo === "invitar" ? "Enviando…" : "Asignando…"}
        ocupado={ocupado}
        onCancelar={() => setModo(null)}
        onConfirmar={() => void confirmar()}
      >
        {modo === "invitar" ? (
          <p className="mb-4 text-[13.5px] text-system-600">La supervisión actual se mantiene hasta que la persona invitada acepte.</p>
        ) : <ul className="mb-4 flex list-disc flex-col gap-1.5 pl-5 text-[13.5px] leading-relaxed text-system-600">
          <li>
            {enRevision
              ? "El nuevo supervisor es quien la acepta o la rechaza."
              : "El nuevo supervisor atiende sus reportes y lo que quede por decidir (reanudarla o sus datos abiertos)."}
          </li>
          <li>
            {actual === "el SuperUsuario"
              ? "Al nuevo le llega un aviso con el motivo."
              : `A ${actual} y al nuevo les llega un aviso con el motivo; ${actual} deja de verla en su supervisión.`}
          </li>
          <li>Queda en la bitácora. Puedes volver a cambiarlo después.</li>
        </ul>}

        <label htmlFor={`${id}-supervisor`} className="mb-2 block text-[15px] font-semibold text-system-900">
          Nuevo supervisor <span className="text-error-700">*</span>
        </label>
        <select
          id={`${id}-supervisor`}
          value={elegido}
          onChange={(e) => {
            setElegido(e.target.value);
            setError(null);
          }}
          disabled={ocupado}
          className={CLASE_SELECT}
        >
          <option value="">Elige un supervisor ({supervisores.length})</option>
          {supervisores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre}
              {s.especialidad ? ` · ${s.especialidad}` : ""} · {textoDeCarga(s.enRevision)}
            </option>
          ))}
        </select>

        <label htmlFor={`${id}-motivo`} className="mb-2 mt-4 block text-[15px] font-semibold text-system-900">
          Motivo <span className="text-error-700">*</span>
        </label>
        <Textarea
          id={`${id}-motivo`}
          rows={4}
          maxLength={MAXIMO_MOTIVO_DE_SUPERVISION}
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value);
            setError(null);
          }}
          placeholder="Explica por qué cambia el supervisor"
          disabled={ocupado}
          required
        />
        {error && (
          <p role="alert" className="mt-2 text-[15px] text-error-700">
            {error}
          </p>
        )}
      </VentanaDeConfirmacion>
    </section>
  );
}
