// Pantalla /notificaciones: historial de notificaciones del usuario. Server Component.
// Acceso: sesión de usuario (exigirUsuario). Datos: listarNotificaciones() de lib/notificaciones/notificaciones.ts,
// 20 por página (?pagina=), todas o solo sin leer (?filtro=no-leidas).
// Acciones (ListaDeNotificaciones.tsx): abrir, marcar leída/no leída, borrar, marcar todas, limpiar las leídas
// y viejas, y aceptar invitaciones.
// Arriba, AvisosEnEsteDispositivo activa o desactiva las notificaciones push en este navegador o teléfono.

import Link from "next/link";
import { exigirUsuario } from "@/lib/session";
import { INVITACION_A_SUPERVISAR, listarNotificaciones, type FiltroDeNotificaciones } from "@/lib/notificaciones/notificaciones";
import ListaDeNotificaciones from "./ListaDeNotificaciones";
import AvisosEnEsteDispositivo from "@/components/notificaciones/AvisosEnEsteDispositivo";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Notificaciones" };

const POR_PAGINA = 20;

export default async function NotificacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; filtro?: string; invitacion?: string }>;
}) {
  const usuario = await exigirUsuario();
  const params = await searchParams;
  // ?invitacion=<id> (revisor), supervisor o custodia-<id>: solo esa invitación.
  const invitacion =
    typeof params.invitacion === "string" &&
    (/^\d{1,10}$/.test(params.invitacion) || params.invitacion === INVITACION_A_SUPERVISAR || /^custodia-\d{1,10}$/.test(params.invitacion))
      ? params.invitacion
      : null;
  const filtro: FiltroDeNotificaciones = !invitacion && params.filtro === "no-leidas" ? "no-leidas" : "todas";
  const paginaPedida = Number(params.pagina);
  const pagina = !invitacion && Number.isInteger(paginaPedida) && paginaPedida >= 1 && paginaPedida <= 10_000 ? paginaPedida : 1;

  const resultado = await listarNotificaciones(usuario.id, { pagina, porPagina: invitacion ? 1 : POR_PAGINA, filtro, campanaDeInvitacion: invitacion });
  const paginas = Math.max(1, Math.ceil(resultado.total / POR_PAGINA));

  const enlace = (cambios: { pagina?: number; filtro?: FiltroDeNotificaciones }) => {
    const query = new URLSearchParams();
    const f = cambios.filtro ?? filtro;
    const p = cambios.pagina ?? 1;
    if (f !== "todas") query.set("filtro", f);
    if (p > 1) query.set("pagina", String(p));
    const texto = query.toString();
    return texto ? `/notificaciones?${texto}` : "/notificaciones";
  };

  const filtros: { valor: FiltroDeNotificaciones; etiqueta: string }[] = [
    { valor: "todas", etiqueta: "Todas" },
    { valor: "no-leidas", etiqueta: resultado.noLeidas > 0 ? `Sin leer (${resultado.noLeidas})` : "Sin leer" },
  ];

  return (
    <div className="w-full min-w-0 space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl max-md:leading-tight">Notificaciones</h1>
        <p className="mt-1 text-13 text-system-600">
          Avisos sobre tus aportes, tus campañas, tus roles y tu cuenta.
        </p>
      </div>

      {invitacion ? (
        <Link href="/notificaciones" className="inline-block text-13 font-semibold text-brand-700 hover:underline">← Ver todas las notificaciones</Link>
      ) : <AvisosEnEsteDispositivo />}

      {!invitacion && <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar notificaciones">
        {filtros.map((f) => (
          <Link
            key={f.valor}
            href={enlace({ filtro: f.valor })}
            aria-current={filtro === f.valor ? "page" : undefined}
            className={`rounded-pill border px-3.5 py-1.5 text-12 font-semibold ${
              filtro === f.valor ? "border-brand-600 bg-brand-600 text-white" : "border-system-300 bg-white text-system-600 hover:border-brand-600"
            }`}
          >
            {f.etiqueta}
          </Link>
        ))}
      </div>}

      <ListaDeNotificaciones
        items={resultado.data}
        noLeidas={invitacion ? 0 : resultado.noLeidas}
        limpiables={invitacion ? 0 : resultado.limpiables}
        vacio={invitacion ? "Esta invitación ya no está disponible." : filtro === "no-leidas" ? "No tienes notificaciones sin leer." : "Todavía no tienes notificaciones."}
      />

      {!invitacion && paginas > 1 && (
        <nav className="flex items-center justify-between gap-3 text-13" aria-label="Páginas">
          {pagina > 1 ? (
            <Link href={enlace({ pagina: pagina - 1 })} className="font-semibold text-brand-600 hover:underline">
              ← Más recientes
            </Link>
          ) : (
            <span />
          )}
          <span className="text-system-500">
            Página {pagina} de {paginas}
          </span>
          {pagina < paginas ? (
            <Link href={enlace({ pagina: pagina + 1 })} className="font-semibold text-brand-600 hover:underline">
              Anteriores →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
