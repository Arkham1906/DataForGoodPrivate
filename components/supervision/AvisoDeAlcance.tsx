// Qué campañas supervisa la persona (2026-11-28, alcance temático; lib/supervision/alcance-tematico.ts): las
// temáticas de su especialidad o, si no tiene o su especialidad aún no tiene grupo, sus temas de interés. Sin
// ninguna de las dos, el aviso de que no puede dictaminar hasta completar su perfil. Lo muestran /supervision
// (tablero, en el servidor) y /supervision/campanas (cliente, con GET /api/supervision/alcance). Sin imports de servidor.

import Link from "next/link";
import type { AlcanceDeSupervision } from "@/lib/supervision/alcance-tematico";

function lista(nombres: string[]): string {
  if (nombres.length <= 1) return nombres.join("");
  return `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}

export default function AvisoDeAlcance({ alcance, className = "" }: { alcance: AlcanceDeSupervision; className?: string }) {
  if (alcance.fuente === "ninguna") {
    return (
      <div role="status" className={`rounded-r-lg border-l-4 border-warning-500 bg-warning-50 px-4 py-3 text-[13px] text-system-900 ${className}`}>
        <p className="font-semibold">Todavía no puedes dictaminar campañas</p>
        <p className="mt-0.5 text-system-700">
          {alcance.especialidad
            ? `Tu especialidad «${alcance.especialidad}» aún no tiene temáticas asignadas y no tienes temas de interés. `
            : "No tienes especialidad ni temas de interés. "}
          Agrégalos en tu cuenta para ver las campañas por supervisar de esas temáticas.{" "}
          <Link href="/cuenta?resaltarTematicas=1#mis-intereses" className="font-semibold text-brand-700 underline">
            Ir a Mi cuenta
          </Link>
        </p>
      </div>
    );
  }
  const porque =
    alcance.fuente === "especialidad"
      ? `el grupo de tu especialidad «${alcance.especialidad}»`
      : alcance.especialidad
        ? `tus temas de interés, porque tu especialidad «${alcance.especialidad}» aún no tiene temáticas asignadas`
        : "tus temas de interés, porque no tienes especialidad";
  return (
    <div className={`rounded-r-lg border-l-4 border-brand-600 bg-system-100 px-4 py-3 text-[13px] text-system-700 ${className}`}>
      <p>
        Supervisas campañas de <span className="font-semibold text-system-900">{lista(alcance.tematicas)}</span>: {porque}.
        También ves las de temáticas que ningún supervisor tiene.
      </p>
    </div>
  );
}
