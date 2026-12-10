// Barra de avance de una misión. La comparten las semanales (GrupoDeMisiones) y el Reto del día (MisionesDelReto) para
// que se vean igual (pedido del responsable, 2026-12-09). Sin estado.

import ProgressBar from "@/components/ui/ProgressBar";
import { colorDeAvance, fondoDeAvance } from "@/lib/gamificacion/color-de-avance";

/** Hasta cuántos pasos se dibujan como tramos; con más, una barra continua. */
const MAXIMO_DE_TRAMOS = 5;

/** Tramos (hasta 5 pasos) o barra continua, en la paleta «azul a verde» según el avance (2026-11-23). */
export default function BarraDeAvance({ progreso, objetivo, completada }: { progreso: number; objetivo: number; completada: boolean }) {
  const fraccion = completada ? 1 : progreso / Math.max(1, objetivo);
  const color = colorDeAvance(fraccion);
  return (
    <div aria-hidden="true" className="min-w-0 flex-1">
      {objetivo <= MAXIMO_DE_TRAMOS ? (
        <div className="flex gap-1">
          {Array.from({ length: objetivo }, (_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-pill ${i >= progreso && !completada ? "bg-system-200" : ""}`}
              style={i < progreso || completada ? { background: color } : undefined}
            />
          ))}
        </div>
      ) : (
        <ProgressBar pct={completada ? 100 : (progreso / objetivo) * 100} color={fondoDeAvance(fraccion)} />
      )}
    </div>
  );
}
