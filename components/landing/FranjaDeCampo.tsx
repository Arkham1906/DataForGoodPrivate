// Fondo ilustrado para buscadores, categorías y franjas decorativas.
// `redondeada` permite usar la franja dentro de una columna, como en /progreso/leaderboard.

import type { CSSProperties, ReactNode } from "react";
import IlustracionDeCampo from "@/components/landing/IlustracionDeCampo";

export default function FranjaDeCampo({
  children,
  redondeada = false,
  className = "",
  style,
}: {
  /** Opcional: en /contacto, /sobre-nosotros y los textos legales la franja es solo decorativa. */
  children?: ReactNode;
  redondeada?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={`relative overflow-hidden bg-gradient-to-br from-brand-200 via-brand-50 to-success-50 ${
        redondeada ? "rounded-[18px]" : ""
      } ${className}`}
    >
      <IlustracionDeCampo />
      {children}
    </div>
  );
}
