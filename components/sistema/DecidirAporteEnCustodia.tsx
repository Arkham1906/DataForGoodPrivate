"use client";

// Controles del SuperUsuario para aceptar o rechazar un aporte de una campaña en custodia.

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

import Button from "@/components/ui/Button";
import { Field, Textarea } from "@/components/ui/Input";
import SelectorDeCalificacion from "@/components/aportes/SelectorDeCalificacion";
import { BASE_PATH } from "@/lib/base-path";
import { MOTIVOS_DE_RECHAZO } from "@/lib/aportes/motivos-de-rechazo";
import type { CalificacionDeAporte } from "@/lib/aportes/calificacion";
import { rutasDeModeracion } from "@/lib/moderacion/rutas";

export default function DecidirAporteEnCustodia({
  aporteId,
  contenidoVersion,
  estado,
  reportado,
}: {
  aporteId: number;
  contenidoVersion: number;
  estado: string;
  reportado: boolean;
}) {
  const router = useRouter();
  const [calificacion, setCalificacion] = useState<CalificacionDeAporte | 0>(0);
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [explicacion, setExplicacion] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  if (!["pendiente", "espera_final"].includes(estado)) {
    return (
      <section className="rounded-lg border border-system-200 bg-system-100 p-4 text-13 text-system-700">
        Este aporte ya tiene una decisión; la revisión no se puede repetir desde la custodia.
      </section>
    );
  }

  if (reportado) {
    return (
      <section className="rounded-lg border border-warning-200 bg-warning-50 p-4 text-13 text-system-800">
        <p>Este aporte tiene un reporte pendiente. Resuelve primero el caso de conducta.</p>
        <Link
          href={rutasDeModeracion("supervisar").aporteReportado(String(aporteId))}
          className="mt-2 inline-flex font-semibold text-brand-700 hover:underline"
        >
          Revisar el reporte del aporte
        </Link>
      </section>
    );
  }

  async function decidir(status: "aceptado" | "rechazado", rejectionReason?: string) {
    if (status === "aceptado" && !calificacion) {
      setError("Selecciona una calificación de 1 a 5 estrellas para aceptar el aporte.");
      return;
    }
    if (status === "rechazado" && !rejectionReason?.trim()) {
      setError("Selecciona un motivo o escribe una explicación para rechazar el aporte.");
      return;
    }

    setEnviando(true);
    setError(null);
    setAviso(null);
    try {
      const response = await fetch(`${BASE_PATH}/api/aportes/${aporteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          contenidoVersion,
          ...(status === "aceptado" ? { calificacion } : { rejectionReason }),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "No se pudo guardar la decisión.");
      setAviso(status === "aceptado" ? "Aporte aceptado." : "Aporte rechazado.");
      setRechazando(false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar la decisión.");
    } finally {
      setEnviando(false);
    }
  }

  const rejectionReason = motivo === "Otro" ? explicacion.trim() : motivo;

  return (
    <section aria-labelledby="decision-aporte-custodia" className="rounded-lg border border-system-200 bg-white p-5 shadow-sm">
      <h2 id="decision-aporte-custodia" className="text-14 font-bold text-system-900">Decisión del SuperUsuario</h2>
      <p className="mt-1 text-13 text-system-600">Revisa el contenido y decide si se acepta o se rechaza. La decisión queda registrada.</p>

      {rechazando ? (
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void decidir("rechazado", rejectionReason);
          }}
        >
          <Field label="Motivo del rechazo" required>
            <select
              value={motivo}
              onChange={(event) => setMotivo(event.target.value)}
              required
              className="w-full rounded border border-system-300 bg-white px-3.5 py-3 text-14 text-system-900 focus:border-brand-600"
            >
              <option value="">Selecciona un motivo</option>
              {MOTIVOS_DE_RECHAZO.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
              <option value="Otro">Otro motivo</option>
            </select>
          </Field>
          {motivo === "Otro" && (
            <Field label="Explicación" required>
              <Textarea value={explicacion} onChange={(event) => setExplicacion(event.target.value)} rows={3} required />
            </Field>
          )}
          {error && <p role="alert" className="text-13 text-error-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="danger" disabled={enviando || !rejectionReason.trim()}>
              {enviando ? "Guardando…" : "Confirmar rechazo"}
            </Button>
            <Button type="button" variant="secondary" disabled={enviando} onClick={() => { setRechazando(false); setError(null); }}>
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 space-y-4">
          <div>
            <p className="mb-2 text-13 font-semibold text-system-800">Calificación al aceptar</p>
            <SelectorDeCalificacion value={calificacion} onChange={setCalificacion} disabled={enviando} />
          </div>
          {error && <p role="alert" className="text-13 text-error-700">{error}</p>}
          {aviso && <p role="status" className="text-13 text-success-700">{aviso}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={enviando || !calificacion} onClick={() => void decidir("aceptado")}>
              {enviando ? "Guardando…" : "Aceptar aporte"}
            </Button>
            <Button type="button" variant="danger" disabled={enviando} onClick={() => { setRechazando(true); setError(null); }}>
              Rechazar aporte
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
