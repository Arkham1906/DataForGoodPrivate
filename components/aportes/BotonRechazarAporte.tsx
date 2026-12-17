"use client";

// Permite al SuperUsuario revocar la aceptación de un aporte sin borrarlo; se usa en el detalle del aporte del panel.

import { useState } from "react";

import Button from "@/components/sistema/Button";
import { Field, Textarea } from "@/components/sistema/Input";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";
import { rechazarAporteComoSuperUsuario } from "@/lib/aportes/rechazar-como-root";

export default function BotonRechazarAporte({
  aporteId,
  conCuenta,
}: {
  aporteId: string;
  conCuenta: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function rechazar() {
    setOcupado(true);
    setError(null);
    try {
      const resultado = await rechazarAporteComoSuperUsuario(aporteId, motivo);
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      setAbierto(false);
    } catch (e) {
      console.error(`No se pudo rechazar el aporte ${aporteId}`, e);
      setError("No se pudo rechazar el aporte. Intenta de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <Button
        variant="danger"
        size="sm"
        onClick={() => {
          setMotivo("");
          setError(null);
          setAbierto(true);
        }}
      >
        Rechazar<span className="sr-only"> el aporte #{aporteId}</span>
      </Button>
      {abierto && (
        <VentanaDeConfirmacion
          abierto
          titulo={`¿Seguro que quieres rechazar el aporte #${aporteId}?`}
          textoConfirmar="Sí, rechazar"
          textoOcupado="Rechazando…"
          peligro
          ocupado={ocupado}
          confirmarDeshabilitado={!motivo.trim()}
          onCancelar={() => setAbierto(false)}
          onConfirmar={() => void rechazar()}
        >
          <div className="space-y-2.5 text-13 leading-relaxed text-system-600">
            <p>
              El aporte y su archivo se conservarán; dejará de contar en la meta. La aceptación previa quedará registrada.
            </p>
            <p>La experiencia obtenida se descontará. Rangos, medallas y misiones completadas se conservan.</p>
            {conCuenta && <p>El motivo se enviará a quien aportó.</p>}
          </div>
          <div className="mt-4">
            <Field label="Motivo" hint={`Obligatorio; hasta ${MAXIMO_MOTIVO_DE_SUPERVISION} caracteres. También queda en la bitácora.`}>
              <Textarea
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                maxLength={MAXIMO_MOTIVO_DE_SUPERVISION}
                disabled={ocupado}
                className="min-h-[80px]"
              />
            </Field>
          </div>
          {error && <p role="alert" className="mt-2 text-13 font-medium text-error-700">{error}</p>}
        </VentanaDeConfirmacion>
      )}
    </>
  );
}
