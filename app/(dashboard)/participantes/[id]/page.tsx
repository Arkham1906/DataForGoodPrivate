import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/ui/Avatar";
import { BASE_PATH } from "@/lib/base-path";
import { obtenerPerfilDeParticipante } from "@/lib/gamificacion/clasificacion";
import { figuraDeParticipante } from "@/lib/gamificacion/avatar";
import { exigirUsuario } from "@/lib/session";

export const metadata: Metadata = { title: "Perfil de participante" };

const numero = new Intl.NumberFormat("es-MX");

export default async function PerfilDeParticipante({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, usuario] = await Promise.all([params, exigirUsuario()]);
  if (!/^[1-9]\d*$/.test(id)) notFound();
  const perfil = await obtenerPerfilDeParticipante(Number(id));
  if (!perfil) notFound();
  // La versión va en la URL: con ella el navegador guarda la figura hasta que cambie (ver la ruta de la imagen).
  const figura = await figuraDeParticipante(perfil.usuarioId).catch(() => null);

  return (
    <div className="w-full space-y-6">
      <Link href="/progreso/leaderboard" className="inline-flex min-h-11 items-center text-[13.5px] font-bold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
        ← Clasificación global
      </Link>

      <div className="min-w-0 space-y-5">
        <section className="rounded-[18px] border border-system-200 bg-white p-6 shadow-sm sm:p-8" aria-labelledby="nombre-del-participante">
          <div className="flex items-center gap-4 sm:gap-5">
            {figura && (
              // eslint-disable-next-line @next/next/no-img-element -- imagen WebP compuesta en el servidor para esta cuenta
              <img
                src={`${BASE_PATH}/api/avatar/participantes/${perfil.usuarioId}?v=${encodeURIComponent(figura.version)}`}
                alt={`Avatar de ${perfil.nombre}`}
                className="h-28 w-24 shrink-0 rounded-xl bg-system-50 object-contain sm:h-32 sm:w-28"
              />
            )}
            <div className="min-w-0">
              <Avatar datos={{ usuarioId: perfil.usuarioId, nombre: perfil.nombre, avatar: perfil.avatar, version: perfil.version }} tamano="sm" />
              <h1 id="nombre-del-participante" className="mt-2 wrap-break-word text-xl font-extrabold text-system-900 sm:text-2xl">{perfil.nombre}</h1>
              <p className="mt-1 text-[14px] text-system-700">
                <span className="font-semibold">Especialidad:</span> {perfil.especialidad ?? "No indicada"}
              </p>
              {perfil.usuarioId === usuario.id && <span className="text-[13px] font-bold text-brand-700">Tú</span>}
            </div>
          </div>
        </section>

        <section aria-label="Métricas del participante" className="grid gap-3 sm:grid-cols-3">
          {[
            { nombre: "Rango", valor: `${numero.format(perfil.rango)} de ${numero.format(perfil.rangoMaximo)}` },
            { nombre: "Campañas apoyadas", valor: numero.format(perfil.campanas) },
            {
              nombre: "Aportes aprobados",
              valor: `${numero.format(perfil.aportes)} de ${numero.format(perfil.aportesEnviados)}`,
              unidad: perfil.aportesEnviados === 1 ? "aporte enviado" : "aportes enviados",
            },
          ].map((dato) => (
            <div key={dato.nombre} className="rounded-xl border border-system-200 bg-white p-5 shadow-sm">
              <p className="text-[13px] text-system-600">{dato.nombre}</p>
              <p className="mt-2 text-2xl font-extrabold text-system-900">
                {dato.valor}
                {dato.unidad && <> <span className="text-sm font-medium text-system-600">{dato.unidad}</span></>}
              </p>
            </div>
          ))}
        </section>

        <section className="rounded-[18px] border border-system-200 bg-white p-6 shadow-sm" aria-labelledby="intereses-del-participante">
          <h2 id="intereses-del-participante" className="text-lg font-bold text-system-900">Intereses</h2>
          {perfil.intereses.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {perfil.intereses.map((interes) => (
                <li key={interes} className="rounded-full bg-brand-50 px-3 py-1.5 text-[13px] font-semibold text-brand-700">{interes}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[13px] text-system-600">Aún no ha agregado intereses a su perfil.</p>
          )}

          <div className="mt-5 border-t border-system-200 pt-4">
            <h3 className="text-[14px] font-bold text-system-900">Subtemáticas</h3>
            {perfil.subtematicas.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {perfil.subtematicas.map((subtematica) => (
                  <li key={subtematica.id} className="rounded-full border border-system-200 bg-system-50 px-3 py-1.5 text-[13px] text-system-800">
                    {subtematica.nombre} <span className="text-system-500">· {subtematica.tematica}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[13px] text-system-600">Aún no ha agregado subtemáticas a su perfil.</p>
            )}
          </div>
        </section>

        {perfil.tematicas.length > 0 && (
          <section className="rounded-[18px] border border-system-200 bg-white p-6 shadow-sm" aria-labelledby="tematicas-del-participante">
            <h2 id="tematicas-del-participante" className="text-lg font-bold text-system-900">Aportes por temática</h2>
            <ul className="mt-4 divide-y divide-system-200">
              {perfil.tematicas.map((tematica) => (
                <li key={tematica.nombre} className="flex items-center justify-between gap-4 py-3 text-[14px]">
                  <span className="text-system-800">{tematica.nombre}</span>
                  <span className="shrink-0 font-semibold text-system-900">{numero.format(tematica.aportes)} {tematica.aportes === 1 ? "aporte" : "aportes"}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
