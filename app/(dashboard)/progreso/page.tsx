// Pantalla /progreso, pestaña Resumen de «Mi progreso». Historia: 2026-11-23 (vuelve a ser la entrada), 2026-11-29
// (encabezado oscuro, tarjetas y racha), 2026-12-05 («Tu impacto»), 2026-12-10 (la racha sube).
// Rehecha el 2026-12-17 (lienzo «Resumen: Mi progreso de un vistazo», opción «B simplificada», elegida por Andrey): el
// Resumen es la guía para explorar todo Mi progreso, con un poco de cada pestaña en su orden y sin saturar (una cifra y
// una acción por tarjeta). Mosaico: el avatar con su rango y el anillo de avance (Avatar y Rangos) · Racha · EXP ·
// Medallas · Retos · Clasificación · Tu impacto (fichas de lo logrado y tres gráficas). Se quitó el encabezado «Un
// aporte más» (la racha lleva «Aportar hoy») y las tres tarjetas de cifras de antes.
// Server Component. Acceso: sesión de usuario. Solo lectura. Si falla un dato, su tarjeta lo dice con «—» o un aviso y las
// demás siguen; sin el progreso no hay pantalla.

import type { Metadata } from "next";
import Card from "@/components/ui/Card";
import { exigirUsuario } from "@/lib/session";
import { obtenerResumenDeProgreso } from "@/lib/gamificacion/progreso";
import { obtenerMisiones } from "@/lib/gamificacion/misiones";
import { obtenerPantallaDeMedallas } from "@/lib/gamificacion/medallas-pantalla";
import { obtenerHistorialDeExp } from "@/lib/gamificacion/historial-exp";
import { rutaDePantalla } from "@/lib/gamificacion/pantallas-de-progreso";
import { obtenerExtrasDelResumen } from "@/lib/gamificacion/resumen-del-dia";
import { obtenerTuImpacto } from "@/lib/gamificacion/tu-impacto";
import { retoDeHoy } from "@/lib/gamificacion/reto-del-dia";
import { lugarEnLaClasificacion } from "@/lib/gamificacion/clasificacion";
import { rolesDelAvatar } from "@/lib/gamificacion/avatar-roles";
import { aparienciaDeLaCuenta, etapaDeLaCuenta, objetosDeLaCuenta } from "@/lib/gamificacion/avatar";
import { leerManifiesto, manifiestoVisible, proximoCambioDeEtapa } from "@/lib/gamificacion/avatar-capas";
import { inventarioDelAvatar } from "@/lib/gamificacion/objetos-avatar-servidor";
import { MISIONES_PARA_RECOMPENSA } from "@/lib/gamificacion/reto-tipos";
import { TEXTOS } from "@/lib/gamificacion/textos";
import { zonaDetectadaDe } from "@/lib/ubicacion/zona-detectada";
import AvatarDelResumen from "@/components/gamificacion/resumen/AvatarDelResumen";
import { TarjetaDeClasificacion, TarjetaDeExp, TarjetaDeMedallas, TarjetaDeRetosDiarios, TarjetaDeRetosSemanales } from "@/components/gamificacion/resumen/MosaicoDelResumen";
import TuImpacto from "@/components/gamificacion/resumen/TuImpacto";
import SeccionDeRacha from "@/components/gamificacion/resumen/SeccionDeRacha";
import RefrescarAlVolver from "@/components/gamificacion/resumen/RefrescarAlVolver";

export const metadata: Metadata = { title: "Mi progreso" };

const T = TEXTOS.resumen;

function Aviso({ que }: { que: string }) {
  return (
    <Card>
      <p className="text-13 text-system-600">{T.error(que)}</p>
    </Card>
  );
}

