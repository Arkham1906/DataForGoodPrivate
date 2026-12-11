"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { BASE_PATH } from "@/lib/base-path";
import { EVENTO_NOTIFICACIONES } from "@/lib/notificaciones/tipos";

type Decision = "aceptar" | "rechazar";

export default function ResponderInvitacionDeRevisor({ invitacionId, soloPorInvitacion }: {
  invitacionId: string | null;
  soloPorInvitacion: boolean;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState<Decision | null>(null);
  const [resultado, setResultado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function responder(decision: Decision) {
    if (!invitacionId || ocupado) return;
    setOcupado(decision);
    setError(null);
    try {
      const response = await fetch(`${BASE_PATH}/api/notificaciones/${encodeURIComponent(invitacionId)}/${decision}`, { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (response.status === 404 || response.status === 409) {
        setResultado("La invitación ya no está disponible.");
      } else {
        if (!response.ok) throw new Error(payload.error || "No se pudo responder la invitación.");
        setResultado(decision === "aceptar" ? "Aceptaste revisar los aportes de esta campaña." : "Rechazaste la invitación.");
      }
      window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES));
      if (soloPorInvitacion && decision === "rechazar" && response.ok) router.replace("/notificaciones");
      else router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo responder la invitación.");
    } finally {
      setOcupado(null);
    }
  }

  if (!invitacionId && !resultado) return null;

  return (
    <section aria-label="Invitación para revisar aportes" className="mt-5 rounded-lg border border-system-200 bg-white p-4 sm:p-5">
      {resultado ? <p role="status" className="text-right text-[13px] text-system-700">{resultado}</p> : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] font-semibold text-system-900">Te invitaron a revisar los aportes de esta campaña.</p>
            <div className="ml-auto flex flex-wrap justify-end gap-2">
              <Button type="button" variant="danger" disabled={ocupado !== null} onClick={() => void responder("rechazar")}>
                {ocupado === "rechazar" ? "Rechazando…" : "Rechazar"}
              </Button>
              <Button type="button" variant="primary" disabled={ocupado !== null} onClick={() => void responder("aceptar")}>
                {ocupado === "aceptar" ? "Aceptando…" : "Aceptar invitación"}
              </Button>
            </div>
          </div>
          {error && <p role="alert" className="mt-2 text-right text-[13px] text-error-700">{error}</p>}
        </>
      )}
    </section>
  );
}
