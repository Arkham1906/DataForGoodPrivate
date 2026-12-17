// Pantalla /progreso/historial, pestaña Historial de EXP de «Mi progreso» (2026-11-14; lienzo aprobado el mismo día;
// SRS v1.3: RF-GAM-03, 07, 37 a 39; descuento por reporte, A1 de la propuesta v1.4). Documento:
// claude/pantallas-v12/historial-exp-propuesta.md.
// De arriba abajo: franja común (FranjaDeLaPestana) con la EXP acumulada, de dónde viene (los descuentos solo si hay)
// y «Cómo se calcula» con los parámetros vigentes (2026-12-03), y los movimientos (HistorialDeExp). El título y las
// pestañas están en ../layout.tsx.
// Server Component. Acceso: sesión de usuario. Datos: obtenerHistorialDeExp().
// 2026-12-17 (pedido del Dr., lienzo «EXP: más opciones de filtro», opción A): los filtros y el orden de la lista viven
// en la URL (?filtro=&periodo=&campana=&calificacion=&dato=&potenciador=&orden=) y la primera página ya llega filtrada.

import type { Metadata } from "next";
import Card from "@/components/ui/Card";
import ButtonLink from "@/components/ui/ButtonLink";
import { EjemploDeAyuda, SeccionDeAyuda } from "@/components/ui/partes-de-ayuda";
import FranjaDeLaPestana from "@/components/gamificacion/FranjaDeLaPestana";
import HistorialDeExp from "@/components/gamificacion/HistorialDeExp";
import { exigirUsuario } from "@/lib/session";
import { obtenerHistorialDeExp } from "@/lib/gamificacion/historial-exp";
import { opcionesDesde, type ReglasDeExp } from "@/lib/gamificacion/historial-exp-tipos";
import { calificacionDesde } from "@/lib/aportes/calificacion";
import CalificacionConNombre from "@/components/gamificacion/CalificacionConNombre";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { redondearExp, type TipoDeAporte } from "@/lib/gamificacion/exp-reglas";
import { TEXTOS } from "@/lib/gamificacion/textos";

export const metadata: Metadata = { title: "Historial de EXP" };

const T = TEXTOS.historialDeExp;
const nf = new Intl.NumberFormat("es-MX");
const conSigno = (valor: number) => (valor > 0 ? `+${nf.format(valor)}` : valor < 0 ? `−${nf.format(-valor)}` : "0");

