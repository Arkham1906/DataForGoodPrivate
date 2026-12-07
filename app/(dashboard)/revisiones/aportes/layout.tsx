import type { ReactNode } from "react";
import ZonaDeAportesConMarca from "@/components/aportes/ZonaDeAportesConMarca";
import PestanasDelRevisor from "@/components/revisiones/PestanasDelRevisor";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ZonaDeAportesConMarca>
      <PestanasDelRevisor />
      {children}
    </ZonaDeAportesConMarca>
  );
}
