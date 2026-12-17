"use client";

// Etiquetas (subtemáticas, 2026-10-27) de una temática en /sistema/tematicas: lista desplegable con
// las del catálogo y las que propusieron los creadores (arriba, "Por revisar": Aprobar/Rechazar),
// Ocultar/Mostrar, "Más" → Editar/Borrar (components/sistema/catalogo) y "Nueva subtemática".
// Server actions en lib/etiquetas/acciones-etiquetas.ts, que revalidan la página.
// Desde el 2026-12-13 (a pedido del usuario) en pantalla se llaman «subtemáticas», no «etiquetas»; el código,
// las tablas y la bitácora siguen diciendo etiqueta.
// Ocultar, mostrar, aprobar y rechazar piden confirmación desde el 2026-11-22 (components/sistema/useConfirmacion).

import { useState, useTransition, type FormEvent } from "react";

import Button from "@/components/sistema/Button";
import { Input } from "@/components/sistema/Input";
import { ListaDeRenglones, Renglon } from "@/components/sistema/Renglones";
import Tag from "@/components/sistema/Tag";
import { MarcaDelUsuario } from "@/components/pendientes/PendientesDelUsuario";
import MarcaDePendientes from "@/components/pendientes/MarcaDePendientes";
import EditarOBorrarDelCatalogo from "@/components/sistema/catalogo/EditarOBorrarDelCatalogo";
import { useConfirmacion } from "@/components/sistema/useConfirmacion";
import {
  borrarEtiquetaDelPanel,
  cambiarVisibilidadDeEtiqueta,
  crearEtiquetaDelPanel,
  editarEtiqueta,
  revisarEtiqueta,
} from "@/lib/etiquetas/acciones-etiquetas";
import type { EtiquetaDelPanel } from "@/lib/etiquetas/catalogo";
import { LARGO_DEL_NOMBRE } from "@/lib/tematicas/analizar";

