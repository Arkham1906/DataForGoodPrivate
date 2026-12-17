// Tarjeta de los aportes propios por campaña: usa el mismo resumen que Mis aportes y revisiones.
// El detalle conserva el archivo completo y el motivo de rechazo; aquí se muestra una miniatura uniforme.
import Tag from "@/components/ui/Tag";
import { MiniaturaDeAporte } from "@/components/ui/ArchivoDelAporte";
import TarjetaDeAporte from "@/components/aportes/TarjetaDeAporte";
import { ESTILOS_DE_APORTE as estilos } from "@/components/aportes/estilos-de-aportes";
import EstrellasDeCalificacion from "@/components/aportes/EstrellasDeCalificacion";
import ExpDelAporte from "@/components/gamificacion/ExpDelAporte";
import { formatearTamano } from "@/lib/aportes/archivo";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import type { Contribution } from "@/types";

export default function ContributionCard({ contribution, mostrarCampana = true, onAbrir }: {
  contribution: Contribution;
  mostrarCampana?: boolean;
  onAbrir?: () => void;
}) {
  const estado = contribution.status === "aceptado" ? { texto: "Aceptado", tono: "ok" as const }
    : contribution.status === "rechazado" ? { texto: "Rechazado", tono: "danger" as const }
    : { texto: "En revisión", tono: "warn" as const };
  return <TarjetaDeAporte
    href={`/mis-aportes/${contribution.campaignId}/${contribution.id}`}
    onClick={onAbrir ? (event) => { event.preventDefault(); onAbrir(); } : undefined}
    titulo={mostrarCampana ? contribution.campaignName : `Aporte #${contribution.id}`}
    descripcion={contribution.description || "Sin descripción"}
    miniatura={contribution.archivoBorrado ? (
      <div className={`${estilos.miniaturaLista} flex items-center justify-center rounded-lg border border-dashed border-system-300 bg-system-100 text-center ${estilos.datosLista}`}>Archivo eliminado</div>
    ) : <MiniaturaDeAporte aporteId={contribution.id} tipo={contribution.fileType} sinArchivo={contribution.sinArchivo} mimeType={contribution.fileMimeType} alt={`Vista previa de tu aporte en ${contribution.campaignName}`} className={estilos.miniaturaLista} />}
    estado={<Tag tone={estado.tono} className={estilos.etiqueta}>{estado.texto}</Tag>}
    detalles={<>
      <span>{NOMBRE_DE_TIPO[contribution.fileType]}</span>
      <time dateTime={contribution.submittedAt}>{new Date(contribution.submittedAt).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
      <span>{formatearTamano(contribution.fileSizeBytes)}</span>
      {contribution.status === "rechazado" && contribution.rejectionReason && <span title={contribution.rejectionReason} className="text-error-700">Motivo: {contribution.rejectionReason}</span>}
    </>}
    calificacion={<>
      {contribution.calificacion == null || contribution.status === "rechazado" ? <span>Sin calificación</span> : <EstrellasDeCalificacion valor={contribution.calificacion} className={estilos.calificacion} />}
      <ExpDelAporte estado={contribution.status} expOtorgada={contribution.expOtorgada} className={estilos.recompensa} />
    </>}
  />;
}
