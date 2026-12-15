"use client";

// Recuadro «Invitaciones de supervisión» de /sistema/campanas/[id] (antes /supervisar/[campaignId]): a quién se invitó a supervisar la campaña y qué
// respondió. Desde el 2026-12-11 (a pedido del usuario: "pulir cómo se asigna una campaña") la pendiente se puede
// cancelar (cancelarInvitacionComoSuperUsuario) y el recuadro explica que la campaña sigue igual mientras nadie acepta.

import Button from "@/components/sistema/Button";
import Tag from "@/components/ui/Tag";
import { useConfirmacion } from "@/components/sistema/useConfirmacion";
import { cancelarInvitacionComoSuperUsuario } from "@/lib/supervision/acciones-root";
import type { InvitacionDeCampana } from "@/lib/supervision/invitaciones-de-campana";

const ESTADO = {
  invitado: { texto: "Pendiente", tono: "warn" },
  aceptado: { texto: "Aceptó", tono: "ok" },
  rechazado: { texto: "Rechazó", tono: "danger" },
  cancelado: { texto: "Cerrada", tono: "default" },
} as const;

export default function InvitacionesDeSupervision({ campaignId, nombre, invitaciones }: {
  campaignId: string;
  nombre: string;
  invitaciones: InvitacionDeCampana[];
}) {
  const { pedirConfirmacion, ventana, ocupado } = useConfirmacion();
  const pendientes = invitaciones.filter((i) => i.estado === "invitado").length;

  return (
    <section className="mb-5 rounded-lg border border-system-200 bg-white p-4 shadow-sm" aria-labelledby="invitaciones-de-supervision">
      <h2 id="invitaciones-de-supervision" className="text-13 font-bold text-system-900">Invitaciones de supervisión</h2>
      {pendientes > 0 && (
        <p className="mt-1 text-12 text-system-600">
          {pendientes === 1 ? "Hay 1 invitación sin responder" : `Hay ${pendientes} invitaciones sin responder`}. La campaña
          sigue como está hasta que alguien acepte; la primera persona que acepte se queda con ella y las demás
          invitaciones se cierran.
        </p>
      )}
      <ul className="mt-2 divide-y divide-system-200 text-13 text-system-700">
        {invitaciones.map(({ usuarioId, nombre: persona, estado }) => (
          <li key={usuarioId} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="min-w-0 [overflow-wrap:anywhere]">{persona}</span>
            <span className="flex flex-wrap items-center gap-2">
              <Tag tone={ESTADO[estado].tono}>{ESTADO[estado].texto}</Tag>
              {estado === "invitado" && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={ocupado}
                  onClick={() =>
                    pedirConfirmacion({
                      pregunta: `¿Cancelar la invitación de ${persona}?`,
                      detalle: (
                        <p>
                          Ya no podrá aceptar supervisar «{nombre}»: su notificación dirá que la invitación se cerró. Puedes
                          volver a invitarle después.
                        </p>
                      ),
                      textoConfirmar: "Sí, cancelar invitación",
                      textoOcupado: "Cancelando…",
                      peligro: true,
                      accion: () => cancelarInvitacionComoSuperUsuario(campaignId, usuarioId),
                    })
                  }
                >
                  Cancelar<span className="sr-only"> la invitación de {persona}</span>
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {ventana}
    </section>
  );
}
