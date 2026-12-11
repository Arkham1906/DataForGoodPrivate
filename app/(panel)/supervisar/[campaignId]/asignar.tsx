"use client";

// Recuadro "Asignar a un supervisor" de /supervisar/[campaignId] (2026-11-30, a pedido del usuario). Solo sale con la
// campaña en revisión y libre. La lista son los supervisores activos que la tienen en su alcance temático
// (opcionesDeAsignacion de lib/supervision/asignacion.ts, armada en el servidor), de quien tiene menos a su cargo al
// que más. Cada botón abre una ventana con el selector y confirma la invitación o asignación directa.
// Sin ninguno elegible, explica por qué y lleva a Usuarios › Especialidades, donde se arman los grupos de temáticas.

import Link from "next/link";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";

import Button from "@/components/sistema/Button";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { asignarSupervisorComoSuperUsuario, invitarSupervisorComoSuperUsuario } from "@/lib/supervision/acciones-root";
import type { SupervisorElegible } from "@/lib/supervision/asignacion";

const CLASE_SELECT =
  "min-h-[38px] w-full rounded border border-system-300 bg-white px-3 text-sm text-system-900 outline-none transition-colors focus:border-brand-600";

function textoDeCarga(n: number) {
  if (n === 0) return "sin campañas en revisión a su cargo";
  return n === 1 ? "1 campaña en revisión a su cargo" : `${n} campañas en revisión a su cargo`;
}

export default function AsignarSupervisor({
  campaignId,
  nombre,
  tematica,
  supervisores,
}: {
  campaignId: string;
  /** Nombre de la campaña, para la pregunta de confirmación. */
  nombre: string;
  tematica: string;
  supervisores: SupervisorElegible[];
}) {
  const router = useRouter();
  const id = useId();
  const [modo, setModo] = useState<"invitar" | "asignar" | null>(null);
  const [elegido, setElegido] = useState<string>("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);

  const temaTexto = tematica || "sin temática";

  if (supervisores.length === 0) {
    return (
      <section className="mb-5 rounded-lg border border-warning-200 bg-warning-50 p-4" aria-labelledby={`${id}-titulo`}>
        <h2 id={`${id}-titulo`} className="text-[13.5px] font-bold text-system-900">Asignar a un supervisor</h2>
        <p className="mt-1 text-[12.5px] text-system-700">
          Ningún supervisor activo tiene «{temaTexto}» entre las temáticas de su especialidad, así que no se le puede
          asignar a nadie. Agrega esta temática al grupo de una especialidad que tenga un supervisor, o dictamínala tú.
        </p>
        <Link
          href="/sistema/especialidades"
          className="mt-3 inline-flex rounded-pill border border-system-300 bg-white px-3.5 py-2 text-[12.5px] font-bold text-system-700 hover:border-brand-600 hover:text-brand-700"
        >
          Ir a Especialidades
        </Link>
      </section>
    );
  }

  const supervisor = supervisores.find((s) => String(s.id) === elegido) ?? null;

  function abrir(modoNuevo: "invitar" | "asignar") {
    setElegido("");
    setError(null);
    setHecho(null);
    setModo(modoNuevo);
  }

  async function confirmar() {
    if (!supervisor) {
      setError("Elige a quién invitar o asignarle la campaña.");
      return;
    }
    setOcupado(true);
    setError(null);
    try {
      const resultado = await (modo === "invitar"
        ? invitarSupervisorComoSuperUsuario(campaignId, supervisor.id)
        : asignarSupervisorComoSuperUsuario(campaignId, supervisor.id));
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      setModo(null);
      setHecho(resultado.mensaje);
      router.refresh();
    } catch {
      setError(modo === "invitar" ? "No se pudo enviar la invitación. Intenta de nuevo." : "No se pudo asignar la campaña. Intenta de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="mb-5 rounded-lg border border-system-200 bg-white p-4 shadow-sm" aria-labelledby={`${id}-titulo`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-[1_1_20rem]">
          <h2 id={`${id}-titulo`} className="text-[13.5px] font-bold text-system-900">Supervisor de la campaña</h2>
          <p className="mt-1 text-[12.5px] text-system-600 [overflow-wrap:anywhere]">
            Elige si quieres invitar a un supervisor compatible o asignarla directamente.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => abrir("invitar")} disabled={ocupado}>Invitar a participar en la campaña</Button>
          <Button size="sm" variant="secondary" onClick={() => abrir("asignar")} disabled={ocupado}>Asignar directamente</Button>
        </div>
      </div>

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
        <p className="mb-4 text-[13.5px] text-system-600">
          {modo === "invitar"
            ? "La campaña seguirá disponible mientras el supervisor invitado responde."
            : "La campaña quedará a su cargo de inmediato y recibirá un aviso para emitir su dictamen."}
        </p>

        <label htmlFor={`${id}-supervisor`} className="mb-2 block text-[15px] font-semibold text-system-900">
          Supervisor compatible <span className="text-error-700">*</span>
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
        <p className="mt-2 text-[12px] text-system-500">
          Solo se muestran supervisores activos con «{temaTexto}» en su especialidad.
        </p>
        {error && (
          <p role="alert" className="mt-2 text-[15px] text-error-700">
            {error}
          </p>
        )}
      </VentanaDeConfirmacion>
    </section>
  );
}
