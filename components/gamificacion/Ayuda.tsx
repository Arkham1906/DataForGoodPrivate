// Ícono de información con una de las ayudas comunes de gamificación (TEXTOS.ayudas): la misma explicación en todas
// las pantallas, en ventana (2026-12-10; antes una burbuja). Racha, racha máxima y protector abren la misma.

import VentanaDeAyuda from "@/components/ui/VentanaDeAyuda";
import { TEXTOS } from "@/lib/gamificacion/textos";
import AyudaDeRacha from "./AyudaDeRacha";

export type ConceptoDeAyuda = keyof typeof TEXTOS.ayudas;

export default function Ayuda({ concepto, tono }: { concepto: ConceptoDeAyuda; tono?: "normal" | "claro" }) {
  if (concepto === "racha" || concepto === "rachaMaxima" || concepto === "protector") return <AyudaDeRacha tono={tono} />;
  const { etiqueta, texto } = TEXTOS.ayudas[concepto];
  return (
    <VentanaDeAyuda titulo={etiqueta} tono={tono} soloIcono>
      <p>{texto}</p>
    </VentanaDeAyuda>
  );
}