export default async function ResumenPage() {
  const usuario = await exigirUsuario();
  const id = Number(usuario.id);
  // La zona por GPS decide las campañas sugeridas de los extras; el resto de los datos no la espera.
  const extras = zonaDetectadaDe(id)
    .catch(() => null)
    .then((zona) => obtenerExtrasDelResumen(usuario, zona));
  const [progreso, misiones, medallas, historial, impacto, datosNuevos, reto, lugar, roles, etapa, apariencia, objetos, manifiesto] =
    await Promise.all([
      obtenerResumenDeProgreso(usuario.id),
      obtenerMisiones(usuario.id),
      obtenerPantallaDeMedallas(usuario.id),
      obtenerHistorialDeExp(usuario.id),
      obtenerTuImpacto(usuario.id),
      extras,
      retoDeHoy(id).catch(() => null),
      lugarEnLaClasificacion({ categoria: "aportes", periodo: "siempre", usuarioId: id }),
      rolesDelAvatar(usuario.id).catch(() => new Set<string>()),
      etapaDeLaCuenta(usuario.id),
      aparienciaDeLaCuenta(usuario.id),
      objetosDeLaCuenta(usuario.id),
      leerManifiesto(),
    ]);

  if (!progreso) return <Aviso que="tu progreso" />;

  const rutas = {
    avatar: rutaDePantalla("avatar"),
    rangos: rutaDePantalla("trayectoria"),
    exp: rutaDePantalla("historial"),
    medallas: rutaDePantalla("medallas"),
    retos: rutaDePantalla("misiones"),
    clasificacion: rutaDePantalla("leaderboard"),
  };

  // Avatar: la misma lectura que la pestaña Avatar (capas que ya puede ver y el conteo del inventario).
  const poseidos = new Set(objetos.map((o) => o.clave));
  const inventario = inventarioDelAvatar(poseidos);

  // Retos diarios: sin reto hoy (sin campañas) no hay línea. Semanales: los normales (la sorpresa va aparte).
  const diarios =
    reto && reto.estado !== "sin_reto" && reto.estado !== "vencido"
      ? {
          cumplidos: reto.cumplidos,
          total: MISIONES_PARA_RECOMPENSA,
          estado: reto.estado,
          reloj: reto.estado === "en_curso" && reto.segundosRestantes !== null ? TEXTOS.reto.quedan(reto.segundosRestantes) : null,
        }
      : null;
  const normales = misiones ? misiones.semanales.misiones.filter((m) => !m.sorpresa) : [];
  const semanales = normales.length > 0 ? { hechos: normales.filter((m) => m.completada).length, total: normales.length, dragon: roles.has("semanal") } : null;

  return (
    <div className="space-y-4">
      <RefrescarAlVolver />

      <div className="grid gap-4 lg:grid-cols-12">
        {manifiesto ? (
          <AvatarDelResumen
            className="lg:col-span-5 lg:row-span-2"
            datos={{
              apariencia,
              etapa,
              capas: manifiestoVisible(manifiesto.manifiesto, etapa, poseidos).capas,
              huella: manifiesto.huella,
              rango: { numero: progreso.rangoActual, total: progreso.totalDeRangos, nombre: progreso.nombreDelRango },
              siguiente: progreso.siguiente ? { cumplidos: progreso.siguiente.cumplidos, activos: progreso.siguiente.activos } : null,
              objetos: { tiene: inventario.tiene, total: inventario.total },
              proximaEtapa: proximoCambioDeEtapa(progreso.rangoActual),
              rutas: { avatar: rutas.avatar, rangos: rutas.rangos },
            }}
          />
        ) : (
          <div className="lg:col-span-5 lg:row-span-2">
            <Aviso que="tu avatar" />
          </div>
        )}

        <SeccionDeRacha className="lg:col-span-7" racha={progreso.racha} minutosParaMedianoche={datosNuevos.minutosParaMedianoche} />

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          <TarjetaDeExp
            total={historial ? historial.total : null}
            semana={datosNuevos.expDeLaSemana}
            desglose={historial ? historial.desglose : null}
            href={rutas.exp}
          />
          <TarjetaDeMedallas
            conseguidas={medallas ? medallas.medallas.filter((m) => m.nivel > 0).length : null}
            total={medallas ? medallas.medallas.length : null}
            cerca={medallas?.cerca[0] ?? null}
            href={rutas.medallas}
          />
        </div>

        {/* 2026-12-17 (pedido del Dr.): retos diarios y semanales en tarjetas separadas, junto a la clasificación. */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-3">
          <TarjetaDeRetosDiarios diarios={diarios} href={rutas.retos} />
          <TarjetaDeRetosSemanales semanales={semanales} href={rutas.retos} />
          <TarjetaDeClasificacion lugar={lugar} href={rutas.clasificacion ? `${rutas.clasificacion}#mi-lugar` : null} />
        </div>
      </div>

      {impacto ? <TuImpacto datos={impacto} /> : <Aviso que="tu impacto" />}
    </div>
  );
}
