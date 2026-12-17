import { hasPermission, requirePanelSession } from "@/lib/require-session";
import { getDb } from "@/server/db";
import Painel from "./Painel";

export default async function Page() {
  const role = await requirePanelSession("/usuarios");
  const db = getDb();
  const [usuarios, computadores] = await db.$transaction([
    db.inventoryUser.findMany({
      include: { computador: { select: { id: true, nome: true } } },
      orderBy: { nome: "asc" },
    }),
    db.inventoryComputer.findMany({
      select: { id: true, nome: true, usuarioId: true },
      orderBy: { nome: "asc" },
    }),
  ]);
  return <Painel
    podeEditar={hasPermission(role, "inventario:editar")}
    podeExcluir={hasPermission(role, "inventario:excluir")}
    usuarios={usuarios.map(u => ({
    ...u, computadorId: u.computador?.id ?? "", computador: u.computador?.nome ?? "Não vinculado",
  }))} computadores={computadores} />;
}
