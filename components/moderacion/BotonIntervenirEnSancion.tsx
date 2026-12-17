"use client";

// Ventana para que el SuperUsuario sustituya una sanción de supervisor ligada a reportes.
// Conserva la decisión anterior en el historial y entrega al servidor el nuevo motivo y tipo.

import { useRouter } from "next/navigation";
import { useState } from "react";

import Button from "@/components/sistema/Button";
import { Field, Textarea } from "@/components/sistema/Input";
import OpcionesDeSancion, { SANCION_POR_DEFECTO } from "@/components/moderacion/OpcionesDeSancion";
import VentanaDeConfirmacion from "@/components/ui/VentanaDeConfirmacion";
import { intervenirEnSancionDeReporte } from "@/lib/moderacion/acciones";

const MINIMO_DETALLE = 20;

export default function BotonIntervenirEnSancion({
  sancionId,
  usuario,
  motivoAnterior,
  avisos,
  reportes,
}: {
  sancionId: string;
  usuario: string;
  motivoAnterior: string;
  avisos: number;
  reportes: number;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [sancion, setSancion] = useState(SANCION_POR_DEFECTO);
  const [detalle, setDetalle] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function confirmar() {
    setOcupado(true);
    setError("");
    try {
      const resultado = await intervenirEnSancionDeReporte(sancionId, {
        tipo: sancion.tipo,
        dias: sancion.dias,
        detalle,
      });
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      setAbierto(false);
      setDetalle("");
      router.refresh();
    } catch (e) {
      console.error("Error interviniendo en sanción", e);
      setError("No se pudo intervenir en la sanción. Inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={() => setAbierto(true)}>
        Intervenir
        <span className="sr-only"> en la sanción de {usuario}</span>
      </Button>
      <VentanaDeConfirmacion
        abierto={abierto}
        titulo={`Intervenir en la sanción de ${usuario}`}
        textoConfirmar="Sustituir sanción"
        textoOcupado="Aplicando…"
        ocupado={ocupado}
        peligro
        confirmarDeshabilitado={detalle.trim().length < MINIMO_DETALLE}
        onCancelar={() => {
          if (!ocupado) {
            setAbierto(false);
            setError("");
          }
        }}
        onConfirmar={confirmar}
      >
        <p>
          La sanción original quedará en el historial y dejará de contar para la escala. Los {reportes} reportes
          seguirán resueltos con la nueva decisión.
        </p>
        <p className="mt-2 text-12 text-system-600">Motivo anterior: {motivoAnterior}</p>
        <Field label="Nueva sanción" required>
          <OpcionesDeSancion valor={sancion} onCambiar={setSancion} avisos={avisos} />
        </Field>
        <Field
          label="Motivo de la intervención"
          required
          hint={`${detalle.trim().length} / ${MINIMO_DETALLE} caracteres mínimos. La persona sancionada lo verá.`}
        >
          <Textarea
            value={detalle}
            onChange={(e) => setDetalle(e.target.value)}
            placeholder={`Explica por qué se sustituye la sanción de ${usuario}`}
            className="min-h-[110px]"
          />
        </Field>
        {error && <p role="alert" className="mt-2 text-12 font-medium text-error-700">{error}</p>}
      </VentanaDeConfirmacion>
    </>
  );
}
