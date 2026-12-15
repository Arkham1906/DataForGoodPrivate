"use client";

// Lista para elegir supervisor en las ventanas de /sistema/campanas/[id] (antes /supervisar/[campaignId]) (2026-12-11, a pedido del usuario: "pulir
// cómo se asigna una campaña a un supervisor"). Antes era un <select> con todo en una línea («Nombre · Especialidad ·
// N campañas en revisión a su cargo»), difícil de leer; ahora cada supervisor es una opción con su nombre, su
// especialidad y su carga, y se marca quién ya tiene una invitación pendiente para esta campaña (al invitar no se
// puede elegir: el servidor lo rechazaría). La usan asignar.tsx y cambiar-supervisor.tsx.

import type { SupervisorElegible } from "@/lib/supervision/asignacion";

export function textoDeCarga(n: number) {
  if (n === 0) return "Sin campañas en revisión a su cargo";
  return n === 1 ? "1 campaña en revisión a su cargo" : `${n} campañas en revisión a su cargo`;
}

export default function ElegirSupervisor({
  id,
  etiqueta,
  supervisores,
  elegido,
  onElegir,
  invitados,
  alInvitar,
  deshabilitado,
}: {
  id: string;
  etiqueta: string;
  supervisores: SupervisorElegible[];
  elegido: string;
  onElegir: (id: string) => void;
  /** Ids con una invitación pendiente para esta campaña. */
  invitados: number[];
  /** En la ventana de invitar, quien ya tiene invitación pendiente no se puede elegir. */
  alInvitar: boolean;
  deshabilitado: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-14 font-semibold text-system-900">
        {etiqueta} <span className="text-error-700">*</span>
        <span className="ml-1.5 font-mono text-12 font-normal text-system-500">({supervisores.length})</span>
      </legend>
      <p className="mb-2 text-12 text-system-500">Ordenados de quien tiene menos campañas en revisión a quien tiene más.</p>
      <div role="radiogroup" className="flex max-h-64 flex-col gap-1.5 overflow-y-auto pr-1">
        {supervisores.map((s) => {
          const invitado = invitados.includes(s.id);
          const bloqueado = deshabilitado || (alInvitar && invitado);
          const marcado = elegido === String(s.id);
          return (
            <label
              key={s.id}
              className={`flex min-w-0 items-start gap-3 rounded-md border px-3 py-2.5 text-13 transition-colors ${
                marcado ? "border-brand-600 bg-brand-50" : "border-system-200 bg-white"
              } ${bloqueado ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-brand-600"}`}
            >
              <input
                type="radio"
                name={`${id}-supervisor`}
                value={s.id}
                checked={marcado}
                disabled={bloqueado}
                onChange={() => onElegir(String(s.id))}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-system-900 [overflow-wrap:anywhere]">{s.nombre}</span>
                  {invitado && (
                    <span className="rounded-pill border border-warning-200 bg-warning-50 px-2 py-0.5 text-11 font-semibold text-warning-800">
                      Invitación pendiente
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-12 text-system-600">
                  {s.especialidad ?? "Sin especialidad"} · {textoDeCarga(s.enRevision)}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
