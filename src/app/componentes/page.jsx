import { isAdmin, requireSession } from "@/lib/require-session";
import { getDb } from "@/server/db";
import Painel from "./Painel";

export default async function Page() {
  await requireSession("/componentes");
  const admin = await isAdmin();
  const db = getDb();
  const usuarios = admin ? await db.inventoryUser.findMany({
    select: { id: true, login: true },
    orderBy: { nome: "asc" },
  }) : [];
  const computadores = await db.inventoryComputer.findMany({
    include: { usuario: { select: { login: true } } },
    orderBy: { nome: "asc" },
  });
  return <Painel admin={admin} usuarios={usuarios} computadores={computadores.map(pc => ({
    ...pc, usuario: pc.usuario?.login ?? "Não vinculado", modelo: "Não informado",
  }))} />;
}
