import { redirect } from "next/navigation";

export default async function HistorialAnterior({ params }: { params: Promise<{ campanaId: string }> }) {
  const { campanaId } = await params;
  redirect(`/mis-aportes?estado=todos&campana=${encodeURIComponent(campanaId)}`);
}
