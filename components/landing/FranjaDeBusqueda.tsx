import type { ReactNode } from "react";
import FranjaDeCampo from "@/components/landing/FranjaDeCampo";
import { retraso } from "@/lib/animaciones";

export default function FranjaDeBusqueda({ children, debajo }: { children: ReactNode; debajo?: ReactNode }) {
  return (
    <FranjaDeCampo style={retraso(240)} className="landing-entrada mt-10">
      <div className="relative mx-auto max-w-[680px] px-6 py-9">
        <div className="rounded-[18px] bg-white p-2 shadow-sm">{children}</div>
      </div>
      {debajo}
    </FranjaDeCampo>
  );
}
