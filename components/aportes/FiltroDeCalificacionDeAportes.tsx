import SelectDeFiltro from "@/components/ui/SelectDeFiltro";
import { CLAVES_DE_CALIFICACION, FILTROS_DE_CALIFICACION, type FiltroDeCalificacion } from "@/lib/aportes/filtros-de-mis-aportes";

export default function FiltroDeCalificacionDeAportes({ valor, alCambiar, className, claseDeEtiqueta }: {
  valor: FiltroDeCalificacion | "";
  alCambiar: (valor: FiltroDeCalificacion | "") => void;
  className?: string;
  claseDeEtiqueta?: string;
}) {
  return (
    <label className={claseDeEtiqueta}>
      <span className="sr-only">Calificación</span>
      <SelectDeFiltro value={valor} onChange={(evento) => alCambiar(CLAVES_DE_CALIFICACION.find((clave) => clave === evento.target.value) ?? "")} className={className}>
        <option value="">Calificación: todas</option>
        {CLAVES_DE_CALIFICACION.map((clave) => <option key={clave} value={clave}>{FILTROS_DE_CALIFICACION[clave].titulo}</option>)}
      </SelectDeFiltro>
    </label>
  );
}
