import { ZONA_DE_CAMPANAS } from "@/lib/fecha-de-tepic";
import type { RegistroHistoricoDeSupervision } from "@/lib/supervision/historial";

export type DictamenDeAceptacion = { fecha: string; mensaje: string | null; campanaRelacionada: string | null };

const formatoFecha = new Intl.DateTimeFormat("es-MX", { timeZone: ZONA_DE_CAMPANAS });

export function HistorialDelDictamen({ dictamen }: { dictamen: DictamenDeAceptacion }) {
  return (
    <section className="mb-5 rounded-lg border border-system-200 bg-white p-5 text-sm text-system-700">
      <h2 className="font-bold text-system-900">Historial del dictamen</h2>
      <p className="mt-2">Campaña aceptada el <time dateTime={dictamen.fecha}>{formatoFecha.format(new Date(dictamen.fecha))}</time>.</p>
      <p className="mt-2 whitespace-pre-line break-words">Mensaje al creador: {dictamen.mensaje || "No se dejó mensaje"}</p>
      {dictamen.campanaRelacionada && <p className="mt-2">Campaña relacionada: {dictamen.campanaRelacionada}</p>}
    </section>
  );
}

const nombreDeMovimiento: Record<string, string> = {
  aceptada: "Aceptaste la campaña",
  rechazada: "Rechazaste la campaña",
  reportada: "Reportaste la campaña",
  "supervision.tomar": "Tomaste la campaña para supervisarla",
  "supervision.asignar": "Te asignaron la campaña",
  "supervision.aceptar_invitacion_campana": "Aceptaste supervisar la campaña",
  "supervision.reasignada": "Se reasignó la campaña",
  "supervision.dejar_campana": "Dejaste de supervisar la campaña",
  "supervision.retirar_rol": "El SuperUsuario retiró tu rol de supervisor",
  "supervision.pausar": "Pausaste la campaña",
  "supervision.reanudar": "Reanudaste la campaña",
  "supervision.finalizar": "Finalizaste la campaña",
  "campana.finalizar": "La campaña finalizó bajo tu supervisión",
  finalizada_actual: "La campaña está finalizada",
};

export function MovimientosDelHistorial({ registro }: { registro?: RegistroHistoricoDeSupervision }) {
  if (!registro?.movimientos.length) return null;
  return (
    <section className="mb-5 rounded-lg border border-system-200 bg-white p-5 text-sm text-system-700">
      <h2 className="font-bold text-system-900">Movimientos de supervisión</h2>
      <ol className="mt-2 divide-y divide-system-200">
        {registro.movimientos.map(({ tipo, fecha, motivo }, indice) => (
          <li key={`${tipo}-${fecha}-${indice}`} className="py-2">
            <p><strong>{nombreDeMovimiento[tipo] ?? tipo}</strong> · <time dateTime={fecha}>{formatoFecha.format(new Date(fecha))}</time></p>
            {motivo && <p className="mt-1 whitespace-pre-line break-words">{motivo}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function RegistroDeSupervision({ registro }: { registro: RegistroHistoricoDeSupervision }) {
  return (
    <>
      <h1 className="mb-2 text-2xl font-extrabold text-system-900">{registro.nombre}</h1>
      <p className="mb-5 text-[13px] text-system-600">Registro de tu supervisión de esta campaña.</p>
      <MovimientosDelHistorial registro={registro} />
    </>
  );
}
