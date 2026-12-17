import { exigirUsuario } from "@/lib/session";
import { obtenerMapaDeAportes } from "@/lib/gamificacion/mapa-de-aportes";
import ListaDeMisAportes from "./ListaDeMisAportes";

export default async function MisAportesPage() {
  const usuario = await exigirUsuario();
  const mapa = await obtenerMapaDeAportes(usuario.id);
  return <ListaDeMisAportes mapa={mapa} />;
}
