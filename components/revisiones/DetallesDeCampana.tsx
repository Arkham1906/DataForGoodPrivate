import type { Campaign } from "@/types";
import { fechasDeTarjeta } from "@/lib/campanas/fechas-de-tarjeta";
import { textoDelProposito } from "@/lib/campanas/proposito";
import { NOMBRE_DE_TIPO } from "@/lib/campanas/sistema-opciones";
import { textoDeUbicacion } from "@/lib/campanas/ubicacion";

const nf = new Intl.NumberFormat("es-MX");

export default function DetallesDeCampana({ campana, titulo = "Detalles de la campaña", mostrarEtiquetaDeDescripcion = false, compacto = false }: {
  campana: Campaign;
  titulo?: string;
  mostrarEtiquetaDeDescripcion?: boolean;
  compacto?: boolean;
}) {
  const ubicacion = textoDeUbicacion({
    todoElPais: campana.todoElPais,
    estado: campana.locationState,
    municipio: campana.locationCity,
    colonia: campana.locationColonia,
  }, "Sin ubicación definida");
  const datos = [
    { etiqueta: "Creada por", valor: campana.creatorName || "Sin información" },
    { etiqueta: "Ubicación", valor: ubicacion },
    { etiqueta: "Tipos de datos", valor: campana.dataTypes?.map((tipo) => NOMBRE_DE_TIPO[tipo]).join(", ") || "Sin tipos definidos" },
    { etiqueta: "Meta de aportes", valor: campana.goalContributions > 0 ? `${nf.format(campana.goalContributions)} aportes` : "Sin meta definida" },
    { etiqueta: "Vigencia", valor: `${fechasDeTarjeta(campana)} · ${fechasDeTarjeta(campana, true)}` },
    { etiqueta: "Propósito de los datos", valor: textoDelProposito(campana.proposito, campana.propositoOtro) ?? "Sin propósito definido" },
  ];

  return (
    <section aria-labelledby="detalles-de-campana" className="mb-5 min-w-0 rounded-lg border border-system-200 bg-white p-4 sm:p-5">
      <h2 id="detalles-de-campana" className="text-14 font-bold text-system-900">{titulo}</h2>
      {mostrarEtiquetaDeDescripcion && campana.description && <p className="mt-2 text-14 font-semibold text-system-900">Descripción</p>}
      {campana.description && (
        <p className="mt-2 whitespace-pre-line text-13 leading-6 text-system-600 [overflow-wrap:anywhere]">{campana.description}</p>
      )}
      <dl className={`mt-4 grid min-w-0 grid-cols-1 gap-x-6 gap-y-3 border-t border-system-100 pt-3 sm:grid-cols-2 ${compacto ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
        {datos.map(({ etiqueta, valor }) => (
          <div key={etiqueta} className="min-w-0">
            <dt className="text-12 text-system-500">{etiqueta}</dt>
            <dd className="mt-1 text-13 text-system-900 [overflow-wrap:anywhere]">{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
