// Pantalla /usuarios/[id]/roles: asignar o revocar roles.
// Server Component. Datos: obtenerUsuario(). Botones en botones-de-rol.tsx.
// Arriba, "Permisos de usuario común" (2026-11-22, a pedido del usuario): creador de campaña y aportador, que
// toda cuenta tiene; aquí se quitan o se devuelven (lib/usuarios/rol-asignable.ts).
// Supervisor (2026-12-09, a pedido del usuario): "Invitar" (la persona acepta o rechaza desde su notificación;
// lib/usuarios/invitacion-supervisor.ts) o "Asignar" directo. Con la invitación pendiente se puede cancelar.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AVISOS_PARA_BANEO } from "@/lib/usuarios/escala-de-avisos";

import {
  Aviso,
  EnlaceBoton,
  Tarjeta,
  TituloDeSeccion,
  Volver,
  formatearNumero,
} from "@/components/sistema/ui";
import Tag from "@/components/sistema/Tag";
import {
  AL_QUITAR,
  NOMBRE_DE_ROL,
  PERMISOS_DE_USUARIO,
  QUIEN_ASIGNA,
  formatearFecha,
  obtenerUsuario,
  type RolAsignable,
} from "@/lib/usuarios/directorio";
import {
  BotonAsignar,
  BotonCancelarInvitacion,
  BotonDePermiso,
  BotonInvitarASupervisar,
  BotonRevocar,
} from "./botones-de-rol";
import { exigirSesionRoot } from "@/lib/supervision/root";
import { ultimaInvitacionDeSupervisor } from "@/lib/usuarios/invitacion-supervisor";
import Link from "next/link";
import { pool } from "@/lib/db";
import { alcanceDelSupervisor } from "@/lib/supervision/alcance-tematico";

export const dynamic = "force-dynamic";

const ASIGNABLES: RolAsignable[] = ["SUPERVISOR", "REVISOR_DE_APORTES"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  await exigirSesionRoot();
  const { id } = await params;
  const u = await obtenerUsuario(id);
  return { title: u ? `Roles de ${u.nombre}` : "Roles" };
}

