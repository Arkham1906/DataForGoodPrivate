// Conversación de un caso del panel (2026-12-05, a pedido del usuario: "los reportes de supervisores y las apelaciones
// son más como una conversación"): lo que pidió el supervisor o apeló la persona a la izquierda, la respuesta del
// SuperUsuario a la derecha, y avisos de contexto al centro. Solo presentación: no guarda nada. Sin imports de
// servidor (la usa reportes-y-apelaciones/lista.tsx, que es cliente).

import type { ReactNode } from "react";

/** La lista de mensajes, de arriba (lo primero) a abajo (lo último). */
export function Conversacion({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <ol aria-label={etiqueta} className="flex flex-col gap-3">
      {children}
    </ol>
  );
}

/**
 * Un mensaje. `de="ellos"`: el supervisor o la persona que apeló (izquierda, globo blanco). `de="tu"`: el SuperUsuario
 * (derecha, globo azul). `autor` y `cuando` van sobre el globo.
 */
export function Mensaje({
  de,
  autor,
  cuando,
  children,
}: {
  de: "ellos" | "tu";
  autor: string;
  cuando?: string | null;
  children: ReactNode;
}) {
  const tuyo = de === "tu";
  return (
    <li className={`flex flex-col ${tuyo ? "items-end" : "items-start"}`}>
      <p className={`mb-1 px-1 text-[11.5px] text-system-500 ${tuyo ? "text-right" : ""}`}>
        <span className="font-semibold text-system-700">{autor}</span>
        {cuando ? ` · ${cuando}` : ""}
      </p>
      <div
        className={`max-w-[92%] whitespace-pre-line break-words px-4 py-2.5 text-[13.5px] leading-relaxed md:max-w-[75%] ${
          tuyo
            ? "rounded-2xl rounded-tr-sm bg-brand-600 text-white"
            : "rounded-2xl rounded-tl-sm border border-system-200 bg-white text-system-900 shadow-sm"
        }`}
      >
        {children}
      </div>
    </li>
  );
}

/** Aviso de contexto al centro (p. ej. la decisión que se apeló), sin autor de la conversación. */
export function Contexto({ children }: { children: ReactNode }) {
  return (
    <li className="mx-auto w-full max-w-xl rounded-lg border border-dashed border-system-300 bg-system-100 px-4 py-2.5 text-center text-[12.5px] leading-relaxed text-system-700">
      {children}
    </li>
  );
}

/** Caja para responder, al pie de la conversación (como la de un chat). */
export function CajaDeRespuesta({ children }: { children: ReactNode }) {
  return <div className="mt-4 rounded-lg border border-system-200 bg-white p-3 shadow-sm">{children}</div>;
}
