"use client";

// Aportes uno por uno en /aportes (2026-12-15, a pedido del usuario: "como se muestran los aportes en Mis aportes"):
// las mismas tarjetas y la misma elección de lista o cuadrícula, con quién lo envió y el botón «Borrar» del
// SuperUsuario. La lista llega ya filtrada, ordenada y paginada del servidor (buscarAportes de lib/aportes/bandeja.ts).
// La agrupada por persona es la pestaña «Por usuario» (lista.tsx).

import BotonBorrarAporte from "@/components/aportes/BotonBorrarAporte";
import EstrellasDeCalificacion from "@/components/aportes/EstrellasDeCalificacion";
import { SelectorDeVistaAportes, useVistaDeAportes } from "@/components/aportes/ListadoDeAportes";
import TarjetaDeAporte from "@/components/aportes/TarjetaDeAporte";
import { ESTILOS_DE_APORTE as estilos } from "@/components/aportes/estilos-de-aportes";
import { MiniaturaDeAporte } from "@/components/ui/ArchivoDelAporte";
import Tag from "@/components/ui/Tag";
import type { FilaDeAporte } from "@/lib/aportes/bandeja";

/** Su propia preferencia: no cambia la vista de Mis aportes en el mismo navegador. */
const CLAVE_VISTA = "dfg:panel:aportes:vista";

// enviadoEn ya viene en hora de Tepic: se formatea en UTC para no moverla.
const FECHA = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });

function formatearEnvio(enviadoEn: string): string {
  const [dia, hora] = enviadoEn.split("T");
  const [y, m, d] = dia.split("-").map(Number);
  return `${FECHA.format(new Date(Date.UTC(y, m - 1, d))).replace(".", "")} · ${hora}`;
}

export function SelectorDeVistaDelPanel({ enBarra = false }: { enBarra?: boolean }) {
  return <SelectorDeVistaAportes persistKey={CLAVE_VISTA} enBarra={enBarra} />;
}

export default function TarjetasDeAportes({ aportes }: { aportes: FilaDeAporte[] }) {
  const cuadricula = useVistaDeAportes(CLAVE_VISTA);
  const miniatura = cuadricula ? estilos.miniaturaCuadricula : estilos.miniaturaLista;

  return (
    <ul aria-label="Aportes" className={cuadricula ? estilos.rejilla : estilos.filas}>
      {aportes.map((a) => (
        // «Borrar» va fuera de la tarjeta: toda ella es un enlace.
        <li key={a.id} className={`flex min-w-0 flex-col gap-2 ${cuadricula ? "" : "md:flex-row md:items-center md:gap-3"}`}>
          <div className="min-w-0 flex-1">
            <TarjetaDeAporte
              href={a.href}
              cuadricula={cuadricula}
              titulo={a.campana}
              descripcion={`${a.participante} · ${a.resumen ?? "Vía enlace público, sin registro"}`}
              miniatura={a.archivoBorrado ? (
                <div className={`${miniatura} grid place-items-center rounded-lg border border-system-200 bg-system-50 text-center ${estilos.datos}`}>Archivo eliminado</div>
              ) : (
                <MiniaturaDeAporte
                  aporteId={a.id}
                  tipo={a.tipoArchivo}
                  mimeType={a.mimeArchivo}
                  sinArchivo={a.sinArchivo}
                  alt={`Vista previa de ${a.tipo.toLowerCase()} en ${a.campana}`}
                  className={miniatura}
                />
              )}
              estado={<Tag tone={a.etapa.tono} className={estilos.etiqueta}>{a.etapa.texto}</Tag>}
              detalles={<>
                <span className="font-semibold">{a.tipo}</span>
                <span>{formatearEnvio(a.enviadoEn)}</span>
                <span>Aporte #{a.id}</span>
              </>}
              calificacion={a.calificacion != null
                ? <EstrellasDeCalificacion valor={a.calificacion} className={estilos.calificacion} />
                : <span className="text-system-500">Sin calificación</span>}
            />
          </div>
          <div className="flex shrink-0 justify-end">
            <BotonBorrarAporte aporteId={a.id} campana={a.campana} conCuenta={a.conCuenta} aprobado={a.aprobado} finalizada={a.campanaTerminada} reportado={a.reportado} />
          </div>
        </li>
      ))}
    </ul>
  );
}
