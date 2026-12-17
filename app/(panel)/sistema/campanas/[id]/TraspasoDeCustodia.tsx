"use client";

// Gestión del traspaso de una campaña en custodia: invitar para que la persona decida o asignar de inmediato.

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { useConfirmacion } from "@/components/sistema/useConfirmacion";
import {
  asignarCampanaEnCustodiaComoSuperUsuario,
  cancelarInvitacionDeCustodiaComoSuperUsuario,
  invitarARecibirCampanaComoSuperUsuario,
} from "@/lib/supervision/acciones-root";

type Destinatario = {
  id: number;
  nombre: string;
  especialidad: string | null;
  organizacion: string | null;
  estado: string | null;
  municipio: string | null;
};

type Invitacion = {
  id: number;
  usuarioId: number;
  nombre: string;
  especialidad: string | null;
  estado: "invitado" | "aceptado" | "rechazado" | "cancelado";
  invitadoEn: string;
  respondidoEn: string | null;
};

function fecha(value: string) {
  return new Date(value).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mazatlan" });
}

const ESTADO_INVITACION: Record<Invitacion["estado"], string> = {
  invitado: "Pendiente",
  aceptado: "Aceptada",
  rechazado: "Rechazada",
  cancelado: "Cancelada",
};

export default function TraspasoDeCustodia({
  campanaId,
  nombreCampana,
  estadoCampana,
  destinatarios,
  invitaciones,
}: {
  campanaId: number;
  nombreCampana: string;
  estadoCampana: string;
  destinatarios: Destinatario[];
  invitaciones: Invitacion[];
}) {
  const [usuarioId, setUsuarioId] = useState(destinatarios[0] ? String(destinatarios[0].id) : "");
  const { pedirConfirmacion, ventana, ocupado } = useConfirmacion();
  const seleccionado = destinatarios.find((u) => String(u.id) === usuarioId);
  const pendiente = invitaciones.find((i) => i.estado === "invitado");

  function confirmarInvitacion() {
    if (!seleccionado) return;
    pedirConfirmacion({
      pregunta: `¿Invitar a ${seleccionado.nombre} a recibir la campaña?`,
      detalle: (
        <p>
          La invitación no cambia quién gestiona «{nombreCampana}». El SuperUsuario conserva el control hasta que la
          persona la acepte; si la acepta, aparecerá en Mis campañas y {estadoCampana === "finalizada"
            ? "conservará su estado finalizado."
            : "seguirá pausada para que la revise."}
        </p>
      ),
      textoConfirmar: "Enviar invitación",
      accion: () => invitarARecibirCampanaComoSuperUsuario(String(campanaId), seleccionado.id),
    });
  }

  function confirmarAsignacion() {
    if (!seleccionado) return;
    pedirConfirmacion({
      pregunta: `¿Asignar «${nombreCampana}» a ${seleccionado.nombre}?`,
      detalle: (
        <p>
          La gestión se transfiere de inmediato: la campaña aparecerá en Mis campañas de esa persona y dejará de estar
          bajo control del SuperUsuario. {estadoCampana === "finalizada"
            ? "Conservará su estado finalizado."
            : "Seguirá pausada para que la revise antes de reanudarla."}
        </p>
      ),
      textoConfirmar: "Asignar campaña",
      accion: () => asignarCampanaEnCustodiaComoSuperUsuario(String(campanaId), seleccionado.id),
    });
  }

  function confirmarCancelacion() {
    pedirConfirmacion({
      pregunta: "¿Cancelar la invitación pendiente?",
      detalle: <p>La persona ya no podrá aceptar la invitación para recibir «{nombreCampana}». La campaña seguirá en custodia.</p>,
      textoConfirmar: "Cancelar invitación",
      peligro: true,
      accion: () => cancelarInvitacionDeCustodiaComoSuperUsuario(String(campanaId)),
    });
  }

  return (
    <section className="mb-5 rounded-lg border border-system-200 bg-white p-4 shadow-sm">
      <h2 className="text-16 font-bold text-system-900">Transferir la gestión</h2>
      <p className="mt-1 text-13 text-system-600">
        Elige una cuenta activa con permiso de creador. Puedes invitarla para que decida o asignarle la campaña directamente.
      </p>

      {destinatarios.length === 0 ? (
        <p className="mt-3 rounded-md bg-system-100 p-3 text-13 text-system-600">
          No hay usuarios elegibles. Se requiere una cuenta activa, sin sanciones que bloqueen el acceso y con permiso de creador.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(16rem,1fr)_minmax(18rem,1fr)]">
          <div className="min-w-0">
            <label htmlFor={`destinatario-custodia-${campanaId}`} className="mb-1.5 block text-13 font-semibold text-system-800">
              Usuario destinatario
            </label>
            <select
              id={`destinatario-custodia-${campanaId}`}
              value={usuarioId}
              onChange={(event) => setUsuarioId(event.target.value)}
              className="h-10 w-full rounded-md border border-system-300 bg-white px-3 text-13 text-system-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              {destinatarios.map((destinatario) => (
                <option key={destinatario.id} value={destinatario.id}>
                  {destinatario.nombre}{destinatario.especialidad ? ` · ${destinatario.especialidad}` : ""}
                </option>
              ))}
            </select>

            {seleccionado && (
              <div className="mt-3 rounded-md border border-system-200 bg-system-50 p-3 text-13">
                <p className="font-semibold text-system-900">{seleccionado.nombre}</p>
                <dl className="mt-2 space-y-1 text-12 text-system-600">
                  <div><dt className="inline font-semibold">Especialidad: </dt><dd className="inline">{seleccionado.especialidad || "Sin especialidad"}</dd></div>
                  <div><dt className="inline font-semibold">Organización: </dt><dd className="inline">{seleccionado.organizacion || "Sin organización"}</dd></div>
                  <div><dt className="inline font-semibold">Ubicación: </dt><dd className="inline">{[seleccionado.municipio, seleccionado.estado].filter(Boolean).join(", ") || "Sin ubicación"}</dd></div>
                </dl>
                <Link href={`/usuarios/${seleccionado.id}`} className="mt-2 inline-flex font-semibold text-brand-700 hover:underline">
                  Consultar perfil del usuario →
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-col items-start justify-center gap-2">
            <Button type="button" onClick={confirmarInvitacion} disabled={!seleccionado || Boolean(pendiente) || ocupado}>
              {pendiente ? "Ya hay una invitación pendiente" : "Invitar para que acepte"}
            </Button>
            <Button type="button" variant="secondary" onClick={confirmarAsignacion} disabled={!seleccionado || ocupado}>
              Asignar directamente
            </Button>
            {pendiente && (
              <p className="text-12 text-system-600">
                La invitación está pendiente para {pendiente.nombre}. Puedes cancelarla o asignar directamente a la persona elegida.
              </p>
            )}
          </div>
        </div>
      )}

      {invitaciones.length > 0 && (
        <div className="mt-5 border-t border-system-200 pt-4">
          <h3 className="text-14 font-bold text-system-800">Historial de invitaciones</h3>
          <ul className="mt-2 space-y-2">
            {invitaciones.map((invitacion) => (
              <li key={invitacion.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-system-50 px-3 py-2 text-12">
                <span className="min-w-0">
                  <span className="font-semibold text-system-800">{invitacion.nombre}</span>
                  {invitacion.especialidad && <span className="text-system-600"> · {invitacion.especialidad}</span>}
                  <span className="text-system-600"> · {ESTADO_INVITACION[invitacion.estado]} · enviada {fecha(invitacion.invitadoEn)}</span>
                  {invitacion.respondidoEn && <span className="text-system-600"> · respondió {fecha(invitacion.respondidoEn)}</span>}
                </span>
                {invitacion.estado === "invitado" && (
                  <Button type="button" variant="danger" size="sm" onClick={confirmarCancelacion} disabled={ocupado}>
                    Cancelar invitación
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {ventana}
    </section>
  );
}
