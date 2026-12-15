"use client";

// Ventana de cambio de rol del avatar. Al ganar un rol celebra (halo sobre azul oscuro, los objetos que da); al perderlo,
// con objetos puestos, avisa en tono neutro: nada se borra, los objetos vuelven con el rol y las medallas se quedan. En
// teléfono sube como hoja desde abajo, como las demás. Los textos están en TEXTOS.celebraciones.rol.

import { TEXTOS } from "@/lib/gamificacion/textos";
import type { CelebracionDeRol } from "@/lib/gamificacion/celebraciones-tipos";
import type { RolDelAvatar } from "@/lib/gamificacion/objetos-avatar";
import { Accion, Icono, Paso, TRAZOS, retraso } from "./piezas";

const T = TEXTOS.celebraciones.rol;

const TRAZO_DEL_ROL: Record<RolDelAvatar, string> = {
  creador: TRAZOS.megafono,
  revisor: TRAZOS.palomita,
  supervisor: TRAZOS.ojo,
  semanal: TRAZOS.regalo,
};

export default function CelebracionDeRol({
  datos,
  paso,
  alSiguiente,
}: {
  datos: CelebracionDeRol;
  paso: string | null;
  /** Pasa al siguiente paso (o cierra) y marca estas filas vistas. */
  alSiguiente: () => void;
}) {
  const ganado = datos.tipo === "ganado";
  const textos = ganado ? T.ganado : T.perdido;
  const unico = datos.roles.length === 1 ? datos.roles[0] : null;
  const objetos = datos.roles.flatMap((r) => r.objetos);
  const chips = ganado && datos.roles.some((r) => r.tunica) ? [...objetos, T.ganado.chipDeLaTunica] : objetos;
  const sinObjetos = (r: (typeof datos.roles)[number]) => r.objetos.length === 0;
  const conTunica = datos.roles.some((r) => r.tunica);

  return (
    <div className="cel-ventana relative overflow-hidden">
      <div className="flex flex-col items-center gap-2.5 bg-brand-950 px-6 pb-6 pt-7 text-center text-white">
        <span aria-hidden="true" className="relative flex min-h-[120px] items-center justify-center gap-3">
          {ganado && <span className="cel-solo-mov cel-halo absolute inset-0 m-auto h-[112px] w-[112px] rounded-full border-2 border-brand-300" />}
          {datos.roles.map((r, i) => (
            <span
              key={r.rol}
              className={`cel-aparece relative flex h-[84px] w-[84px] items-center justify-center rounded-full border-[3px] ${ganado ? "border-brand-300 text-white" : "border-system-500 text-system-400"}`}
              style={retraso(200 + i * 80)}
            >
              <Icono trazo={TRAZO_DEL_ROL[r.rol]} className="h-10 w-10" grosor={1.5} />
            </span>
          ))}
        </span>
        <p className="cel-linea text-sm font-bold text-brand-300" style={retraso(520)}>
          {ganado ? (unico ? (unico.rol === "semanal" ? T.ganado.eyebrowSemanal : T.ganado.eyebrow) : T.ganado.eyebrowVarios) : T.perdido.eyebrow}
        </p>
        <h2 id="celebracion-titulo" className="cel-linea text-[26px] font-extrabold leading-[1.15] tracking-[-0.015em]" style={retraso(570)}>
          {unico ? textos.titulo[unico.rol] : textos.tituloVarios}
        </h2>
      </div>
      <div className="flex flex-col gap-3.5 px-6 pb-6 pt-5">
        <div className="flex flex-col gap-2 text-[14px] text-system-700">
          {datos.roles.map((r) => (
            <p key={r.rol}>
              {ganado ? T.ganado.motivo[r.rol](r.campana) : sinObjetos(r) ? T.perdido.soloTunica[r.rol] : `${T.perdido.guardados[r.rol]} ${T.perdido.vuelven[r.rol]}`}
            </p>
          ))}
          {!ganado && conTunica && <p>{T.perdido.tunica}</p>}
          {!ganado && <p>{T.perdido.medallas}</p>}
        </div>
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {chips.map((nombre) => (
              <li key={nombre} className="rounded-pill bg-brand-50 px-2.5 py-1 text-[12.5px] font-bold text-brand-800">
                {nombre}
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          {ganado ? (
            <>
              <Accion tono="claro" alPulsar={alSiguiente}>
                {T.ganado.masTarde}
              </Accion>
              <Accion tono="principal" alPulsar={alSiguiente} href="/progreso/avatar" foco>
                {T.ganado.ver}
              </Accion>
            </>
          ) : (
            <Accion tono="principal" alPulsar={alSiguiente} foco>
              {T.perdido.entendido}
            </Accion>
          )}
        </div>
      </div>
      <Paso texto={paso} tono="oscuro" />
    </div>
  );
}