/** «Foto y archivo» → 20: los tipos con la misma base van juntos, en el orden del catálogo. */
function basesAgrupadas(expBase: ReglasDeExp["expBase"]): { tipos: string; base: number }[] {
  const grupos = new Map<number, string[]>();
  for (const [tipo, base] of Object.entries(expBase) as [TipoDeAporte, number][]) {
    grupos.set(base, [...(grupos.get(base) ?? []), NOMBRE_DE_TIPO[tipo]]);
  }
  return [...grupos.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([base, nombres]) => ({
      base,
      tipos: nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1].toLowerCase()}` : nombres[0],
    }));
}

function ComoSeCalcula({ reglas, hayDescuentos }: { reglas: ReglasDeExp; hayDescuentos: boolean }) {
  // Ejemplo con los parámetros vigentes: una foto con la calificación de mayor multiplicador, sin bonificaciones.
  const mejor = [...reglas.multiplicadores].sort((a, b) => b.multiplicador - a.multiplicador)[0];
  const mejorCalificacion = mejor ? calificacionDesde(mejor.calificacion) : null;
  const baseDeFoto = reglas.expBase.foto;
  return (
    <div className="flex flex-col gap-5">
      <p>
        <strong className="text-system-900">{T.comoFormula}</strong>
        {T.comoRedondeo}
      </p>

      <SeccionDeAyuda titulo={T.comoTiposEtiqueta}>
        <dl className="grid grid-cols-[minmax(0,1fr)_max-content] gap-x-3 gap-y-1">
          {basesAgrupadas(reglas.expBase).map((g) => (
            <div key={g.base} className="contents">
              <dt>{g.tipos}</dt>
              <dd className="font-bold text-system-900">{T.comoBase(g.base)}</dd>
            </div>
          ))}
        </dl>
      </SeccionDeAyuda>

      <SeccionDeAyuda titulo={T.comoCalificacionesEtiqueta}>
        <dl className="grid grid-cols-[minmax(0,1fr)_max-content] gap-x-3 gap-y-1">
          {reglas.multiplicadores.map((m) => {
            const calificacion = calificacionDesde(m.calificacion);
            return (
              <div key={m.calificacion} className="contents">
                <dt>{calificacion ? <CalificacionConNombre valor={calificacion} /> : m.calificacion}</dt>
                <dd className="font-mono font-bold text-system-900">{T.comoMultiplicador(m.multiplicador)}</dd>
              </div>
            );
          })}
        </dl>
      </SeccionDeAyuda>

      {mejor && mejorCalificacion && baseDeFoto > 0 && (
        <EjemploDeAyuda pie={T.comoEjemploPie}>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="font-bold">{NOMBRE_DE_TIPO.foto}</span>
            <CalificacionConNombre valor={mejorCalificacion} />
          </p>
          <p className="mt-1.5 font-mono text-base font-extrabold">
            {baseDeFoto} {T.comoMultiplicador(mejor.multiplicador)} = +{redondearExp(baseDeFoto * mejor.multiplicador)} EXP
          </p>
        </EjemploDeAyuda>
      )}

      <SeccionDeAyuda titulo={T.comoTambien}>
        <ul className="list-disc space-y-2 pl-5">
          <li>{T.comoPotenciador(reglas.bonificacionPotenciador)}</li>
          {reglas.bienvenida && <li>{T.comoBienvenida(reglas.bienvenida.bonificacion, reglas.bienvenida.dias)}</li>}
          <li>{T.comoBono(reglas.bono.porcentaje, reglas.bono.cuotaMinima, reglas.bono.minimo, reglas.bono.maximo)}</li>
          <li>{T.comoMisiones}</li>
          {hayDescuentos && <li>{T.comoDescuento}</li>}
        </ul>
      </SeccionDeAyuda>
      <p className="text-13">{T.comoPie}</p>
    </div>
  );
}

export default async function HistorialDeExpPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const usuario = await exigirUsuario();
  const datos = await obtenerHistorialDeExp(usuario.id, opcionesDesde(await searchParams));

  if (!datos) {
    return (
      <Card>
        <p className="text-13 text-system-600">{T.error}</p>
      </Card>
    );
  }

  const desglose = [
    { clave: "aportes", etiqueta: T.desgloseCorto.aportes, valor: datos.desglose.aportes, ver: true },
    { clave: "misiones", etiqueta: T.desgloseCorto.misiones, valor: datos.desglose.misiones, ver: true },
    { clave: "bonos", etiqueta: T.desgloseCorto.bonos, valor: datos.desglose.bonos, ver: true },
    { clave: "descuentos", etiqueta: T.desgloseCorto.descuentos, valor: datos.desglose.descuentos, ver: datos.hayDescuentos },
    { clave: "ajustes", etiqueta: T.desgloseCorto.ajustes, valor: datos.desglose.ajustes, ver: datos.hayAjustes },
  ].filter((d) => d.ver);

  return (
    <div className="space-y-5">
      {/* Franja común de las pestañas (2026-12-03, lienzo «5. Criterio común»): sustituye al encabezado oscuro, a las
          tarjetas del desglose y al recuadro azul cielo «Cómo se calcula», que ahora se abre desde el botón. */}
      <FranjaDeLaPestana
        id="historial-titulo"
        cifra={datos.total}
        etiqueta={T.total}
        contexto={datos.hayMovimientos ? desglose.map((d) => `${d.etiqueta} ${conSigno(d.valor)}`).join(" · ") : undefined}
        comoFunciona={T.comoTitulo}
        etiquetaDeLaAyuda={T.comoEtiqueta}
        detalle={datos.hayMovimientos && datos.reglas ? <ComoSeCalcula reglas={datos.reglas} hayDescuentos={datos.hayDescuentos} /> : undefined}
      />

      {datos.enCamino > 0 && (
        <p role="status" className="flex items-center gap-2.5 rounded-lg border border-dashed border-brand-200 bg-brand-50 px-4 py-2.5 text-13 text-brand-800">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
            <path d="M5 22h14 M5 2h14 M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22 M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
          </svg>
          <span>
            <strong>{T.enCamino(datos.enCamino)}</strong> {T.enCaminoDetalle}
          </span>
        </p>
      )}

      {datos.hayMovimientos ? (
        <HistorialDeExp inicial={datos.pagina} opcionesIniciales={datos.opciones} campanas={datos.campanas} hayDescuentos={datos.hayDescuentos} />
      ) : (
        <Card>
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <span aria-hidden="true" className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-success-50 text-success-700">
              <svg viewBox="0 0 16 16" width="22" height="22" fill="currentColor">
                <path d="M8 1.2c.3 0 .5.2.6.5l.9 3.3c.1.4.4.7.8.8l3.3.9c.3.1.5.3.5.6s-.2.5-.5.6l-3.3.9c-.4.1-.7.4-.8.8l-.9 3.3c-.1.3-.3.5-.6.5s-.5-.2-.6-.5l-.9-3.3c-.1-.4-.4-.7-.8-.8l-3.3-.9c-.3-.1-.5-.3-.5-.6s.2-.5.5-.6l3.3-.9c.4-.1.7-.4.8-.8l.9-3.3c.1-.3.3-.5.6-.5Z" />
              </svg>
            </span>
            <h2 className="text-14 font-bold text-system-900">{T.vacioTitulo}</h2>
            <p className="max-w-sm text-13 text-system-600">{T.vacioTexto}</p>
            <ButtonLink href="/campanas" variant="primary">{T.vacioCta}</ButtonLink>
          </div>
        </Card>
      )}
    </div>
  );
}
