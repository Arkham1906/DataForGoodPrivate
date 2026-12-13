import type { ReactNode } from "react";
import ZonaDeAportesConMarca from "@/components/aportes/ZonaDeAportesConMarca";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ZonaDeAportesConMarca>
      {children}
    </ZonaDeAportesConMarca>
  );
}
