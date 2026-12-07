// Pantalla /mis-campanas/nueva: crear campaña, o editar una con ?edit=<id>.
// Solo monta NuevaCampanaForm.tsx, que hace todo el trabajo. Es pantalla de concentración (2026-12-06): las
// celebraciones esperan con el chip de la barra (lib/gamificacion/celebraciones-en-espera.ts).

import { Suspense } from "react";
import NuevaCampanaForm from "./NuevaCampanaForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Crear o editar campaña" };

export default function NuevaCampanaPage() {
  return (
    <div data-pantalla-de-concentracion="" className="contents">
      <Suspense fallback={null}>
        <NuevaCampanaForm />
      </Suspense>
    </div>
  );
}
