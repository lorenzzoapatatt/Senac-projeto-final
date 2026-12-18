"use server";

import { revalidatePath } from "next/cache";
import { clerkClient } from "@clerk/nextjs/server";
import { availableAccount } from "@/server/inventory-accounts";
import { z } from "zod";
import { hasPermission, permissionDenied, requireSession } from "@/lib/require-session";
import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

const text = (limit: number) => z.string().trim().min(1).max(limit);
const id = text(48);
const accountId = z.string().max(128).regex(/^user_[a-zA-Z0-9]+$/);
const peripheral = z.object({
  id, nome: text(120), codigo: z.string().max(60),
  marca: z.string().max(80), descricao: z.string().max(2000),
});
const command = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("vinculo"), clerkUserId: accountId, computadorId: id.nullable(),
  }),
  z.object({
    type: z.literal("computador"), id: id.nullable(),
    nome: text(120), setor: text(80), descricao: z.string().trim().max(2000),
    clerkUserId: accountId.nullable().optional(),
  }).strict(),
  z.object({ type: z.literal("perifericos"), id, perifericos: z.array(peripheral).max(100) }),
  z.object({ type: z.literal("excluirComputador"), id }),
]);

export async function alterarInventario(input: unknown) {
  const access = await requireSession();

  const result = command.safeParse(input);
  if (!result.success) return "Confira os campos e os limites de tamanho.";
  const item = result.data;
  if (!hasPermission(access, "componentes:editar")) return permissionDenied;
  if (item.type === "excluirComputador" && !hasPermission(access, "inventario:excluir")) return permissionDenied;

  const account = "clerkUserId" in item ? item.clerkUserId : undefined;
  if (account !== undefined && !hasPermission(access, "usuarios:editar")) return permissionDenied;

  try {
    if (account && !(item.type === "vinculo" && !item.computadorId)) {
      const clerk = await clerkClient();
      const user = await clerk.users.getUser(account);
      if (!availableAccount(user)) return "Escolha uma conta ativa com e-mail verificado.";
    }
    const db = getDb();
    switch (item.type) {
      case "vinculo": {
        const { clerkUserId, computadorId } = item;
        await db.$transaction(async tx => {
          await tx.inventoryComputer.updateMany({ where: { clerkUserId }, data: { clerkUserId: null } });
          if (computadorId) {
            await tx.inventoryComputer.update({
              where: { id: computadorId, AND: { clerkUserId: null, usuarioId: null } },
              data: { clerkUserId },
            });
          }
        });
        break;
      }
      case "computador": {
        const { type, id, clerkUserId, ...fields } = item;
        const data = clerkUserId === undefined ? fields : { ...fields, usuarioId: null, clerkUserId };
        if (id) await db.inventoryComputer.update({ where: { id }, data });
        else await db.inventoryComputer.create({ data });
        break;
      }
      case "perifericos":
        await db.inventoryComputer.update({
          where: { id: item.id }, data: { perifericos: item.perifericos },
        });
        break;
      case "excluirComputador":
        await db.inventoryComputer.delete({ where: { id: item.id } });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return "Nome de computador repetido ou conta já vinculada a outro PC.";
      if (["P2003", "P2025"].includes(error.code)) return "Registro indisponível ou já vinculado. Atualize a página.";
    }
    if (account && error instanceof Error && "status" in error && error.status === 404) return "Conta não encontrada. Atualize a página.";
    return "Falha ao salvar o inventário. Tente novamente.";
  }
  revalidatePath("/usuarios");
  revalidatePath("/componentes");
  return null;
}
