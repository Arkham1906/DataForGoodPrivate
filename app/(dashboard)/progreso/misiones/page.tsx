// Pantalla /progreso/misiones, pestaña Misiones de «Mi progreso» (2026-11-04; diseño v10, SRS v1.3: RF-GAM-40 a 45, 75).
// De arriba abajo: franja con el total de misiones, lo que pide el rango y «Cómo cuentan» (2026-12-03), misiones de la
// primera semana (solo durante la semana de bienvenida, 2026-11-18, RF-GAM-103), diarias y semanales vigentes e historial. El título y las pestañas están en ../layout.tsx.
// Server Component. Acceso: sesión de usuario. Datos: obtenerMisiones() (lib/gamificacion/misiones.ts) y
// obtenerResumenDeProgreso(). Solo muestra: el avance se calcula al enviar, aceptar o guardar.

import type { Metadata } from "next";
import Card from "@/components/ui/Card";
import Ayuda from "@/components/gamificacion/Ayuda";
import AyudaEmergente from "@/components/ui/AyudaEmergente";
import GrupoDeMisiones from "@/components/gamificacion/GrupoDeMisiones";
import HistorialDeMisiones from "@/components/gamificacion/HistorialDeMisiones";
import { exigirUsuario } from "@/lib/session";
import { obtenerMisiones } from "@/lib/gamificacion/misiones";
import { obtenerResumenDeProgreso } from "@/lib/gamificacion/progreso";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { FichaDeRangoActual } from "@/lib/gamificacion/rangos";

export const metadata: Metadata = { title: "Misiones" };

const T = TEXTOS.misiones;

export default async function MisionesPage() {
  const usuario = await exigirUsuario();
  const [datos, progreso] = await Promise.all([obtenerMisiones(usuario.id), obtenerResumenDeProgreso(usuario.id)]);

  if (!datos) {
    return (
      <Card>
        <p className="text-[13px] text-system-600">{T.error}</p>
      </Card>
    );
  }

  const deInicio = datos.inicio.misiones.length > 0;
  // Cuándo cambian y las difíciles van en los íconos de información de cada grupo.
  const comoCuentan = [...T.comoCuentan, ...(deInicio ? [TEXTOS.misionesDeInicio.comoCuentan] : [])];
  // Lo que pide completar el rango actual (presentación del 2026-11-22, lib/gamificacion/rangos.ts).
  const actual = progreso?.fichas.find((f): f is FichaDeRangoActual => f.estado === "actual");
  const meta = actual?.requisitos.find((r) => r.clave === "misiones");

  return (
    <div className="space-y-5">
      {/* Franja con el dato (2026-12-03, lienzo «4. Misiones», pedido del Dr.): sustituye al encabezado oscuro; «Cómo
          cuentan» pasa de recuadro azul cielo a una ayuda emergente. */}
      <section
        aria-labelledby="misiones-titulo"
        className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-system-200 bg-white px-5 py-3.5 shadow-sm max-md:px-4"
      >
        <h2 id="misiones-titulo" className="flex items-baseline gap-2">
          <span className="font-mono text-[28px] font-extrabold leading-none text-brand-950">{new Intl.NumberFormat("es-MX").format(datos.total)}</span>
          <span className="text-sm font-bold text-system-900">{T.completadas(datos.total)}</span>
        </h2>
        {meta && actual && (
          <p className="min-w-[220px] flex-1 text-[13.5px] text-system-700">{T.metaDelRango(actual.numero, meta.meta, meta.cumplido ? 0 : meta.faltan)}</p>
        )}
        <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-bold text-brand-700">
          {T.comoCuentanTitulo}
          <AyudaEmergente etiqueta={T.comoCuentanEtiqueta}>
            <ul className="list-disc space-y-1.5 pl-4 text-left">
              {comoCuentan.map((texto) => (
                <li key={texto}>{texto}</li>
              ))}
            </ul>
          </AyudaEmergente>
        </span>
      </section>

      {deInicio && (
        <GrupoDeMisiones
          id="misiones-inicio"
          titulo={TEXTOS.misionesDeInicio.titulo}
          grupo={datos.inicio}
          etiquetaDelPlazo={TEXTOS.misionesDeInicio.plazo}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <GrupoDeMisiones id="misiones-diarias" titulo={T.diarias} grupo={datos.diarias} ayuda={<Ayuda concepto="cambioDeMisiones" />} />
        <GrupoDeMisiones
          id="misiones-semanales"
          titulo={T.semanales}
          grupo={datos.semanales}
          ayuda={<Ayuda concepto="cambioDeMisiones" />}
        />
      </div>

      <HistorialDeMisiones historial={datos.historial} />
    </div>
  );
}
