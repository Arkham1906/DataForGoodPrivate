// Pantalla /progreso, pestaña Resumen de «Mi progreso» (2026-11-23; pedido del Dr., lienzo «Resumen e Inicio compacto»
// aprobado el mismo día). Del 12 al 23 nov esta ruta redirigía a Trayectoria (hoy «Progreso»); vuelve a ser la entrada.
// Rehecha el 2026-11-29 con las decisiones del responsable del 28 nov (lienzo «Resumen con mejoras»): el «uno más».
// De arriba abajo: encabezado oscuro (frase del día, racha, misión lista, rango solo si un aporte lo completa y el botón
// Aportar con la campaña sugerida) · tres tarjetas (EXP, medallas y misiones, atajos a su pestaña) · Racha · Tu impacto.
// 2026-12-10 (pedido del Dr.): la racha subió, antes iba al final; las tarjetas muestran algo más que la cifra.
// 2026-12-05 (pedido del Dr.: el Resumen repetía otras pestañas y no mostraba nada nuevo; lienzo «7. Tu impacto»): se
// quitaron las secciones EXP, Misiones y Logros (el detalle sigue en Historial de EXP, Misiones y Logros) y entró «Tu
// impacto» como sección. La racha conserva su sección completa. El rango sigue en el encabezado y en su pestaña.
// Server Component. Acceso: sesión de usuario. Solo lectura. Datos: obtenerResumenDeProgreso(), obtenerMisiones(),
// obtenerPantallaDeMedallas() y obtenerHistorialDeExp(), los mismos de cada pestaña (aquí solo sus cifras),
// obtenerExtrasDelResumen() (lib/gamificacion/resumen-del-dia.ts: campaña sugerida, aportantes de hoy y minutos para
// medianoche) y obtenerTuImpacto() (lib/gamificacion/tu-impacto.ts). Si falla uno, su bloque lo dice y los demás siguen;
// sin el progreso no hay pantalla.

import type { Metadata } from "next";
import Card from "@/components/ui/Card";
import { exigirUsuario } from "@/lib/session";
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import { obtenerResumenDeProgreso } from "@/lib/gamificacion/progreso";
import { obtenerMisiones } from "@/lib/gamificacion/misiones";
import { obtenerPantallaDeMedallas } from "@/lib/gamificacion/medallas-pantalla";
import { obtenerHistorialDeExp } from "@/lib/gamificacion/historial-exp";
import { rutaDePantalla } from "@/lib/gamificacion/pantallas-de-progreso";
import { obtenerExtrasDelResumen } from "@/lib/gamificacion/resumen-del-dia";
import { obtenerTuImpacto } from "@/lib/gamificacion/tu-impacto";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { zonaDetectadaDe } from "@/lib/ubicacion/zona-detectada";
import EncabezadoDelResumen from "@/components/gamificacion/resumen/EncabezadoDelResumen";
import CifrasDelResumen, { type MisionProxima } from "@/components/gamificacion/resumen/CifrasDelResumen";
import { misionesPorCercania } from "@/components/gamificacion/resumen/misionesPorCercania";
import TuImpacto from "@/components/gamificacion/resumen/TuImpacto";
import SeccionDeRacha from "@/components/gamificacion/resumen/SeccionDeRacha";
import RefrescarAlVolver from "@/components/gamificacion/resumen/RefrescarAlVolver";

export const metadata: Metadata = { title: "Mi progreso" };

const T = TEXTOS.resumen;

function Aviso({ que }: { que: string }) {
  return (
    <Card>
      <p className="text-[13px] text-system-600">{T.error(que)}</p>
    </Card>
  );
}

export default async function ResumenPage() {
  const usuario = await exigirUsuario();
  // La zona por GPS decide qué campañas «para ti» hay; el resto de los datos no la espera.
  const extras = zonaDetectadaDe(Number(usuario.id))
    .catch(() => null)
    .then((zona) => obtenerExtrasDelResumen(usuario, zona));
  const [progreso, misiones, medallas, historial, impacto, datosNuevos] = await Promise.all([
    obtenerResumenDeProgreso(usuario.id),
    obtenerMisiones(usuario.id),
    obtenerPantallaDeMedallas(usuario.id),
    obtenerHistorialDeExp(usuario.id),
    obtenerTuImpacto(usuario.id),
    extras,
  ]);

  if (!progreso) return <Aviso que="tu progreso" />;

  const hoy = hoyEnTepic();
  // La misión más próxima: en la semana de bienvenida, la de inicio; después, la diaria o semanal más avanzada. La
  // sorpresa no entra: tiene su propia tarjeta en Misiones.
  let proxima: MisionProxima | null = null;
  if (misiones) {
    const deInicio = misiones.inicio.misiones.find((m) => !m.completada);
    const candidata = misionesPorCercania(misiones.diarias, misiones.semanales).find(({ m }) => !m.sorpresa);
    if (deInicio) proxima = { mision: deInicio, etiqueta: TEXTOS.misionesDeInicio.titulo };
    else if (candidata) proxima = { mision: candidata.m, etiqueta: T.misiones[candidata.periodo] };
  }
  const hayMisiones = !!misiones && misiones.diarias.misiones.length + misiones.semanales.misiones.length > 0;
  const sinProxima = !misiones ? T.error("tus misiones") : hayMisiones ? T.misiones.todasCompletas : T.misiones.sinMisiones;
  const rutas = {
    misiones: rutaDePantalla("misiones"),
    medallas: rutaDePantalla("medallas"),
    historial: rutaDePantalla("historial"),
  };

  return (
    <div className="space-y-4">
      <RefrescarAlVolver />
      <EncabezadoDelResumen
        progreso={progreso}
        misiones={misiones}
        campanas={datosNuevos.campanas}
        hoy={hoy}
        expMinimaPorAporte={datosNuevos.expMinimaPorAporte}
      />

      <CifrasDelResumen
        expTotal={historial ? historial.total : null}
        logrosConseguidos={medallas ? medallas.medallas.filter((m) => m.nivel > 0).length : null}
        logrosTotal={medallas ? medallas.medallas.length : null}
        expDeLaSemana={datosNuevos.expDeLaSemana}
        desglose={historial ? historial.desglose : null}
        medallasCerca={medallas ? medallas.cerca.slice(0, 2) : null}
        misionesCompletadas={misiones ? misiones.total : null}
        proxima={proxima}
        sinProxima={sinProxima}
        rutas={{ historial: rutas.historial, medallas: rutas.medallas, misiones: rutas.misiones }}
      />

      <SeccionDeRacha racha={progreso.racha} minutosParaMedianoche={datosNuevos.minutosParaMedianoche} />

      {impacto ? <TuImpacto datos={impacto} /> : <Aviso que="tu impacto" />}
    </div>
  );
}
