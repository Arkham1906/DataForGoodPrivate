// Sección Logros del Resumen (2026-11-29; decisiones del 28 nov): cuántos logros conseguiste (con nivel 1 o más) de los
// que hay, cuántos están a punto de subir y los tres más cerca de su siguiente nivel. Desde el 2026-12-03 la cifra es
// «Logros conseguidos 7 de 14», como en el lienzo y en el orden que pidió el Dr.; antes «14 por subir · 14 en total». La parte rayada y «a N aportes» salen solo en los que sí avanzan de uno en uno
// con un aporte y están a tres o menos (lib/gamificacion/uno-mas.ts); a los demás se les dice cuánto falta, sin marca.
// Server Component. Datos: obtenerPantallaDeMedallas() (los mismos de la pestaña Logros).

import { TEXTOS } from "@/lib/gamificacion/textos";
import type { PantallaDeMedallas } from "@/lib/gamificacion/medallas";
import { aportesParaSubirLogro, limitarMarcas, parteDelProximoAporte } from "@/lib/gamificacion/uno-mas";
import { FilaDelResumen, TarjetaDeMeta } from "./FilaDelResumen";

const T = TEXTOS.resumen.logros;
const nf = new Intl.NumberFormat("es-MX");

export default function SeccionDeLogros({ medallas, enlace }: { medallas: PantallaDeMedallas; enlace: string | null }) {
  const conseguidos = medallas.medallas.filter((m) => m.nivel > 0).length;
  const tarjetas = limitarMarcas(medallas.cerca.map((m) => ({ m, aportes: aportesParaSubirLogro(m) })));
  // «A punto de subir»: solo los marcados «a N aportes» (a 3 o menos), no cualquiera de los tres más cercanos.
  const aPunto = tarjetas.filter((t) => t.aportes !== null).length;

  return (
    <FilaDelResumen
      id="resumen-logros"
      etiqueta={T.titulo}
      cifra={nf.format(conseguidos)}
      cifraExtra={T.deTotal(medallas.medallas.length)}
      detalle={aPunto > 0 ? T.aPuntoDeSubir(aPunto) : undefined}
      enlace={enlace ? { texto: T.verTodos, href: enlace } : null}
    >
      {tarjetas.length === 0 ? (
        <p className="col-span-full text-[13px] text-system-600">{T.sinCerca}</p>
      ) : (
        tarjetas.map(({ m, aportes }) => (
          <TarjetaDeMeta
            key={m.clave}
            titulo={m.nombre}
            avance={`${nf.format(m.valor)}/${nf.format(m.umbral)}`}
            hecho={m.valor / Math.max(1, m.umbral)}
            rayado={parteDelProximoAporte(m.umbral)}
            aportes={aportes}
            detalle={aportes === null ? `${T.hacia(m.nivelSiguiente)} · ${T.faltan(Math.max(0, m.umbral - m.valor))}` : T.hacia(m.nivelSiguiente)}
            textoDeLaBarra={`${m.nombre}: ${TEXTOS.resumen.barra(m.valor, m.umbral, aportes)}`}
          />
        ))
      )}
    </FilaDelResumen>
  );
}
