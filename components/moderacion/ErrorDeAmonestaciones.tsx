"use client";
import Button from "@/components/ui/Button";
export default function ErrorDeAmonestaciones() {
  return <div role="alert" className="rounded-lg border border-error-200 bg-error-50 p-5 text-sm text-error-700">
    <p>No se pudieron cargar las amonestaciones.</p>
    <Button type="button" size="sm" className="mt-3" onClick={() => window.location.reload()}>Reintentar</Button>
  </div>;
}
