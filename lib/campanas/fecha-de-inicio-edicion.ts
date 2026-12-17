export function cambioLaFechaDeInicio(fechaOriginal: string | null | undefined, fechaNueva: string | null | undefined): boolean {
  return (fechaOriginal || null) !== (fechaNueva || null);
}