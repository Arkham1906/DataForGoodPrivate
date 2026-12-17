// Pantalla /sistema/campanas/en-custodia: lista las campañas entregadas voluntariamente al SuperUsuario.
// Acceso: sesión raíz. Datos: listarCampanasEnCustodiaRoot(); cada campaña abre su ficha de administración.

import type { Metadata } from "next";

import PestanasDeCampanas from "@/components/sistema/PestanasDeCampanas";
import CampanasEnCustodia from "./CampanasEnCustodia";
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
        <p className="mt-1 text-13 text-system-600">Administra las campañas que sus creadores entregaron al SuperUsuario. Abre una para revisar aportes, reanudarla o asignarla o invitar a otra persona para que la gestione.</p>
        <p className="mt-1 text-13 text-system-500">{campanas.length} {campanas.length === 1 ? "campaña" : "campañas"}</p>
      </header>

      <CampanasEnCustodia campanas={campanas} />
    </div>
  );
}
