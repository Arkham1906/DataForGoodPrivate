// Pestaña «Eliminados» de /aportes (2026-12-06, a pedido del usuario: "debe haber un registro de que borró el aporte,
// que solo vea el SuperUsuario en el apartado de aportes"). Un renglón por aporte que borró quien lo envió (regla de
// bb9c391: cualquier estado mientras la campaña no termine), del más reciente al más viejo: quién, de qué campaña,
// tipo, estado que tenía, cuándo lo mandó y cuándo lo borró, y los primeros caracteres de lo que escribió. El archivo
// ya no existe: se borró de MinIO al eliminarlo. Server Component; datos de listarAportesEliminados()
// (lib/aportes/bandeja.ts, tabla aportes_eliminados).

import Link from "next/link";

import { ListaDeRenglones, Renglon } from "@/components/sistema/Renglones";
import Tag from "@/components/sistema/Tag";
import type { AporteEliminado } from "@/lib/aportes/bandeja";

// Las fechas ya vienen en hora de Tepic: se formatean en UTC para no moverlas.
const FECHA = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function formatear(instante: string): string {
  const [dia, hora] = instante.split("T");
  const [y, m, d] = dia.split("-").map(Number);
  return `${FECHA.format(new Date(Date.UTC(y, m - 1, d))).replace(".", "")} · ${hora}`;
}

export default function AportesEliminados({ eliminados }: { eliminados: AporteEliminado[] }) {
  return (
    <ListaDeRenglones etiqueta="Aportes eliminados por quien los envió">
      {eliminados.map((e) => (
        <Renglon
          key={e.id}
          titulo={e.participante}
          rotulo={e.tipo}
          detalles={[
            e.campanaId ? (
              <Link key="campana" href={`/sistema/campanas/${e.campanaId}`} className="text-brand-700 hover:underline">
                {e.campana}
              </Link>
            ) : (
              e.campana
            ),
            `Enviado: ${formatear(e.enviadoEn)}`,
            `Eliminado: ${formatear(e.eliminadoEn)}`,
            e.conArchivo ? "Su archivo se borró" : null,
          ]}
          debajo={e.resumen ? <p className="mt-1 break-words text-[12.5px] text-system-600">«{e.resumen}»</p> : null}
          lateral={
            <>
              <Tag tone={e.etapa.tono}>Estaba: {e.etapa.texto.toLocaleLowerCase("es-MX")}</Tag>
              {e.usuarioId ? (
                <Link href={`/usuarios/${e.usuarioId}`} className="whitespace-nowrap text-[12px] font-semibold text-brand-600 hover:underline">
                  Ver ficha<span className="sr-only"> de {e.participante}</span>
                </Link>
              ) : null}
            </>
          }
        />
      ))}
    </ListaDeRenglones>
  );
}
