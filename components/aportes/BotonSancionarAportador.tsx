"use client";

// Permite al SuperUsuario aplicar una sanción global a quien envió un aporte. El motivo se notifica a la persona y la acción no crea un reporte.

import { useState } from "react";
import { useRouter } from "next/navigation";

import Button from "@/components/sistema/Button";
import { Field, Textarea } from "@/components/sistema/Input";
import OpcionesDeSancion, { SANCION_POR_DEFECTO, textoDeAplicar } from "@/components/moderacion/OpcionesDeSancion";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { sancionarAportadorComoSuperUsuario } from "@/lib/aportes/sancionar-como-root";
import { consecuenciaDelAviso, describirConsecuencia } from "@/lib/usuarios/escala-de-avisos";

const MINIMO_DETALLE = 20;

export default function BotonSancionarAportador({
  aporteId,
  nombre,
  avisos,
  baneada,
}: {
  aporteId: string;
  nombre: string;
  avisos: number;
  baneada: boolean;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [sancion, setSancion] = useState(SANCION_POR_DEFECTO);
  const [detalle, setDetalle] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const faltaMotivo = detalle.trim().length < MINIMO_DETALLE;

  async function confirmar() {
    setOcupado(true);
    setError(null);
    try {
      const resultado = await sancionarAportadorComoSuperUsuario(aporteId, {
        tipo: sancion.tipo,
        dias: sancion.dias,
        detalle,
      });
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      setAbierto(false);
      router.refresh();
    } catch {
      setError("No se pudo completar la operación. Revisa Sanciones antes de volver a intentarlo.");
    } finally {
      setOcupado(false);
    }
  }

  const efecto =
    sancion.tipo === "STRIKE"
      ? `Es su aviso número ${avisos + 1}: ${describirConsecuencia(consecuenciaDelAviso(avisos + 1))}.`
      : sancion.tipo === "SUSPENSION_TEMPORAL"
        ? `No podrá entrar a su cuenta durante ${sancion.dias} días; después se reactiva automáticamente.`
        : "La cuenta queda baneada en toda la plataforma y su correo se agrega a la lista negra.";

  return (
    <>
      <Button
        variant="danger"
        onClick={() => {
          setSancion(SANCION_POR_DEFECTO);
          setDetalle("");
          setError(null);
          setAbierto(true);
        }}
      >
        Sancionar al aportador
      </Button>
      {abierto && (
        <VentanaDeConfirmacion
          abierto
          titulo={`¿Seguro que quieres ${textoDeAplicar(sancion).toLowerCase()} a ${nombre}?`}
          textoConfirmar={`Sí, ${textoDeAplicar(sancion).toLowerCase()}`}
          textoOcupado="Aplicando…"
          peligro
          ocupado={ocupado}
          confirmarDeshabilitado={faltaMotivo || ocupado}
          onCancelar={() => setAbierto(false)}
          onConfirmar={() => void confirmar()}
        >
          <div className="space-y-2.5 text-13 leading-relaxed text-system-600">
            <p>{efecto}</p>
            <p>Se aplica directamente a la cuenta en toda DataForGood, sin crear un reporte ni esperar otra aprobación. La persona recibirá el motivo que escribas.</p>
            {sancion.tipo === "STRIKE" ? (
              <p>El aviso cuenta para su escala y no se puede restaurar.</p>
            ) : (
              <p>Si hay reportes pendientes del aporte, quedarán resueltos con esta sanción. Una solicitud de sanción de un supervisor debe resolverse primero en Reportes de conducta.</p>
            )}
          </div>
          <div className="mt-4">
            <Field label="Tipo de sanción" required>
              <OpcionesDeSancion valor={sancion} onCambiar={(valor) => setSancion(valor)} avisos={avisos} baneada={baneada} deshabilitado={ocupado} />
            </Field>
            <Field
              label="Motivo"
              required
              hint={`${detalle.trim().length} / ${MINIMO_DETALLE} caracteres mínimos. La persona lo verá en el aviso.`}
            >
              <Textarea
                value={detalle}
                onChange={(e) => setDetalle(e.target.value)}
                disabled={ocupado}
                placeholder={`Explica por qué sancionas a ${nombre}`}
                className="min-h-[100px]"
              />
            </Field>
          </div>
          {error && <p role="alert" className="mt-2 text-13 font-medium text-error-700">{error}</p>}
        </VentanaDeConfirmacion>
      )}
    </>
  );
}
