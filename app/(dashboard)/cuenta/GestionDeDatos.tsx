"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import Card from "@/components/ui/Card";
import { claseDeVentana, VENTANA } from "@/components/ui/ventana-emergente";
import { BASE_PATH } from "@/lib/base-path";
import { guardarPreferenciaDeUbicacion } from "@/lib/ubicacion/en-el-navegador";
import type { ResumenDeBorrado } from "@/lib/usuarios/borrar-datos";

export default function GestionDeDatos({ usuarioId }: { usuarioId: number }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [tipo, setTipo] = useState<"perfil" | "aportes">("perfil");
  const [resumen, setResumen] = useState<ResumenDeBorrado | null>(null);
  const [confirmacion, setConfirmacion] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const frase = tipo === "perfil" ? "BORRAR PERFIL" : "BORRAR APORTES";

  async function abrir(opcion: "perfil" | "aportes") {
    setTipo(opcion);
    setResumen(null);
    setConfirmacion("");
    setError("");
    dialogo.current?.showModal();
    if (opcion !== "aportes") return;
    setOcupado(true);
    try {
      const respuesta = await fetch(`${BASE_PATH}/api/cuenta/borrar-datos`, { cache: "no-store" });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.error);
      setResumen(datos);
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo cargar el resumen"); }
    finally { setOcupado(false); }
  }

  async function borrar() {
    if (ocupado || confirmacion !== frase || (tipo === "aportes" && !resumen?.eliminables)) return;
    setOcupado(true);
    setError("");
    try {
      const respuesta = await fetch(`${BASE_PATH}/api/cuenta/borrar-datos`, {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo, confirmacion, resumen }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        if (respuesta.status === 409) setResumen(null);
        throw new Error(datos.error);
      }
      if (tipo === "perfil") {
        guardarPreferenciaDeUbicacion("no");
        try { localStorage.removeItem(`dfg:cuenta-borrador:${usuarioId}`); } catch { /* Sin almacenamiento local. */ }
      }
      // Remonta los formularios para que sus estados locales no conserven los datos borrados.
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron borrar los datos");
      setOcupado(false);
    }
  }

  return <>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card role="region" aria-labelledby="borrar-perfil-titulo" className="flex min-w-0 flex-col">
        <h2 id="borrar-perfil-titulo" className="text-sm font-bold text-system-900">Restablecer perfil</h2>
        <p className="mt-1 flex-1 text-13 text-system-600">Borra tus intereses, subtemáticas, ubicación, especialidad y organización. Restablece el avatar y las preferencias. Conservas tu nombre completo, correo y acceso.</p>
        <Button variant="secondary" size="sm" className="mt-4 self-start" onClick={() => abrir("perfil")}>Restablecer perfil</Button>
      </Card>
      <Card role="region" aria-labelledby="borrar-aportes-titulo" className="flex min-w-0 flex-col">
        <h2 id="borrar-aportes-titulo" className="text-sm font-bold text-system-900">Borrar aportes</h2>
        <p className="mt-1 flex-1 text-13 text-system-600">Borra tus aportes de campañas que aún no finalizan. Los aceptados se conservan en el historial privado del SuperUsuario. Los de campañas finalizadas permanecen.</p>
        <Button variant="secondary" size="sm" className="mt-4 self-start" onClick={() => abrir("aportes")}>Borrar aportes</Button>
      </Card>
      <Card role="region" aria-labelledby="eliminar-cuenta-titulo" className="flex min-w-0 flex-col [&]:border-error-700/25">
        <h2 id="eliminar-cuenta-titulo" className="text-sm font-bold text-system-900">Eliminar cuenta</h2>
        <p className="mt-1 flex-1 text-13 text-system-600">Solicita la eliminación de tu cuenta y revisa qué pasará con tus aportes.</p>
        <ButtonLink href="/cuenta/eliminar" variant="danger" size="sm" className="mt-4 self-start">Eliminar cuenta</ButtonLink>
      </Card>
    </div>
    <dialog ref={dialogo} className={claseDeVentana()} aria-labelledby="borrar-datos-titulo"
      onCancel={(e) => { if (ocupado) e.preventDefault(); }}>
      <div className={VENTANA.marco}>
        <div className={`${VENTANA.encabezado} flex items-start justify-between gap-3`}>
          <h2 id="borrar-datos-titulo" className={VENTANA.titulo}>{tipo === "perfil" ? "Restablecer perfil" : "Borrar aportes"}</h2>
          <button type="button" aria-label="Cerrar" disabled={ocupado} onClick={() => dialogo.current?.close()} className={VENTANA.cerrar}>×</button>
        </div>
        <div className={`${VENTANA.cuerpo} space-y-4`}>
          {tipo === "perfil" ? <>
            <p>Se borrarán tus datos opcionales, intereses, subtemáticas y ubicación guardada. Tu foto y avatar volverán al valor predeterminado y tus preferencias se restablecerán.</p>
            <p>Conservarás tu nombre completo, correo, contraseña, roles, progreso, campañas y aportes.</p>
          </> : resumen ? <>
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>{resumen.eliminables}</strong> aportes se retirarán de tus listados y campañas.</li>
              <li>De ellos, <strong>{resumen.archivados}</strong> aceptados quedarán archivados con su contenido, evaluación y archivo para el SuperUsuario.</li>
              <li><strong>{resumen.conservados}</strong> aportes de campañas finalizadas se conservarán.</li>
            </ul>
            {resumen.eliminables === 0 && <p>No tienes aportes que se puedan borrar.</p>}
          </> : <p role="status">{ocupado ? "Consultando tus aportes…" : "Cierra y vuelve a abrir esta ventana para consultar las cantidades."}</p>}
          {(tipo === "perfil" || Boolean(resumen?.eliminables)) && <label className="block">
            Esta acción no se puede deshacer. Escribe <strong>{frase}</strong> para confirmar.
            <input value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} disabled={ocupado} autoComplete="off"
              className="mt-2 w-full rounded border border-system-300 px-3.5 py-3 text-sm text-system-900" />
          </label>}
          {error && <p role="alert" className="text-error-700">{error}</p>}
        </div>
        <div className={VENTANA.pie}>
          <Button onClick={() => dialogo.current?.close()} disabled={ocupado}>Cancelar</Button>
          <Button variant="danger" onClick={borrar} disabled={ocupado || confirmacion !== frase || (tipo === "aportes" && !resumen?.eliminables)}>
            {ocupado ? "Procesando…" : tipo === "perfil" ? "Borrar datos del perfil" : "Borrar aportes"}
          </Button>
        </div>
      </div>
    </dialog>
  </>;
}