export default async function RolesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await exigirSesionRoot();
  const { id } = await params;
  const u = await obtenerUsuario(id);
  if (!u) notFound();

  const esSupervisor = u.rolesVigentes.includes("SUPERVISOR");
  const esRevisor = u.rolesVigentes.includes("REVISOR_DE_APORTES");
  // La última invitación a supervisar (2026-12-09): pendiente, rechazada o aceptada.
  const invitacion = await ultimaInvitacionDeSupervisor(Number(u.id)).catch((error) => {
    console.error("No se pudo leer la invitación a supervisar", error);
    return null;
  });
  // Qué supervisaría según su especialidad y cuántas campañas tiene a su cargo (2026-12-11, a pedido del usuario:
  // "pulir cómo se invita a ser supervisor"). Sin temáticas en su especialidad, un supervisor no ve campañas en revisión.
  const [alcance, carga] = await Promise.all([
    alcanceDelSupervisor(Number(u.id)).catch(() => null),
    pool.query<{ en_revision: number; otras: number }>(
      `SELECT COUNT(*) FILTER (WHERE status = 'en_revision')::int AS en_revision,
              COUNT(*) FILTER (WHERE status <> 'en_revision')::int AS otras
         FROM campanas WHERE supervisor_id = $1`,
      [u.id],
    ).then((r) => r.rows[0] ?? { en_revision: 0, otras: 0 }).catch(() => null),
  ]);
  const textoDeAlcance = !alcance
    ? null
    : alcance.tematicas.length > 0
      ? `${esSupervisor ? "Supervisa" : "Supervisaría"} campañas de ${alcance.tematicas.join(", ")} (especialidad «${alcance.especialidad}»).`
      : alcance.especialidad
        ? `Su especialidad «${alcance.especialidad}» no tiene temáticas asignadas: como supervisor no vería campañas en revisión hasta que se las asignes.`
        : "No tiene especialidad en su perfil: como supervisor no vería campañas en revisión.";
  const sinAlcance = alcance !== null && alcance.tematicas.length === 0;
  const invitacionPendiente = !esSupervisor && invitacion?.estado === "invitado";
  const textoDeInvitacion = !invitacion
    ? null
    : invitacion.estado === "invitado" && !esSupervisor
      ? `Le enviaste la invitación el ${formatearFecha(invitacion.invitadoEn)}; aún no responde.`
      : invitacion.estado === "rechazado" && !esSupervisor && invitacion.respondidoEn
        ? `Rechazó la invitación el ${formatearFecha(invitacion.respondidoEn)}. Puedes volver a invitarle.`
        : invitacion.estado === "aceptado" && esSupervisor && invitacion.respondidoEn
          ? `Aceptó la invitación el ${formatearFecha(invitacion.respondidoEn)}.`
          : null;
  const detalle =
    u.rolesVigentes.length > 0
      ? `${u.correo} · ${u.rolesVigentes.map((r) => NOMBRE_DE_ROL[r]).join(" y ")}${
          u.rolDesde ? ` desde ${formatearFecha(u.rolDesde)}` : ""
        }`
      : `${u.correo} · actualmente usuario común`;
  const retirados = u.rolesRetirados.length > 0 ? ` · ${u.rolesRetirados.join(" · ").toLowerCase()}` : "";

  return (
    <div>
      <Volver href={`/usuarios/${u.id}`}>Volver a la ficha</Volver>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-system-900">Roles de {u.nombre}</h1>
          <p className="mt-1 text-[13px] text-system-600">
            Los roles y permisos de esta cuenta. Invita a supervisar, asigna o quita el rol de Supervisor, o los permisos
            de crear campañas y de aportar.
          </p>
          <p className="mt-1 font-mono text-[13px] text-system-600">{detalle}{retirados}</p>
        </div>
        <EnlaceBoton href={`/usuarios/${u.id}`}>Ver ficha completa</EnlaceBoton>
      </header>

      <div className="flex flex-col gap-8">
        <section>
          <TituloDeSeccion>Permisos de usuario común</TituloDeSeccion>
          <p className="mb-2.5 text-[13px] text-system-600">
            Toda cuenta los tiene desde que se registra. Quitarlos no toca lo que ya hizo.
          </p>
          <div className="mb-6 flex flex-col gap-2">
            {PERMISOS_DE_USUARIO.map((permiso) => {
              const tiene = u.permisos.includes(permiso);
              return (
                <Tarjeta key={permiso} className={tiene ? "" : "border-warning-200"}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-system-900">
                        {NOMBRE_DE_ROL[permiso]}
                        <Tag tone={tiene ? "ok" : "warn"}>{tiene ? "Lo tiene" : "Retirado"}</Tag>
                      </p>
                      <p className="mt-1 text-[12.5px] text-system-500">{QUIEN_ASIGNA[permiso]}</p>
                      {tiene && <p className="mt-1 text-[12.5px] text-system-600">Al quitarlo: {AL_QUITAR[permiso]}</p>}
                    </div>
                    <BotonDePermiso usuarioId={u.id} usuario={u.nombre} permiso={permiso} tiene={tiene} />
                  </div>
                </Tarjeta>
              );
            })}
          </div>

          <TituloDeSeccion>Asignar rol</TituloDeSeccion>
          <div className="mb-4 flex flex-col gap-2">
            {ASIGNABLES.map((rol) => {
              const asignado = u.rolesVigentes.includes(rol);
              return (
                <Tarjeta
                  key={rol}
                  className={`flex flex-wrap items-center justify-between gap-3 ${
                    asignado ? "border-brand-600" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-system-900">{NOMBRE_DE_ROL[rol]}</p>
                    <p className="text-[12.5px] text-system-500">{QUIEN_ASIGNA[rol]}</p>
                    {rol === "SUPERVISOR" && textoDeAlcance && (
                      <p className={`mt-1 text-[12.5px] ${sinAlcance ? "font-semibold text-warning-800" : "text-system-600"}`}>
                        {textoDeAlcance}
                        {sinAlcance && (
                          <>
                            {" "}
                            <Link href="/sistema/especialidades" className="text-brand-700 underline">Ir a Especialidades</Link>
                          </>
                        )}
                      </p>
                    )}
                    {rol === "SUPERVISOR" && !asignado && !invitacionPendiente && (
                      <p className="mt-1 text-[12.5px] text-system-500">
                        Invitar: le llega una notificación y decide si acepta. Asignar: recibe el rol de inmediato.
                      </p>
                    )}
                    {rol === "SUPERVISOR" && textoDeInvitacion && (
                      <p className="mt-1 text-[12.5px] text-system-600">{textoDeInvitacion}</p>
                    )}
                  </div>
                  {rol === "REVISOR_DE_APORTES" ? (
                    <Tag tone={asignado ? "ok" : "default"}>
                      {asignado ? "Asignado" : "Por invitación"}
                    </Tag>
                  ) : asignado ? (
                    <BotonAsignar usuarioId={u.id} usuario={u.nombre} rol={rol} asignado />
                  ) : (
                    // Supervisor (2026-12-09): invitar (lo acepta o lo rechaza) o asignar directo.
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                      {invitacionPendiente ? (
                        <>
                          <Tag tone="warn">Invitación enviada</Tag>
                          <BotonCancelarInvitacion usuarioId={u.id} usuario={u.nombre} />
                        </>
                      ) : (
                        <BotonInvitarASupervisar usuarioId={u.id} usuario={u.nombre} alcance={textoDeAlcance} />
                      )}
                      <BotonAsignar usuarioId={u.id} usuario={u.nombre} rol={rol} asignado={false} alcance={textoDeAlcance} />
                    </div>
                  )}
                </Tarjeta>
              );
            })}
          </div>
        </section>

        <section>
          {esSupervisor && (
            <>
              {/* Hasta el 2026-12-11 decía que la especialidad era "solo informativa": desde el 2026-11-28 decide qué ve. */}
              <TituloDeSeccion>Campañas bajo supervisión</TituloDeSeccion>
              <Tarjeta className="mb-4">
                <p className="text-[13.5px] font-semibold text-system-900">
                  {carga
                    ? `${carga.en_revision === 1 ? "1 campaña" : `${formatearNumero(carga.en_revision)} campañas`} en revisión y ${
                        carga.otras === 1 ? "1 ya dictaminada" : `${formatearNumero(carga.otras)} ya dictaminadas`
                      } a su cargo`
                    : "No se pudo contar sus campañas"}
                </p>
                <p className="mt-1 text-[12.5px] text-system-600">
                  Ve y dictamina solo las campañas de las temáticas de su especialidad. Para darle una campaña, ábrela en{" "}
                  <Link href="/supervisar" className="text-brand-700 underline">Supervisión</Link> e invítale o asígnasela.
                </p>
              </Tarjeta>
            </>
          )}

          {esRevisor && (
            <>
              <TituloDeSeccion>Revisor de aportes</TituloDeSeccion>
              <Tarjeta className="mb-4">
                <p className="mb-1 text-[13.5px] font-semibold text-system-900">Revisor de aportes</p>
                <p className="text-[12.5px] text-system-600">
                  Aceptó una invitación de al menos una campaña. Revocar aquí lo
                  retira de todas las campañas donde esté aceptado.
                </p>
              </Tarjeta>
            </>
          )}

          {!esSupervisor && !esRevisor && (
            <>
              <TituloDeSeccion>Rol vigente</TituloDeSeccion>
              <Tarjeta tenue className="mb-4">
                <p className="mb-1 text-[13.5px] font-semibold text-system-900">Sin rol asignado</p>
                <p className="text-[12.5px] text-system-600">
                  Es usuario común. Ha creado {formatearNumero(u.campanasCreadas)}{" "}
                  campañas y lleva {formatearNumero(u.aportesEnviados)} aportes enviados.
                </p>
              </Tarjeta>
            </>
          )}

          <div className="mt-4 flex flex-col gap-4">
            {esSupervisor && (
              <div>
                <Aviso tono="aviso">
                  Al revocar el rol, las campañas que tiene en revisión vuelven a «Por supervisar» y de las demás te
                  encargas tú hasta reasignarlas. Sus creadores reciben un aviso.
                </Aviso>
                <BotonRevocar usuarioId={u.id} usuario={u.nombre} rol="SUPERVISOR" />
              </div>
            )}
            {esRevisor && (
              <div>
                <Aviso tono="aviso">
                  Al revocar, deja de ser revisor en todas las campañas donde esté
                  aceptado; el creador de cada una deberá invitar a alguien más.
                </Aviso>
                <BotonRevocar usuarioId={u.id} usuario={u.nombre} rol="REVISOR_DE_APORTES" />
              </div>
            )}
            {!esSupervisor && !esRevisor && u.strikes > 0 && (
              <Aviso tono="aviso">
                Acumula {u.strikes} de {AVISOS_PARA_BANEO} avisos. Conviene revisar el historial de
                sanciones en su ficha antes de asignarle un rol.
              </Aviso>
            )}
          </div>

          {/* Siempre al final y con su título (2026-12-11): antes, con algún rol, la lista quedaba sin título entre otras
              secciones y, si estaba vacía, no se veía nada. */}
          <div className="mt-6">
            <TituloDeSeccion>Intereses declarados</TituloDeSeccion>
            <p className="mb-2.5 text-[13px] text-system-600">
              Se usan para participar en campañas; no deciden qué supervisa (eso lo decide su especialidad).
            </p>
            {u.interesesDeclarados.length === 0 ? (
              <p className="rounded border border-system-200 bg-white px-3.5 py-2.5 text-[13px] text-system-500">No declaró intereses.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {u.interesesDeclarados.map((i) => (
                  <div
                    key={i.tema}
                    className="flex items-center justify-between rounded border border-system-300 bg-white px-3.5 py-2.5 text-[13px] text-system-900"
                  >
                    <span>{i.tema}</span>
                    <span className="font-mono text-[12px] text-system-500">{i.campanas} campañas</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
