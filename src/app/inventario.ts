"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasPermission, permissionDenied, requireSession } from "@/lib/require-session";
import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

const text = (limit: number) => z.string().trim().min(1).max(limit);
const id = text(48);
const peripheral = z.object({
  id, nome: text(120), codigo: z.string().max(60),
  marca: z.string().max(80), descricao: z.string().max(2000),
});
const command = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("usuario"), id: id.nullable(),
    nome: text(120), login: text(48).regex(/^[a-z0-9._-]+$/i).toLowerCase(),
    setor: text(80), permissao: z.enum(["TI", "Comum"]),
    situacao: z.enum(["Ativo", "Inativo"]), computadorId: id.nullable().optional(),
  }),
  z.object({
    type: z.literal("computador"), id: id.nullable(),
    nome: text(120), setor: text(80), descricao: z.string().trim().max(2000),
    usuarioId: id.nullable().optional(),
  }),
  z.object({ type: z.literal("perifericos"), id, perifericos: z.array(peripheral).max(100) }),
  z.object({ type: z.literal("excluirUsuario"), id }),
  z.object({ type: z.literal("excluirComputador"), id }),
]);

export async function alterarInventario(input: unknown) {
  const access = await requireSession();

  const result = command.safeParse(input);
  if (!result.success) return "Confira os campos e os limites de tamanho. Use apenas letras sem acento, números, ponto, hífen ou _ no login.";
  const item = result.data;
  const excluindo = item.type === "excluirUsuario" || item.type === "excluirComputador";
  const alterandoUsuario = item.type === "usuario" || item.type === "excluirUsuario";
  const required = alterandoUsuario ? "usuarios:editar" : "componentes:editar";
  if (!hasPermission(access, required)) return permissionDenied;
  if (excluindo && !hasPermission(access, "inventario:excluir")) return permissionDenied;

  const vinculando = (item.type === "usuario" && item.computadorId !== undefined)
    || (item.type === "computador" && item.usuarioId !== undefined);
  if (vinculando && !hasPermission(access, alterandoUsuario ? "componentes:editar" : "usuarios:editar")) {
    return permissionDenied;
  }

  try {
    const db = getDb();
    switch (item.type) {
      case "usuario": {
        const { type, id, computadorId, ...data } = item;
        await db.$transaction(async (tx) => {
          const user = id
            ? await tx.inventoryUser.update({ where: { id }, data })
            : await tx.inventoryUser.create({ data });
          if (computadorId === undefined) return;
          await tx.inventoryComputer.updateMany({
            where: { usuarioId: user.id }, data: { usuarioId: null },
          });
          if (computadorId) {
            await tx.inventoryComputer.update({
              where: { id: computadorId, AND: { usuarioId: null } },
              data: { usuarioId: user.id },
            });
          }
        });
        break;
      }
      case "computador": {
        const { type, id, ...data } = item;
        if (id) await db.inventoryComputer.update({ where: { id }, data });
        else await db.inventoryComputer.create({ data });
        break;
      }
      case "perifericos":
        await db.inventoryComputer.update({
          where: { id: item.id }, data: { perifericos: item.perifericos },
        });
        break;
      case "excluirUsuario":
        await db.inventoryUser.delete({ where: { id: item.id } });
        break;
      case "excluirComputador":
        await db.inventoryComputer.delete({ where: { id: item.id } });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return "Login, computador ou vínculo já cadastrado.";
      if (["P2003", "P2025"].includes(error.code)) return "Registro indisponível ou já vinculado. Atualize a página.";
    }
    return "Falha ao salvar o inventário. Tente novamente.";
  }
  revalidatePath("/usuarios");
  revalidatePath("/componentes");
  return null;
}
