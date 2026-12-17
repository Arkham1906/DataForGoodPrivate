import type { Metadata } from "next";
import { TEXTOS } from "@/lib/gamificacion/textos";
import Card from "@/components/ui/Card";
import FranjaDeLaPestana from "@/components/gamificacion/FranjaDeLaPestana";
import TrayectoriaDeRangos from "@/components/gamificacion/TrayectoriaDeRangos";
import AyudaDeRangos from "@/components/gamificacion/TablaDeRequisitosRango";
import { exigirUsuario } from "@/lib/session";
import { obtenerDatosDeTrayectoria } from "@/lib/gamificacion/mi-progreso";
import { obtenerResumenDeProgreso } from "@/lib/gamificacion/progreso";

export const metadata: Metadata = { title: "Rangos" };

export default async function TrayectoriaPage() {
  const usuario = await exigirUsuario();
  const progreso = await obtenerResumenDeProgreso(usuario.id);
  const datos = progreso ? await obtenerDatosDeTrayectoria(usuario.id, progreso) : null;

  if (!progreso || !datos) {
    return (
      <Card>
        <p className="text-13 text-system-600">{TEXTOS.progreso.error}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Franja común de las pestañas (2026-12-03, lienzo «5. Criterio común»): el número del rango vive aquí y ya no en «Tu rango». */}
      <FranjaDeLaPestana
        id="rangos-titulo"
        cifra={progreso.rangoActual}
        etiqueta={TEXTOS.camino.franja.etiqueta(progreso.totalDeRangos)}
        contexto={TEXTOS.camino.intro(progreso.rangoActual, progreso.totalDeRangos)}
        comoFunciona={TEXTOS.camino.franja.comoFunciona}
        etiquetaDeLaAyuda={TEXTOS.camino.franja.etiquetaDeLaAyuda}
        // 2026-12-17 (pedido del Dr.): la tabla de lo que pide cada rango vive en esta ventana, no en la pantalla.
        detalle={<AyudaDeRangos tabla={datos.tabla} actual={progreso.rangoActual} total={progreso.totalDeRangos} />}
        tamanoDeLaAyuda="amplia"
      />
      <TrayectoriaDeRangos
        actual={progreso.rangoActual}
        total={progreso.totalDeRangos}
        datos={datos}
        avatar={progreso.avatar}
      />
    </div>
  );
}