import LetreroPorRevisar from "./LetreroPorRevisar";

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export default function EtiquetasDeTematica({
  tematicaId,
  tematica,
  etiquetas,
}: {
  tematicaId: number;
  tematica: string;
  etiquetas: EtiquetaDelPanel[];
}) {
  const [nombre, setNombre] = useState("");
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const porRevisar = etiquetas.filter((e) => !e.aprobada).length;

  const { pedirConfirmacion, ventana, ocupado } = useConfirmacion();

  function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const escrito = nombre.trim().replace(/\s+/g, " ");
    if (!escrito) return;
    iniciar(async () => {
      const resultado = await crearEtiquetaDelPanel(tematicaId, escrito);
      if (resultado.ok) {
        setNombre("");
        setAviso({ tipo: "ok", texto: `Se creó «${escrito}».` });
      } else {
        setAviso({ tipo: "error", texto: resultado.error });
      }
    });
  }

  return (
    <details className="group relative w-full rounded border border-system-200 bg-system-50" open={porRevisar > 0}>
      <summary className="flex cursor-pointer select-none items-center gap-2 px-3 py-2 text-12 font-semibold text-system-600 list-none [&::-webkit-details-marker]:hidden has-[>.aviso-pendiente]:pr-9">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none">
          <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>Subtemáticas · {etiquetas.length}</span>
        <MarcaDePendientes cantidad={porRevisar} enEsquina />
      </summary>
      <div className="border-t border-system-200 px-3 py-3">
        {etiquetas.length === 0 ? (
          <p className="mb-3 text-12 text-system-500">{tematica} todavía no tiene subtemáticas.</p>
        ) : (
          // Renglones como la vista de lista de Mis aportes (2026-11-26, a pedido del usuario; antes una lista dividida).
          <ListaDeRenglones etiqueta={`Subtemáticas de ${tematica}`} className="mb-3">
            {etiquetas.map((e) => (
              <Renglon
                key={e.id}
                titulo={
                  <>
                    <span className={e.oculta ? "text-system-500 line-through" : undefined}>#{e.nombre}</span>
                    {e.aprobada ? null : <LetreroPorRevisar />}
                  </>
                }
                aviso={<MarcaDelUsuario claves={[`subtematica-${e.id}`]} enEsquina />}
                rotulo={e.origen === "panel" ? "Creada aquí" : "Propuesta por un usuario"}
                detalles={[
                  e.origen === "panel" ? null : "En su campaña o su perfil",
                  cuantos(e.campanas, "campaña", "campañas"),
                  cuantos(e.personas, "persona", "personas"),
                ]}
                lateral={
                <>
                  {e.aprobada ? (
                    <>
                      {e.oculta ? <Tag tone="warn">Oculta</Tag> : null}
                      <Button
                        size="sm"
                        variant={e.oculta ? "secondary" : "danger"}
                        disabled={pendiente || ocupado}
                        onClick={() =>
                          pedirConfirmacion(
                            e.oculta
                              ? {
                                  pregunta: `¿Seguro que quieres volver a mostrar #${e.nombre}?`,
                                  detalle: <p>Se vuelve a ofrecer al crear campañas de {tematica}.</p>,
                                  textoConfirmar: "Sí, mostrar",
                                  // El segundo argumento es `oculta`.
                                  accion: () => cambiarVisibilidadDeEtiqueta(e.id, false),
                                }
                              : {
                                  pregunta: `¿Seguro que quieres ocultar #${e.nombre}?`,
                                  detalle: (
                                    <p>
                                      Deja de ofrecerse al crear campañas de {tematica}. Las campañas y los perfiles que ya la tienen la
                                      conservan. Puedes volver a mostrarla cuando quieras.
                                    </p>
                                  ),
                                  textoConfirmar: "Sí, ocultar",
                                  peligro: true,
                                  accion: () => cambiarVisibilidadDeEtiqueta(e.id, true),
                                },
                          )
                        }
                      >
                        {e.oculta ? "Mostrar" : "Ocultar"}
                        <span className="sr-only"> {e.nombre}</span>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={pendiente || ocupado}
                        onClick={() =>
                          pedirConfirmacion({
                            pregunta: `¿Seguro que quieres rechazar #${e.nombre}?`,
                            detalle: <p>Se borra y sale de la campaña que la propuso. No se puede deshacer.</p>,
                            textoConfirmar: "Sí, rechazar",
                            peligro: true,
                            accion: () => revisarEtiqueta(e.id, false),
                          })
                        }
                      >
                        Rechazar<span className="sr-only"> {e.nombre}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={pendiente || ocupado}
                        onClick={() =>
                          pedirConfirmacion({
                            pregunta: `¿Seguro que quieres aprobar #${e.nombre}?`,
                            detalle: <p>Pasa al catálogo de {tematica}: se ofrece a todos y se ve en la campaña que la propuso.</p>,
                            textoConfirmar: "Sí, aprobar",
                            accion: () => revisarEtiqueta(e.id, true),
                          })
                        }
                      >
                        Aprobar<span className="sr-only"> {e.nombre}</span>
                      </Button>
                    </>
                  )}
                  <EditarOBorrarDelCatalogo
                    id={e.id}
                    nombre={e.nombre}
                    personas={e.personas}
                    campanas={e.campanas}
                    sustantivo="subtemática"
                    sinElDato="sin esa subtemática"
                    maximo={LARGO_DEL_NOMBRE.maximo}
                    editar={editarEtiqueta}
                    borrar={borrarEtiquetaDelPanel}
                  />
                </>
                }
              />
            ))}
          </ListaDeRenglones>
        )}

        <form onSubmit={crear} className="flex flex-wrap items-center gap-2">
          <Input
            value={nombre}
            onChange={(e) => {
              setNombre(e.target.value);
              setAviso(null);
            }}
            maxLength={LARGO_DEL_NOMBRE.maximo}
            placeholder="Nueva subtemática, ej. Perros"
            aria-label={`Nueva subtemática de ${tematica}`}
            disabled={pendiente}
            className="max-w-xs"
          />
          <Button type="submit" size="sm" variant="primary" disabled={pendiente || nombre.trim().length === 0}>
            {pendiente ? "Guardando…" : "Crear subtemática"}
          </Button>
        </form>
        {aviso ? (
          <p role={aviso.tipo === "error" ? "alert" : "status"} className={`mt-2 text-12 ${aviso.tipo === "error" ? "text-error-700" : "text-success-700"}`}>
            {aviso.texto}
          </p>
        ) : null}
      </div>
      {ventana}
    </details>
  );
}
