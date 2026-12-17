import { requireSession } from "@/lib/require-session";
import { getDb } from "@/server/db";
import { getNetworkComputers } from "@/server/zabbix";
import Painel from "./Painel";

export default async function Page() {
  await requireSession("/componentes");
  const db = getDb();
  const [[usuarios, computadores], rede] = await Promise.all([
    db.$transaction([
      db.inventoryUser.findMany({
        select: { id: true, login: true },
        orderBy: { nome: "asc" },
      }),
      db.inventoryComputer.findMany({
        include: { usuario: { select: { login: true } } },
        orderBy: { nome: "asc" },
      }),
    ]),
    getNetworkComputers(),
  ]);
  return <Painel usuarios={usuarios} rede={rede} computadores={computadores.map(pc => ({
    ...pc, usuario: pc.usuario?.login ?? "Não vinculado", modelo: "Não informado",
  }))} />;
}
