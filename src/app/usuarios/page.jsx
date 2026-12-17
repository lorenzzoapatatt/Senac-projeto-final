import { canOpenPanel, hasPermission, requirePanelSession, visiblePanels } from "@/lib/require-session";
import { getDb } from "@/server/db";
import Painel from "./Painel";

export default async function Page() {
  const access = await requirePanelSession("/usuarios");
  const podeEditar = hasPermission(access, "usuarios:editar");
  const podeVerComponentes = canOpenPanel(access, "/componentes");
  const podeVincular = podeEditar && hasPermission(access, "componentes:editar");
  const db = getDb();
  const [usuarios, computadores] = await Promise.all([
    db.inventoryUser.findMany({
      include: { computador: podeVerComponentes ? { select: { id: true, nome: true } } : false },
      orderBy: { nome: "asc" },
    }),
    podeVincular ? db.inventoryComputer.findMany({
      select: { id: true, nome: true, usuarioId: true },
      orderBy: { nome: "asc" },
    }) : [],
  ]);

  return <Painel
    podeEditar={podeEditar}
    podeExcluir={hasPermission(access, "inventario:excluir")}
    podeVerComponentes={podeVerComponentes}
    podeVincular={podeVincular}
    paginas={visiblePanels(access)}
    usuarios={usuarios.map(u => ({
      ...u, computadorId: u.computador?.id ?? "", computador: u.computador?.nome ?? "Não vinculado",
    }))}
    computadores={computadores}
  />;
}
