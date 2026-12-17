// Pantalla /sistema/campanas/[id]/participantes/[userId]/aportes/[aporteId] (2026-12-14; antes bajo /supervisar): un aporte
// completo, para que el SuperUsuario decida si se queda o se borra («Borrar», 2026-12-14).
// Desde el 2026-12-15 (a pedido del usuario) muestra el contenido del aporte (foto, video, audio, documento o texto, por
// GET /api/aportes/[id]/archivo) y, al lado, de qué trata la campaña a la que se envió; antes solo los datos.
// [userId] es el id de quien aportó, o SIN_CUENTA («anonimo») si se envió sin cuenta.
// Vale para toda campaña, la supervise quien sea y en cualquier estado.
// Server Component con SQL directo; exige sesión raíz vía lib/supervision/root.ts.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import BotonBorrarAporte from "@/components/aportes/BotonBorrarAporte";
import BotonRechazarAporte from "@/components/aportes/BotonRechazarAporte";
import BotonSancionarAportador from "@/components/aportes/BotonSancionarAportador";
import DecidirAporteEnCustodia from "@/components/sistema/DecidirAporteEnCustodia";
import EstrellasDeCalificacion from "@/components/aportes/EstrellasDeCalificacion";
import Volver from "@/components/sistema/Volver";
import ArchivoDelAporte from "@/components/ui/ArchivoDelAporte";
import BotonPantallaCompletaDeAporte from "@/components/ui/BotonPantallaCompletaDeAporte";
import RutaDeTematica from "@/components/ui/RutaDeTematica";
import Tag from "@/components/ui/Tag";
import TextoDelAporte from "@/components/ui/TextoDelAporte";
import { formatearTamano } from "@/lib/aportes/archivo";
import { ETIQUETA_DE_ETAPA, SIN_CUENTA, type Etapa } from "@/lib/aportes/bandeja";
import { columnasDeArchivo } from "@/lib/aportes/tabla-archivos";
import { BASE_PATH } from "@/lib/base-path";
import { fechasDeTarjeta } from "@/lib/campanas/fechas-de-tarjeta";
import { quienOrganiza } from "@/lib/campanas/organizacion";
import { textoDelProposito } from "@/lib/campanas/proposito";
import { ETIQUETA_DE_CAMPANA, NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { columnaDeRespuestas } from "@/lib/campanas/tabla-checklists";
import { estaTerminada } from "@/lib/campanas/terminada";
import { textoDeUbicacion } from "@/lib/campanas/ubicacion";
import { pool } from "@/lib/db";
import { exigirSesionRoot, obtenerCampanaParaRoot } from "@/lib/supervision/root";
import type { DataType } from "@/types";

export const metadata: Metadata = { title: "Detalle del aporte" };

type Aporte = {
  id: number;
  user_id: number | null;
  participant_name: string;
  participant_email: string | null;
  description: string;
  file_type: DataType;
  file_path: string;
  file_mime_type: string | null;
  file_size_bytes: number | null;
  archivo_borrado_en: Date | null;
  caracteristicas: string[] | null;
  status: string;
  submitted_at: Date;
  reviewed_at: Date | null;
  rejection_reason: string | null;
  first_pass_by: string | null;
  first_pass_by_user_id: number | null;
  calificacion: number | null;
  reportado: boolean;
  anonimo: boolean;
  contenido_version: number;
  strikes: number;
  baneada: boolean;
};

const FECHA = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mazatlan" });

const TARJETA = "min-w-0 rounded-lg border border-system-200 bg-white p-5 shadow-sm";
const TITULO = "text-14 font-extrabold text-system-900";
const SUBTITULO = "mt-5 text-13 font-bold text-system-900";
const PARRAFO = "mt-1.5 whitespace-pre-line text-13 leading-6 text-system-700 [overflow-wrap:anywhere]";

function Datos({ filas }: { filas: [string, ReactNode][] }) {
  return (
    <dl className="mt-4 space-y-3 text-13">
      {filas.map(([etiqueta, valor]) => (
        <div key={etiqueta} className="flex justify-between gap-4 border-b border-system-200 pb-3 last:border-b-0 last:pb-0">
          <dt className="shrink-0 text-system-600">{etiqueta}</dt>
          <dd className="min-w-0 text-right text-system-900 [overflow-wrap:anywhere]">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Lo que se envió, a la vista: el texto se lee aquí mismo y lo demás se ve o se abre a pantalla completa. */
function Contenido({ aporte, participante }: { aporte: Aporte; participante: string }) {
  if (aporte.archivo_borrado_en) {
    return (
      <p className="rounded-lg border border-dashed border-system-300 bg-system-100 p-6 text-center text-13 text-system-600">
        Quien creó la campaña borró el archivo de este aporte.
      </p>
    );
  }
  const mimeType = aporte.file_mime_type ?? undefined;
  const alt = `Archivo aportado por ${participante}`;
  if (aporte.file_path && (aporte.file_type === "texto" || mimeType === "text/plain")) {
    return <TextoDelAporte src={`${BASE_PATH}/api/aportes/${aporte.id}/archivo`} />;
  }
  const archivo = { aporteId: aporte.id, tipo: aporte.file_type, mimeType, sinArchivo: !aporte.file_path, alt };
  // Sin archivo, el texto es la descripción, que va justo debajo.
  if (!aporte.file_path) return <ArchivoDelAporte {...archivo} alto="py-6" />;
  return (
    <BotonPantallaCompletaDeAporte {...archivo} descripcion={aporte.description}>
      <ArchivoDelAporte {...archivo} />
    </BotonPantallaCompletaDeAporte>
  );
}

export default async function DetalleDelAportePage({ params }: { params: Promise<{ id: string; userId: string; aporteId: string }> }) {
  await exigirSesionRoot();
  const { id: campanaId, userId, aporteId } = await params;
  const conCuenta = userId !== SIN_CUENTA;
  const esId = (valor: string) => /^\d{1,9}$/.test(valor);
  if (!esId(campanaId) || !esId(aporteId) || (conCuenta && !esId(userId))) notFound();

  const [campana, { rows }] = await Promise.all([
    obtenerCampanaParaRoot(campanaId),
    pool.query<Aporte>(
      `SELECT a.id, a.user_id, a.participant_name, a.participant_email, a.description, a.file_type,
              ${columnasDeArchivo("a")}, ${columnaDeRespuestas("a")}, a.status, a.submitted_at, a.reviewed_at,
              a.rejection_reason, a.first_pass_by, a.first_pass_by_user_id, a.calificacion, a.contenido_version,
              (a.user_id IS NULL AND a.anonimo_id IS NOT NULL) AS anonimo,
              (SELECT COUNT(*)::int FROM sanciones s WHERE s.usuario_id = a.user_id
                 AND s.tipo = 'STRIKE' AND s.anulada_en IS NULL) AS strikes,
              EXISTS (SELECT 1 FROM sanciones s WHERE s.usuario_id = a.user_id
                 AND s.tipo = 'BANEO_DE_CAMPANA' AND s.activa) AS baneada,
              EXISTS (SELECT 1 FROM reportes r WHERE r.tipo = 'aporte' AND r.aporte_id = a.id AND r.estado = 'pendiente') AS reportado
         FROM aportes a
        WHERE a.id = $1 AND a.campaign_id = $2 AND a.user_id IS NOT DISTINCT FROM $3::int`,
      [aporteId, campanaId, conCuenta ? userId : null],
    ),
  ]);
  const aporte = rows[0];
  if (!campana || !aporte) notFound();

  const participante = aporte.anonimo ? "Anónimo" : aporte.participant_name;
  const etapa = ETIQUETA_DE_ETAPA[aporte.status as Etapa] ?? { texto: aporte.status, tono: "default" as const };
  const estadoDeCampana = ETIQUETA_DE_CAMPANA[campana.status as keyof typeof ETIQUETA_DE_CAMPANA];
  const caracteristicas = aporte.caracteristicas ?? [];
  // La lista de aportes de una persona solo abre en las campañas que ya recolectan.
  const conListaPropia = conCuenta && ["activa", "pausada", "finalizada"].includes(campana.status);

  const datosDelAporte: [string, ReactNode][] = [
    ["Participante", conCuenta ? <Link key="p" href={`/usuarios/${userId}`} className="font-semibold text-brand-600 hover:underline">{participante}</Link> : aporte.anonimo ? "Anónimo, enviado sin cuenta" : `${participante} (cuenta eliminada)`],
    ...(conCuenta ? [["Correo", aporte.participant_email || "Sin correo"] as [string, ReactNode]] : []),
    ["Enviado", FECHA.format(aporte.submitted_at)],
    ...(aporte.reviewed_at ? [["Revisado", FECHA.format(aporte.reviewed_at)] as [string, ReactNode]] : []),
    ...(aporte.first_pass_by ? [[aporte.first_pass_by === "SuperUsuario" ? "Decidió" : "Revisor", aporte.first_pass_by] as [string, ReactNode]] : []),
    ...(aporte.calificacion != null ? [["Calificación", <EstrellasDeCalificacion key="c" valor={aporte.calificacion} />] as [string, ReactNode]] : []),
    ...(aporte.rejection_reason ? [["Motivo de rechazo", <span key="m" className="font-medium text-error-700">{aporte.rejection_reason}</span>] as [string, ReactNode]] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <Volver href={conListaPropia ? `/sistema/campanas/${campanaId}/participantes/${userId}/aportes` : `/aportes?campana=${campanaId}`}>
        Volver a aportes
      </Volver>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-system-900">Aporte #{aporte.id}</h1>
          <p className="mt-1 text-13 text-system-600">Compara lo que se envió con lo que pide la campaña y decide si el aporte se queda o se borra.</p>
          <p className="mt-1 text-13 text-system-500 [overflow-wrap:anywhere]">{participante} · {campana.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <Tag tone={etapa.tono}>{etapa.texto}</Tag>
          {aporte.status === "aceptado" && !estaTerminada(campana.status) && (
            <BotonRechazarAporte aporteId={String(aporte.id)} conCuenta={conCuenta} />
          )}
          <BotonBorrarAporte
            aporteId={String(aporte.id)}
            campana={campana.name}
            conCuenta={conCuenta}
            aprobado={aporte.status === "aceptado"}
            finalizada={estaTerminada(campana.status)}
            reportado={aporte.reportado}
            destino={conListaPropia ? "participante" : "aportes"}
          />
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(320px,.75fr)]">
        <section aria-labelledby="contenido-del-aporte" className={TARJETA}>
          <h2 id="contenido-del-aporte" className={`${TITULO} mb-4`}>Contenido del aporte</h2>
          <Contenido aporte={aporte} participante={participante} />
          <p className="mt-3 text-12 text-system-500">
            {NOMBRE_DE_TIPO[aporte.file_type] ?? aporte.file_type}
            {aporte.file_size_bytes ? ` · ${formatearTamano(Number(aporte.file_size_bytes))}` : ""}
          </p>
          <h3 className={SUBTITULO}>Descripción</h3>
          <p className={PARRAFO}>{aporte.description || "Sin descripción."}</p>
          {caracteristicas.length > 0 && (
            <>
              <h3 className={SUBTITULO}>Características</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">{caracteristicas.map((c) => <Tag key={c}>{c}</Tag>)}</div>
            </>
          )}
        </section>

        <section aria-labelledby="campana-del-aporte" className={TARJETA}>
          <h2 id="campana-del-aporte" className={TITULO}>De qué trata la campaña</h2>
          <Link href={`/sistema/campanas/${campanaId}`} className="mt-3 block text-16 font-bold text-brand-600 [overflow-wrap:anywhere] hover:underline">
            {campana.name}
          </Link>
          <RutaDeTematica tematica={campana.tag} etiquetas={campana.etiquetas} className="mt-2" />
          <p className={`${PARRAFO} mt-3`}>{campana.description || "Sin descripción."}</p>
          <Datos
            filas={[
              ["Pide", campana.dataTypes.map((tipo) => NOMBRE_DE_TIPO[tipo]).join(", ") || "Sin tipos definidos"],
              ["Para qué", textoDelProposito(campana.proposito, campana.propositoOtro) ?? "Sin propósito definido"],
              ["Ubicación", textoDeUbicacion({ todoElPais: campana.todoElPais, colonia: campana.locationColonia, municipio: campana.locationCity, estado: campana.locationState }, "Sin ubicación")],
              ["Vigencia", <span key="v">{fechasDeTarjeta(campana)}<br />{fechasDeTarjeta(campana, true)}</span>],
              ["Organiza", quienOrganiza(campana)],
              ["Estado", estadoDeCampana ? <Tag key="e" tone={estadoDeCampana.tono}>{estadoDeCampana.texto}</Tag> : campana.status],
            ]}
          />
        </section>
      </div>

      <section aria-labelledby="datos-del-aporte" className={`${TARJETA} mt-5`}>
        <h2 id="datos-del-aporte" className={TITULO}>Datos del aporte</h2>
        <Datos filas={datosDelAporte} />
      </section>

      {campana.custodiaRootEn && (
        <div className="mt-5">
          <DecidirAporteEnCustodia
            aporteId={aporte.id}
            contenidoVersion={Number(aporte.contenido_version)}
            estado={aporte.status}
            reportado={aporte.reportado}
          />
        </div>
      )}

      {aporte.user_id !== null && (
        <section aria-labelledby="sancionar-aportador" className="mt-8 rounded-lg border border-warning-200 bg-white p-5 shadow-sm">
          <h2 id="sancionar-aportador" className="text-14 font-bold text-system-900">¿El aporte incumple las reglas?</h2>
          <p className="mt-1 text-13 text-system-600">
            Puedes sancionar directamente a {participante}, quien envió este aporte. La sanción se aplica a su cuenta en toda DataForGood.
          </p>
          <div className="mt-4 flex justify-end">
            <BotonSancionarAportador
              aporteId={String(aporte.id)}
              nombre={participante}
              avisos={Number(aporte.strikes ?? 0)}
              baneada={aporte.baneada}
            />
          </div>
        </section>
      )}
    </div>
  );
}
