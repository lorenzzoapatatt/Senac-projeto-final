import { canOpenPanel, hasPermission, requirePanelSession, visiblePanels } from "@/lib/require-session";
import { getDb } from "@/server/db";
import { getNetworkComputers } from "@/server/zabbix";
import { inventoryAccounts } from "@/server/inventory-accounts";
import Painel from "./Painel";

export default async function Page() {
  const access = await requirePanelSession("/componentes");
  const podeEditar = hasPermission(access, "componentes:editar");
  const podeVerUsuarios = canOpenPanel(access, "/usuarios");
  const podeVincular = podeEditar && hasPermission(access, "usuarios:editar");
  const db = getDb();
  const [usuarios, computadores, rede] = await Promise.all([
    podeVerUsuarios ? inventoryAccounts() : [],
    db.inventoryComputer.findMany({
      select: {
        id: true, nome: true, setor: true, descricao: true, perifericos: true,
        clerkUserId: podeVerUsuarios,
        usuario: podeVerUsuarios ? { select: { login: true } } : false,
      },
      orderBy: { nome: "asc" },
    }),
    getNetworkComputers(),
  ]);

  const porId = new Map(usuarios.map(u => [u.id, u]));
  return <Painel
    podeEditar={podeEditar}
    podeExcluir={hasPermission(access, "inventario:excluir")}
    podeVerUsuarios={podeVerUsuarios}
    podeVincular={podeVincular}
    paginas={visiblePanels(access)}
    usuarios={podeVincular ? usuarios.filter(u => u.disponivel) : []}
    rede={rede}
    computadores={computadores.map(pc => ({
      ...pc, modelo: "Não informado",
      usuario: pc.clerkUserId
        ? porId.get(pc.clerkUserId)?.login ?? "Conta indisponível"
        : pc.usuario ? pc.usuario.login + " (cadastro antigo)" : "Não vinculado",
      manterVinculo: Boolean(pc.usuario || (pc.clerkUserId && !porId.get(pc.clerkUserId)?.disponivel)),
    }))}
  />;
}
