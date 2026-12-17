"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { claseDeVentana, VENTANA } from "@/components/ui/ventana-emergente";
import { BASE_PATH } from "@/lib/base-path";
import {
  CONFIRMACION_DE_BORRADO_MASIVO,
  resumirCampanasParaBorrado,
  type CampanaParaBorradoMasivo,
} from "@/lib/campanas/borrado-de-cuenta-reglas";

export default function BorrarCampanas() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [resumen, setResumen] = useState<ReturnType<typeof resumirCampanasParaBorrado> | null>(null);
  const [confirmacion, setConfirmacion] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  async function abrir() {
    setResumen(null);
    setConfirmacion("");
    setError("");
    setMensaje("");
    dialogo.current?.showModal();
    setOcupado(true);
    try {
      const respuesta = await fetch(`${BASE_PATH}/api/campanas?mine=true`, { cache: "no-store" });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.error ?? "No se pudieron consultar tus campañas");
      const todas = Array.isArray(datos.data) ? datos.data : [];
      const propias: CampanaParaBorradoMasivo[] = todas.map((campana: Record<string, unknown>) => ({
        id: String(campana.id),
        canDelete: campana.canDelete === true,
        custodiaRoot: campana.custodiaRoot,
      }));
      setResumen(resumirCampanasParaBorrado(propias));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron consultar tus campañas");
    } finally {
      setOcupado(false);
    }
  }

  async function eliminar() {
    if (!resumen || resumen.campanaIds.length === 0 || confirmacion !== CONFIRMACION_DE_BORRADO_MASIVO || ocupado) return;
    setOcupado(true);
    setError("");
    setMensaje("");
    try {
      const respuesta = await fetch(`${BASE_PATH}/api/campanas/borrar-mis-campanas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmacion, campanaIds: resumen.campanaIds }),
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(datos.error ?? "No se pudieron procesar tus campañas");
      const borradas = Number(datos.data?.borradas ?? 0);
      const enCustodia = Number(datos.data?.enCustodia ?? 0);
      setMensaje(`${borradas} ${borradas === 1 ? "campaña se eliminó" : "campañas se eliminaron"}; ${enCustodia} ${enCustodia === 1 ? "pasó" : "pasaron"} a custodia del SuperUsuario.`);
      setResumen({ campanaIds: [], eliminables: 0, protegidas: 0 });
      setConfirmacion("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo eliminar la campaña");
      if (cause instanceof Error && cause.message.includes("cambiaron")) setResumen(null);
    } finally {
      setOcupado(false);
    }
  }

  return <>
    <Card role="region" aria-labelledby="borrar-campanas-titulo" className="flex min-w-0 flex-col">
      <h2 id="borrar-campanas-titulo" className="text-sm font-bold text-system-900">Borrar campañas</h2>
      <p className="mt-1 flex-1 text-13 text-system-600">Ya no tendrás acceso a tus campañas.</p>
      <Button variant="secondary" size="sm" className="mt-4 self-start" onClick={abrir}>Borrar campañas</Button>
    </Card>

    <dialog ref={dialogo} className={claseDeVentana()} aria-labelledby="borrar-campanas-dialogo-titulo"
      onCancel={(event) => { if (ocupado) event.preventDefault(); }}>
      <div className={VENTANA.marco}>
        <div className={`${VENTANA.encabezado} flex items-start justify-between gap-3`}>
          <h2 id="borrar-campanas-dialogo-titulo" className={VENTANA.titulo}>Borrar campañas</h2>
          <button type="button" aria-label="Cerrar" disabled={ocupado} onClick={() => dialogo.current?.close()} className={VENTANA.cerrar}>×</button>
        </div>
        <div className={`${VENTANA.cuerpo} space-y-4`}>
          {ocupado && resumen === null && <p role="status">Consultando tus campañas…</p>}
          {resumen && <>
            <p className="font-semibold text-system-900">Ya no tendrás acceso a tus campañas.</p>
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>{resumen.eliminables}</strong> {resumen.eliminables === 1 ? "campaña se borrará" : "campañas se borrarán"} permanentemente, junto con sus aportes y archivos.</li>
              <li>
                <strong>{resumen.protegidas}</strong> {resumen.protegidas === 1 ? "campaña no se borrará" : "campañas no se borrarán"}; pasarán a custodia del SuperUsuario. Perderás acceso a esas campañas.
                {resumen.protegidas > 0 && " Las activas se pausarán y las finalizadas conservarán su estado."}
              </li>
            </ul>
            {resumen.campanaIds.length > 0 && <label className="block">
              Esta acción no se puede deshacer. Escribe <strong>{CONFIRMACION_DE_BORRADO_MASIVO}</strong> para confirmar.
              <input value={confirmacion} onChange={(event) => setConfirmacion(event.target.value)} disabled={ocupado} autoComplete="off"
                className="mt-2 w-full rounded border border-system-300 px-3.5 py-3 text-sm text-system-900" />
            </label>}
            {resumen.campanaIds.length === 0 && resumen.eliminables === 0 && resumen.protegidas === 0 && !mensaje && (
              <p>No tienes campañas propias que se puedan borrar o transferir.</p>
            )}
          </>}
          {mensaje && <p role="status" className="text-success-700">{mensaje}</p>}
          {error && <p role="alert" className="text-error-700">{error}</p>}
        </div>
        <div className={VENTANA.pie}>
          <Button onClick={() => dialogo.current?.close()} disabled={ocupado}>Cancelar</Button>
          {resumen && resumen.campanaIds.length > 0 && <Button variant="danger" onClick={eliminar}
            disabled={ocupado || confirmacion !== CONFIRMACION_DE_BORRADO_MASIVO}>
            {ocupado ? "Procesando…" : "Borrar campañas"}
          </Button>}
        </div>
      </div>
    </dialog>
  </>;
}