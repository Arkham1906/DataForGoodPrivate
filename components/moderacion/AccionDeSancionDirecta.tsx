// Enlace al formulario para sancionar directamente a un participante o al creador de una campaña supervisada.

import ButtonLink from "@/components/ui/ButtonLink";
import { rutasDeModeracion } from "@/lib/moderacion/rutas";

export default function AccionDeSancionDirecta({
  campaignId,
  userId,
  aporteId,
  nombre,
  objetivo,
}: {
  campaignId: string;
  userId: string;
  aporteId?: string;
  nombre: string;
  objetivo: "participante" | "creador";
}) {
  const query = new URLSearchParams();
  query.set(objetivo === "creador" ? "campanaCreadorId" : "campanaId", campaignId);
  if (aporteId) query.set("aporteId", aporteId);
  const href = `${rutasDeModeracion("supervision").sancionar(userId)}?${query.toString()}`;

  return (
    <section className="mt-8 rounded-lg border border-warning-200 bg-white p-5 shadow-sm">
      <h2 className="text-14 font-bold text-system-900">
        {objetivo === "creador" ? "¿La campaña incumple las reglas?" : "¿Detectaste algo irregular?"}
      </h2>
      <p className="mt-1 text-13 text-system-600">
        {objetivo === "creador"
          ? `Puedes sancionar directamente a ${nombre}, quien creó esta campaña. El SuperUsuario podrá consultar la sanción e intervenir si corresponde.`
          : `Puedes sancionar directamente a ${nombre}. La sanción quedará en el historial de Sanciones de esta supervisión.`}
      </p>
      <div className="mt-4 flex justify-end">
        <ButtonLink href={href} variant="danger">
          {objetivo === "creador" ? "Sancionar al creador" : "Sancionar al participante"}
        </ButtonLink>
      </div>
    </section>
  );
}
