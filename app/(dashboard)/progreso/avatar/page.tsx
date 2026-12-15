// Pantalla /progreso/avatar, pestaña Avatar de «Mi progreso» (2026-11-29; lienzos «Escritorio · Avatar interactivo»,
// «Teléfono · Avatar» y «Estados»). El título y las pestañas están en ../layout.tsx. Server Component. Acceso: sesión
// de usuario. Datos: rango (obtenerRangoDeCuenta), etapa, apariencia, objetos que tiene y capas que puede ver
// (lib/gamificacion/avatar*.ts). De los objetos de sorpresa solo manda los que ya tiene (objetos-avatar-servidor.ts). La interacción (girar, equipar, guardar con PUT /api/avatar) es de EditorDeAvatar.

import type { Metadata } from "next";
import Card from "@/components/ui/Card";
import FranjaDeLaPestana from "@/components/gamificacion/FranjaDeLaPestana";
import EditorDeAvatar from "@/components/gamificacion/EditorDeAvatar";
import { exigirUsuario } from "@/lib/session";
import { aparienciaDeLaCuenta, colorDeTunicaGuardado, etapaDeLaCuenta, objetosDeLaCuenta, objetosDeRolSinRol } from "@/lib/gamificacion/avatar";
import { rolesDelAvatar } from "@/lib/gamificacion/avatar-roles";
import { ETAPAS_VISUALES, leerManifiesto, manifiestoVisible, proximoCambioDeEtapa } from "@/lib/gamificacion/avatar-capas";
import { OBJETOS_DE_RANGO, OBJETOS_DE_ROL } from "@/lib/gamificacion/objetos-avatar";
import { objetoDelAvatar, sorpresasPorDescubrir } from "@/lib/gamificacion/objetos-avatar-servidor";
import { obtenerRangoDeCuenta } from "@/lib/gamificacion/rango-de-cuenta";
import { TEXTOS } from "@/lib/gamificacion/textos";

const F = TEXTOS.avatar.pantalla.franja;

export const metadata: Metadata = { title: TEXTOS.avatar.pantalla.titulo };

export default async function AvatarPage() {
  const usuario = await exigirUsuario();
  const [rango, etapa, apariencia, objetos, manifiesto, sinRol, roles, colorTunica] = await Promise.all([
    obtenerRangoDeCuenta(usuario.id),
    etapaDeLaCuenta(usuario.id),
    aparienciaDeLaCuenta(usuario.id),
    objetosDeLaCuenta(usuario.id),
    leerManifiesto(),
    objetosDeRolSinRol(usuario.id),
    rolesDelAvatar(usuario.id),
    colorDeTunicaGuardado(usuario.id),
  ]);

  if (!rango || !manifiesto) {
    return (
      <Card>
        <p className="text-[13px] text-system-600">{TEXTOS.avatar.pantalla.error}</p>
      </Card>
    );
  }
  const poseidos = objetos.map((o) => o.clave);
  const conjunto = new Set(poseidos);
  const visible = manifiestoVisible(manifiesto.manifiesto, etapa, conjunto);
  // De los objetos de sorpresa solo viajan los que ya tiene; de los demás, cuántos hay por ranura (RNF-GAM-14).
  const sorpresasPoseidas = poseidos.map(objetoDelAvatar).filter((o) => o?.origen === "sorpresa").map((o) => o!);

  const objetosVisibles = [...OBJETOS_DE_RANGO, ...OBJETOS_DE_ROL, ...sorpresasPoseidas];
  const porDescubrir = sorpresasPorDescubrir(conjunto);
  // La franja cuenta lo que ya tiene y el total, con los de sorpresa por descubrir sin decir cuáles son (RNF-GAM-14).
  const tiene = objetosVisibles.filter((o) => conjunto.has(o.clave)).length;
  const total = objetosVisibles.length + Object.values(porDescubrir).reduce((suma, cuantos) => suma + cuantos, 0);

  return (
    <div className="space-y-5">
      <FranjaDeLaPestana
        id="avatar-titulo"
        cifra={tiene}
        etiqueta={F.etiqueta(total)}
        contexto={F.contexto(etapa, ETAPAS_VISUALES, proximoCambioDeEtapa(rango.numero))}
        comoFunciona={F.comoFunciona}
        etiquetaDeLaAyuda={F.etiquetaDeLaAyuda}
        ayuda={
          <ul className="list-disc space-y-1.5 pl-4 text-left">
            {F.ayuda.map((texto) => (
              <li key={texto}>{texto}</li>
            ))}
          </ul>
        }
      />
      <EditorDeAvatar
        datos={{
          rango: rango.numero,
          nombreDelRango: rango.nombre,
          etapa,
          totalDeEtapas: ETAPAS_VISUALES,
          apariencia,
          poseidos,
          objetosVisibles,
          sorpresasPorDescubrir: porDescubrir,
          sinRol,
          rolesVigentes: [...roles],
          colorTunicaGuardado: colorTunica,
          huella: manifiesto.huella,
          capas: visible.capas,
        }}
      />
    </div>
  );
}
