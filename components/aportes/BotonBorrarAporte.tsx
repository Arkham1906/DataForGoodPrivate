"use client";

// «Borrar» un aporte, solo en el panel del SuperUsuario (2026-12-14): pide el motivo en la misma ventana que confirma y
// llama a borrarAporteComoSuperUsuario (lib/aportes/borrar-como-root.ts). Está en el listado de Aportes, en el aporte de
// un participante y en el aporte reportado; en estos dos, `destino` dice a dónde ir porque la pantalla deja de existir.

import { useState } from "react";

import Button from "@/components/sistema/Button";
import { Field, Textarea } from "@/components/sistema/Input";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { borrarAporteComoSuperUsuario, type DestinoAlBorrar } from "@/lib/aportes/borrar-como-root";
import { MAXIMO_MOTIVO_DE_SUPERVISION } from "@/lib/campanas/pausa";

export default function BotonBorrarAporte({
  aporteId,
  campana,
  conCuenta,
  aprobado,
  finalizada,
  reportado = false,
  destino,
}: {
  aporteId: string;
  campana: string;
  /** false: se envió sin cuenta y no hay a quién avisar. */
  conCuenta: boolean;
  aprobado: boolean;
  /** La campaña terminó: el aporte también sale de sus datos abiertos. */
  finalizada: boolean;
  /** Tiene un reporte pendiente, que se cierra al borrarlo. */
  reportado?: boolean;
  destino?: DestinoAlBorrar;
}) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function borrar() {
    setOcupado(true);
    setError(null);
    try {
      const r = await borrarAporteComoSuperUsuario(aporteId, motivo, destino);
      if (r && !r.ok) return setError(r.error);
      setAbierto(false);
    } catch (e) {
      // La acción redirige con un error especial: se deja pasar para que navegue.
      if (e instanceof Error && /NEXT_REDIRECT/.test(e.message)) throw e;
      setError("No se pudo borrar el aporte. Intenta de nuevo.");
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
        Borrar<span className="sr-only"> el aporte #{aporteId}</span>
      </Button>
      {abierto && (
        <VentanaDeConfirmacion
          abierto
          titulo={`¿Seguro que quieres borrar el aporte #${aporteId}?`}
          textoConfirmar="Sí, borrar"
          textoOcupado="Borrando…"
          peligro
          ocupado={ocupado}
          confirmarDeshabilitado={!motivo.trim()}
          onCancelar={() => setAbierto(false)}
          onConfirmar={() => void borrar()}
        >
          <div className="space-y-2.5 text-13 leading-relaxed text-system-600">
            <p>
              Sale de «{campana}» y deja de contar en sus cifras. No se puede deshacer; queda un registro en Aportes ›
              Eliminados.
            </p>
            {finalizada && <p>La campaña ya terminó: el aporte también sale de sus datos abiertos.</p>}
            {aprobado && conCuenta && <p>La persona conserva la experiencia que ganó con él.</p>}
            {reportado && <p>Su reporte pendiente se cierra sin sanción. Si quieres sancionar a la persona, hazlo antes.</p>}
          </div>
          <div className="mt-4">
            <Field
              label="Motivo"
              hint={conCuenta ? "Lo recibe la persona que envió el aporte y queda en el registro." : "Queda en el registro. El aporte se envió sin cuenta: no hay a quién avisar."}
            >
              <Textarea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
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
