import { canOpenPanel, hasPermission, requirePanelSession, visiblePanels } from "@/lib/require-session";
import { getDb } from "@/server/db";
import { getNetworkComputers } from "@/server/zabbix";
import Painel from "./Painel";

export default async function Page() {
  const access = await requirePanelSession("/componentes");
  const podeEditar = hasPermission(access, "componentes:editar");
  const podeVerUsuarios = canOpenPanel(access, "/usuarios");
  const podeVincular = podeEditar && hasPermission(access, "usuarios:editar");
  const db = getDb();
  const [usuarios, computadores, rede] = await Promise.all([
    podeVincular ? db.inventoryUser.findMany({
      select: { id: true, login: true },
      orderBy: { nome: "asc" },
    }) : [],
    db.inventoryComputer.findMany({
      select: {
        id: true, nome: true, setor: true, descricao: true, perifericos: true,
        usuarioId: podeVerUsuarios,
        usuario: podeVerUsuarios ? { select: { login: true } } : false,
      },
      orderBy: { nome: "asc" },
    }),
    getNetworkComputers(),
  ]);

  return <Painel
    podeEditar={podeEditar}
    podeExcluir={hasPermission(access, "inventario:excluir")}
    podeVerUsuarios={podeVerUsuarios}
    podeVincular={podeVincular}
    paginas={visiblePanels(access)}
    usuarios={usuarios}
    rede={rede}
    computadores={computadores.map(pc => ({
      ...pc, usuario: pc.usuario?.login ?? "Não vinculado", modelo: "Não informado",
    }))}
  />;
}
