import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import PestanasDelRevisor, { RUTA_DEL_HISTORIAL_DE_REVISION } from "@/components/revisiones/PestanasDelRevisor";
import Tag from "@/components/ui/Tag";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { ETIQUETA_DE_ESTADO_DE_REPORTE } from "@/lib/reportes/motivos";
import { listarAmonestacionesDelRevisor } from "@/lib/revisiones/amonestaciones";
import { exigirUsuario } from "@/lib/session";
import { tituloDeSeccion } from "@/lib/titulo";

export const metadata: Metadata = { title: tituloDeSeccion("Amonestaciones") };

const formatoDeFecha = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: ZONA_DE_CAMPANAS,
});

export default async function AmonestacionesPage() {
  const usuario = await exigirUsuario();
  if (!usuario.role.includes("revisor")) redirect(RUTA_DEL_HISTORIAL_DE_REVISION);

  const historial = await listarAmonestacionesDelRevisor(usuario.id).catch((error) => {
    console.error("No se pudo cargar el historial de amonestaciones", error);
    return null;
  });

  return (
    <>
      <PestanasDelRevisor />
      <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl">Amonestaciones</h1>
      <p className="mb-5 mt-1 text-[13px] text-system-600">
        Historial de tus reportes y de los aportes que marcaste como inapropiados.
      </p>
      {historial === null ? (
        <p role="alert" className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">
          No se pudo cargar el historial de amonestaciones.
        </p>
      ) : historial.length === 0 ? (
        <p className="rounded-lg border border-dashed border-system-300 p-6 text-[13px] text-system-600">
          Aún no has reportado ni marcado aportes como inapropiados en tus campañas de revisión.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {historial.map((registro) => {
            const titulo = registro.aporte_id === null ? "Aporte eliminado" : `Aporte #${registro.aporte_id}`;
            return (
              <li key={`${registro.tipo}-${registro.id}`} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-system-200 bg-white p-4 shadow-sm">
                <div className="min-w-0 flex-1 basis-60">
                  <h2 className="text-sm font-bold text-system-900">
                    {registro.puede_abrir ? (
                      <Link href={`/revisiones/${registro.aporte_id}?bandeja=amonestaciones`} className="text-brand-700 hover:underline">
                        {titulo}
                      </Link>
                    ) : titulo}
                  </h2>
                  <p className="mt-1 break-words text-[13px] text-system-600">
                    {registro.campana ?? "Campaña no disponible"}{" · "}
                    <time dateTime={registro.fecha.toISOString()}>{formatoDeFecha.format(registro.fecha)}</time>
                  </p>
                  {registro.motivo && <p className="mt-2 break-words text-sm font-semibold text-system-900">{registro.motivo}</p>}
                  {registro.descripcion && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-system-700">{registro.descripcion}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Tag>{registro.tipo === "reporte" ? "Reporte" : "Marcado como inapropiado"}</Tag>
                  {registro.estado && (
                    <Tag tone={registro.estado === "pendiente" ? "warn" : "default"}>{ETIQUETA_DE_ESTADO_DE_REPORTE[registro.estado]}</Tag>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
