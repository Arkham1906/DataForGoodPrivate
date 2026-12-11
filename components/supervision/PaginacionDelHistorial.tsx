"use client";

import { useRouter } from "next/navigation";
import PaginacionDeCampanas from "@/components/campanas/PaginacionDeCampanas";
import { rutaDelHistorialDeSupervision } from "@/lib/moderacion/rutas";
import type { FiltrosDelHistorial } from "@/lib/supervision/filtros-de-historial";

export default function PaginacionDelHistorial({ pagina, total, enCampanas, filtros }: { pagina: number; total: number; enCampanas: boolean; filtros: FiltrosDelHistorial }) {
  const router = useRouter();
  return (
    <PaginacionDeCampanas
      pagina={pagina}
      total={total}
      nombre="historial de supervisión"
      alCambiar={(numero) => router.push(rutaDelHistorialDeSupervision(numero, enCampanas, filtros))}
    />
  );
}
