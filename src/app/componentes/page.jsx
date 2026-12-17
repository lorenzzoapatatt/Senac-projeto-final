import { hasPermission, requirePanelSession } from "@/lib/require-session";
import { getDb } from "@/server/db";
import Painel from "./Painel";

export default async function Page() {
  const role = await requirePanelSession("/componentes");
  const db = getDb();
  const [usuarios, computadores] = await db.$transaction([
    db.inventoryUser.findMany({
      select: { id: true, login: true },
      orderBy: { nome: "asc" },
    }),
    db.inventoryComputer.findMany({
      include: { usuario: { select: { login: true } } },
      orderBy: { nome: "asc" },
    }),
  ]);
  return <Painel
    podeEditar={hasPermission(role, "inventario:editar")}
    podeExcluir={hasPermission(role, "inventario:excluir")}
    usuarios={usuarios} computadores={computadores.map(pc => ({
    ...pc, usuario: pc.usuario?.login ?? "Não vinculado", modelo: "Não informado",
  }))} />;
}
