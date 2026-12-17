// Pantalla /sistema/campanas/en-custodia: lista las campañas entregadas voluntariamente al SuperUsuario.
// Acceso: sesión raíz. Datos: listarCampanasEnCustodiaRoot(); cada campaña abre su ficha de administración.

import type { Metadata } from "next";
import Link from "next/link";

import Tag from "@/components/ui/Tag";
import PestanasDeCampanas from "@/components/sistema/PestanasDeCampanas";
import TarjetaDeCampanaDeSupervision from "@/components/supervision/TarjetaDeCampanaDeSupervision";
import { exigirSesionRoot, listarCampanasEnCustodiaRoot } from "@/lib/supervision/root";
import { RUTA_CAMPANAS_EN_CUSTODIA_ROOT } from "@/lib/moderacion/rutas";

export const metadata: Metadata = { title: "Campañas en custodia" };

export default async function CampanasEnCustodiaPage() {
  await exigirSesionRoot();
  const campanas = await listarCampanasEnCustodiaRoot();

  return (
    <div className="w-full min-w-0">
      <PestanasDeCampanas hrefActivo={RUTA_CAMPANAS_EN_CUSTODIA_ROOT} />
      <header className="mb-5">
        <h1 className="text-24 font-extrabold text-system-900">Campañas en custodia</h1>
        <p className="mt-1 text-13 text-system-600">Campañas que sus creadores entregaron al SuperUsuario para que gestione sus aportes.</p>
        <p className="mt-1 text-13 text-system-500">{campanas.length} {campanas.length === 1 ? "campaña" : "campañas"}</p>
      </header>

      {campanas.length === 0 ? (
        <div className="rounded-lg border border-system-200 bg-white p-5 text-13 text-system-600">
          No hay campañas en custodia.
        </div>
      ) : (
        <ul aria-label="Campañas en custodia" className="grid gap-4 md:grid-cols-2">
          {campanas.map((campana) => (
            <li key={campana.id}>
              <TarjetaDeCampanaDeSupervision
                campana={campana}
                href={`/sistema/campanas/${campana.id}?origen=en-custodia`}
                vistaCuadricula
                mostrarAvance
                etiquetas={<Tag tone="warn">En custodia</Tag>}
                detalle={(
                  <div className="mt-2 text-12 text-system-600">
                    <p className="font-semibold text-system-700">Motivo de entrega</p>
                    <p className="line-clamp-3 whitespace-pre-line">{campana.custodiaRootMotivo || "Sin motivo registrado."}</p>
                    <p className="mt-1 text-11 text-system-500">
                      Entregada {campana.custodiaRootEn ? new Date(campana.custodiaRootEn).toLocaleDateString("es-MX", { dateStyle: "medium", timeZone: "America/Mazatlan" }) : ""}
                    </p>
                  </div>
                )}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 text-13 text-system-600">
        <Link href="/sistema/campanas" className="font-semibold text-brand-700 hover:underline">Ver el listado general de campañas</Link>
      </p>
    </div>
  );
}
