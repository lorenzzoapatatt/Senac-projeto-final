import { canOpenPanel, hasPermission, requirePanelSession, visiblePanels } from "@/lib/require-session";
import { getDb } from "@/server/db";
import { inventoryAccounts } from "@/server/inventory-accounts";
import Painel from "./Painel";

export default async function Page() {
  const access = await requirePanelSession("/usuarios");
  const podeVerComponentes = canOpenPanel(access, "/componentes");
  const podeVincular = hasPermission(access, "usuarios:editar") && hasPermission(access, "componentes:editar");
  const [usuarios, computadores] = await Promise.all([
    inventoryAccounts(),
    podeVerComponentes ? getDb().inventoryComputer.findMany({
      select: { id: true, nome: true, setor: true, clerkUserId: true, usuarioId: true },
      orderBy: { nome: "asc" },
    }) : [],
  ]);
  const porConta = new Map(computadores.map(pc => [pc.clerkUserId, pc]));
  return <Painel
    podeVerComponentes={podeVerComponentes}
    podeVincular={podeVincular}
    paginas={visiblePanels(access)}
    usuarios={usuarios.map(u => {
      const pc = porConta.get(u.id);
      return { ...u, computadorId: pc?.id, computador: pc?.nome, setor: pc?.setor };
    })}
    livres={podeVincular ? computadores.filter(pc => !pc.clerkUserId && !pc.usuarioId) : []}
    antigos={podeVincular ? computadores.filter(pc => pc.usuarioId).length : 0}
  />;
}
