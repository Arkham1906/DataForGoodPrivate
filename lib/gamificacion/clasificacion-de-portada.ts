// Datos de la Clasificación global de la landing (2026-12-11, a pedido del usuario: la misma que la de Mi progreso,
// /progreso/leaderboard, con lo que la landing ya mostraba). Junta en una sola llamada las 10 primeras personas
// (LIDERES_POR_CATEGORIA) de cada tabla: aportes y temática por periodo (obtenerTablasPorPeriodo), rango por enfoque,
// el último podio cerrado del reto, los retos seguidos y las coronas. Va aparte de clasificacion.ts porque
// reto-podio.ts ya importa ese archivo.
// Pública: sin nada de quien mira (usuarioId 0 no existe; en «rango» va solo el número). Cada consulta atrapa su
// propio error y devuelve su tabla vacía.

import { enfoquesActivos } from "@/lib/gamificacion/enfoque";
import { obtenerClasificacion, obtenerTablasPorPeriodo } from "@/lib/gamificacion/clasificacion";
import { coronasVigentes, obtenerClasificacionDelReto } from "@/lib/gamificacion/reto-podio";
import { obtenerClasificacionDeRachas } from "@/lib/gamificacion/reto-racha";
import { LIDERES_POR_CATEGORIA, type ClasificacionDeLaPortada } from "@/lib/gamificacion/tipos";

/** Nadie tiene la id 0: las consultas del reto piden a quien mira y la landing no tiene a nadie. */
const NADIE = 0;

export async function obtenerClasificacionDeLaPortada(): Promise<ClasificacionDeLaPortada> {
  const tramo = { porPagina: LIDERES_POR_CATEGORIA, usuarioId: NADIE };
  const [porPeriodo, enfoques, reto, seguidos, coronas] = await Promise.all([
    obtenerTablasPorPeriodo(),
    enfoquesActivos(),
    obtenerClasificacionDelReto(tramo),
    obtenerClasificacionDeRachas(tramo),
    coronasVigentes(),
  ]);
  const porEnfoque = await Promise.all(
    enfoques.map((e) => obtenerClasificacion({ categoria: "rango", enfoque: e.clave, porPagina: LIDERES_POR_CATEGORIA })),
  );
  return {
    porPeriodo,
    enfoques: enfoques.map((e, i) => ({ ...e, lideres: porEnfoque[i].lideres })),
    reto: { fecha: reto.fecha, haySiguiente: reto.haySiguiente, lideres: reto.lideres },
    seguidos: seguidos.lideres,
    coronas: [...coronas],
  };
}
