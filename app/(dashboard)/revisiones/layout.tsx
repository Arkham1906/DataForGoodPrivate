import type { ReactNode } from "react";

export default function RevisionesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl lg:mx-0 lg:max-w-none">
      <div className="mb-4 max-md:mb-3">
        <h1 className="text-2xl font-extrabold text-system-900 max-md:text-xl">Revisor de aportes</h1>
        <p className="mt-1 text-13 text-system-600">Tu resumen como revisor de aportes.</p>
      </div>
      {children}
    </div>
  );
}
