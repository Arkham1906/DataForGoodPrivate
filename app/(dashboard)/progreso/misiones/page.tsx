// Pantalla /progreso/misiones, pestaña Misiones de «Mi progreso» (2026-11-04; diseño v10, SRS v1.3: RF-GAM-40 a 45, 75).
// De arriba abajo: franja común (FranjaDeLaPestana) con el total de misiones, lo que pide el rango y «Cómo cuentan» (2026-12-03), misiones de la
// primera semana (solo durante la semana de bienvenida, 2026-11-18, RF-GAM-103), diarias y semanales vigentes e historial. El título y las pestañas están en ../layout.tsx.
// Server Component. Acceso: sesión de usuario. Datos: obtenerMisiones() (lib/gamificacion/misiones.ts) y
// obtenerResumenDeProgreso(). Solo muestra: el avance se calcula al enviar, aceptar o guardar.

import TarjetaDelReto from "@/components/gamificacion/reto/TarjetaDelReto";
import { retoDeHoy } from "@/lib/gamificacion/reto-del-dia";
import GuiaDePrimeraSemana from "@/components/gamificacion/bienvenida/GuiaDePrimeraSemana";
import { obtenerGuia } from "@/lib/gamificacion/guia-primera-semana";
import type { Metadata } from "next";
import Card from "@/components/ui/Card";
import TarjetaDeSeccion from "@/components/ui/TarjetaDeSeccion";
import TituloDeSeccion from "@/components/ui/TituloDeSeccion";
import AyudaDelRetoSemanal from "@/components/gamificacion/AyudaDelRetoSemanal";
import FranjaDeLaPestana from "@/components/gamificacion/FranjaDeLaPestana";
import GrupoDeMisiones from "@/components/gamificacion/GrupoDeMisiones";
import HistorialDeMisiones from "@/components/gamificacion/HistorialDeMisiones";
import { exigirUsuario } from "@/lib/session";
import { obtenerMisiones } from "@/lib/gamificacion/misiones";
import { rolesDelAvatar } from "@/lib/gamificacion/avatar-roles";
import { obtenerResumenDeProgreso } from "@/lib/gamificacion/progreso";
import { TEXTOS } from "@/lib/gamificacion/textos";
import type { FichaDeRangoActual } from "@/lib/gamificacion/rangos";

export const metadata: Metadata = { title: "Retos" };

const T = TEXTOS.misiones;

export default async function MisionesPage() {
  const usuario = await exigirUsuario();
  const [datos, progreso, reto, roles] = await Promise.all([
    obtenerMisiones(usuario.id),
    obtenerResumenDeProgreso(usuario.id),
    retoDeHoy(usuario.id),
    rolesDelAvatar(usuario.id).catch(() => new Set<string>()),
  ]);

  if (!datos) {
    return (
      <Card>
        <p className="text-13 text-system-600">{T.error}</p>
      </Card>
    );
  }

  const deInicio = datos.inicio.misiones.length > 0;
  const guia = deInicio ? await obtenerGuia(usuario.id, datos.inicio) : null;
  // Cuándo cambian y las difíciles van en los íconos de información de cada grupo.
  const comoCuentan = [...T.comoCuentan, ...(deInicio ? [TEXTOS.misionesDeInicio.comoCuentan] : [])];
  // Lo que pide completar el rango actual (presentación del 2026-11-22, lib/gamificacion/rangos.ts).
  const actual = progreso?.fichas.find((f): f is FichaDeRangoActual => f.estado === "actual");
  const meta = actual?.requisitos.find((r) => r.clave === "misiones");

  return (
    <div className="space-y-5">
      {/* Franja común de las pestañas (2026-12-03, lienzo «5. Criterio común»): sustituye al encabezado oscuro; «Cómo
          cuentan» pasa de recuadro azul cielo a una ayuda emergente. */}
      <FranjaDeLaPestana
        id="misiones-titulo"
        cifra={datos.total}
        etiqueta={T.completadas(datos.total)}
        contexto={meta && actual ? T.metaDelRango(actual.numero, meta.meta, meta.cumplido ? 0 : meta.faltan) : undefined}
        comoFunciona={T.comoCuentanTitulo}
        etiquetaDeLaAyuda={T.comoCuentanEtiqueta}
        ayuda={
          <ul className="list-disc space-y-1.5 pl-4 text-left">
            {comoCuentan.map((texto) => (
              <li key={texto}>{texto}</li>
            ))}
          </ul>
        }
      />

      {/* Primera semana como guía de 5 pasos (2026-12-05); si la guía falla, la lista de siempre. */}
      {deInicio &&
        (guia ? (
          <GuiaDePrimeraSemana guia={guia} />
        ) : (
          <GrupoDeMisiones
            id="misiones-inicio"
            titulo={TEXTOS.misionesDeInicio.titulo}
            grupo={datos.inicio}
            etiquetaDelPlazo={TEXTOS.misionesDeInicio.plazo}
          />
        ))}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {reto.estado === "sin_reto" ? <TarjetaDeSeccion aria-labelledby="reto-sin-campanas" className="flex flex-col gap-1.5">
            <TituloDeSeccion id="reto-sin-campanas">{TEXTOS.reto.nombre}</TituloDeSeccion>
            <p className="text-sm text-system-600">Por ahora no hay campañas disponibles para ti.</p>
          </TarjetaDeSeccion> : <TarjetaDelReto inicial={reto} />}
        <GrupoDeMisiones
          id="misiones-semanales"
          titulo={T.semanales}
          grupo={datos.semanales}
          ayuda={<AyudaDelRetoSemanal />}
          retoSemanal
          dragon={roles.has("semanal")}
        />
      </div>

      {datos.diarias.misiones.some((m) => !m.completada) && (
        <GrupoDeMisiones id="misiones-en-transicion" titulo="Retos asignados anteriormente" grupo={datos.diarias} />
      )}
      <HistorialDeMisiones historial={datos.historial} />

    </div>
  );
}
