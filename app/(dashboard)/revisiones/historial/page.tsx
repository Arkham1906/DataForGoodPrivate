// Pantalla /revisiones/historial (2026-12-11, a pedido del usuario): las campañas donde la persona fue revisor de aportes,
// también las que dejó. Es lo único que queda de la sección «Revisor de aportes» cuando ya no tiene el rol (renunció
// a su última campaña, el creador la quitó o el SuperUsuario le retiró el rol); el menú la conserva por eso
// (fueRevisorDeAportes). Los datos salen de lib/revisiones/historial.ts.
// Acceso: sesión de usuario; cada quien ve solo su propio historial.

import type { Metadata } from "next";
import Link from "next/link";
import PestanasDelRevisor from "@/components/revisiones/PestanasDelRevisor";
import Tag from "@/components/ui/Tag";
import { ETIQUETA_DE_CAMPANA, type EstadoDeCampana } from "@/lib/campanas/sistema-opciones";
import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import { listarHistorialDeRevision, SITUACIONES_DE_REVISION } from "@/lib/revisiones/historial";
import { exigirUsuario } from "@/lib/session";
import { tituloDeSeccion } from "@/lib/titulo";

export const metadata: Metadata = { title: tituloDeSeccion("Historial de revisión") };

const formatoDeFecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: ZONA_DE_CAMPANAS });

function plural(n: number, uno: string, varios: string) {
  return `${n} ${n === 1 ? uno : varios}`;
}

export default async function HistorialDeRevisionPage() {
  const usuario = await exigirUsuario();
  const esRevisor = usuario.role.includes("revisor");
  const historial = await listarHistorialDeRevision(usuario.id).catch((error) => {
    console.error("No se pudo cargar el historial de revisión", error);
    return null;
  });

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl overflow-x-clip lg:mx-0 lg:max-w-none">
      <PestanasDelRevisor totalDelHistorial={historial?.length} />
      <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl">Historial de revisión</h1>
      <p className="mb-5 mt-1 text-[13px] text-system-600">
        {esRevisor
          ? "Las campañas donde eres o fuiste revisor de aportes y lo que decidiste en cada una."
          : "Ya no eres revisor de aportes, pero aquí queda el registro de las campañas que revisaste y lo que decidiste en cada una."}
      </p>

      {historial === null ? (
        <p role="alert" className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">
          No se pudo cargar tu historial de revisión.
        </p>
      ) : historial.length === 0 ? (
        <p className="rounded-lg border border-system-200 bg-white p-5 text-[13px] text-system-600">
          Aún no tienes campañas en tu historial de revisión.
        </p>
      ) : (
        <ul aria-label="Campañas que revisaste" className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {historial.map((campana) => {
            const situacion = SITUACIONES_DE_REVISION[campana.situacion];
            const fechas = [
              { texto: "Aceptaste revisarla el", fecha: campana.aceptadaEn },
              { texto: "La dejaste de revisar el", fecha: campana.salidaEn },
            ];
            return (
              <li key={campana.id} className="flex min-w-0 flex-col gap-2 rounded-lg border border-system-200 bg-white p-4">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 text-[14px] font-bold text-system-900 [overflow-wrap:anywhere]">
                    {campana.href ? (
                      <Link href={campana.href} className="hover:text-brand-700 hover:underline">{campana.nombre}</Link>
                    ) : (
                      campana.nombre
                    )}
                  </p>
                  <Tag tone={situacion.tono}>{situacion.etiqueta}</Tag>
                </div>
                {campana.estadoDeCampana && (
                  <p className="text-[12.5px] text-system-500">
                    Campaña #{campana.id} · {ETIQUETA_DE_CAMPANA[campana.estadoDeCampana as EstadoDeCampana]?.texto ?? campana.estadoDeCampana}
                  </p>
                )}
                {fechas.map(({ texto, fecha }) => fecha && (
                  <p key={texto} className="text-[12.5px] text-system-600">
                    {texto} <time dateTime={fecha}>{formatoDeFecha.format(new Date(fecha))}</time>
                  </p>
                ))}
                <p className="mt-auto border-t border-system-100 pt-2 text-[12.5px] text-system-700">
                  {campana.aceptados + campana.rechazados === 0
                    ? "No decidiste aportes en esta campaña."
                    : `Decidiste ${plural(campana.aceptados + campana.rechazados, "aporte", "aportes")}: ${plural(campana.aceptados, "aceptado", "aceptados")} y ${plural(campana.rechazados, "rechazado", "rechazados")}.`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
