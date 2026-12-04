// Pantalla /progreso/avatar, pestaña Avatar de «Mi progreso» (2026-11-29; lienzos «Escritorio · Avatar interactivo»,
// «Teléfono · Avatar» y «Estados»). El título y las pestañas están en ../layout.tsx. Server Component. Acceso: sesión
// de usuario. Datos: rango (obtenerRangoDeCuenta), etapa, apariencia, objetos que tiene y capas que puede ver
// (lib/gamificacion/avatar*.ts). De los objetos de sorpresa solo manda los que ya tiene (objetos-avatar-servidor.ts). La interacción (girar, equipar, guardar con PUT /api/avatar) es de EditorDeAvatar.

import type { Metadata } from "next";
import Card from "@/components/ui/Card";
import EditorDeAvatar from "@/components/gamificacion/EditorDeAvatar";
import { exigirUsuario } from "@/lib/session";
import { aparienciaDeLaCuenta, etapaDeLaCuenta, objetosDeLaCuenta } from "@/lib/gamificacion/avatar";
import { ETAPAS_VISUALES, leerManifiesto, manifiestoVisible, proximoCambioDeEtapa } from "@/lib/gamificacion/avatar-capas";
import { OBJETOS_DE_RANGO } from "@/lib/gamificacion/objetos-avatar";
import { objetoDelAvatar, sorpresasPorDescubrir } from "@/lib/gamificacion/objetos-avatar-servidor";
import { obtenerRangoDeCuenta } from "@/lib/gamificacion/rango-de-cuenta";
import { TEXTOS } from "@/lib/gamificacion/textos";

export const metadata: Metadata = { title: TEXTOS.avatar.pantalla.titulo };

export default async function AvatarPage() {
  const usuario = await exigirUsuario();
  const [rango, etapa, apariencia, objetos, manifiesto] = await Promise.all([
    obtenerRangoDeCuenta(usuario.id),
    etapaDeLaCuenta(usuario.id),
    aparienciaDeLaCuenta(usuario.id),
    objetosDeLaCuenta(usuario.id),
    leerManifiesto(),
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

  return (
    <EditorDeAvatar
      datos={{
        rango: rango.numero,
        nombreDelRango: rango.nombre,
        etapa,
        totalDeEtapas: ETAPAS_VISUALES,
        proximoCambio: proximoCambioDeEtapa(rango.numero),
        apariencia,
        poseidos,
        objetosVisibles: [...OBJETOS_DE_RANGO, ...sorpresasPoseidas],
        sorpresasPorDescubrir: sorpresasPorDescubrir(conjunto),
        huella: manifiesto.huella,
        capas: visible.capas,
      }}
    />
  );
}
