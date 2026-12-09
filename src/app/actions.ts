"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireSession } from "@/lib/require-session";
import { getDb } from "@/lib/db";
import { projectHref } from "@/lib/project-navigation";

export type FormState = { error?: string };

class InputError extends Error {}

const requiredText = (label: string, max: number) => z.string().trim()
  .min(1, `Preencha ${label}.`)
  .max(max, `Use até ${max} caracteres em ${label}.`);

const optionalText = (max: number) => z.string().trim().max(max)
  .transform((value) => value || null);

const id = z.string().min(1, "Selecione uma opção.").max(48);
const optionalId = z.union([z.literal(""), id]);
const date = z.iso.date({ error: "Informe uma data válida." })
  .transform((value) => new Date(`${value}T00:00:00Z`));

const username = requiredText("o usuário", 48)
  .regex(/^[a-z0-9._-]+$/i, "Use letras sem acentos, números, ponto, hífen ou sublinhado no usuário.")
  .transform((value) => value.toLowerCase());

const money = z.string().trim().max(20).transform((value, context) => {
  const decimal = value.includes(",")
    ? /^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(value) && value.replaceAll(".", "").replace(",", ".")
    : /^\d+(?:\.\d{1,2})?$/.test(value) && value;
  if (decimal && Number(decimal) > 0 && Number(decimal) <= 9999999999.99) {
    return new Prisma.Decimal(decimal);
  }
  context.addIssue({ code: "custom", message: "Informe um valor positivo de até R$ 9.999.999.999,99." });
  return z.NEVER;
});

const projectFields = z.object({
  name: requiredText("o nome do projeto", 120),
  description: optionalText(2000),
});

const membershipFields = z.object({
  jobTitle: requiredText("o cargo", 100),
  sector: requiredText("o setor", 80),
  active: z.enum(["true", "false"]).transform((value) => value === "true"),
});

const employeeFields = z.object({
  name: requiredText("o nome", 120),
  username,
});

const componentFields = z.object({
  name: requiredText("o nome do equipamento", 120),
  code: optionalText(60),
  brand: optionalText(80),
  sector: optionalText(80),
  description: optionalText(2000),
  peripherals: optionalText(1000),
});

const assignmentFields = z.object({
  projectMemberId: id,
  componentId: id,
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  status: z.enum(["ACTIVE", "DONE"]),
  assignedAt: date,
  notes: optionalText(1000),
});

const financeFields = z.object({
  description: requiredText("a descrição", 255),
  category: optionalText(80),
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: money,
  status: z.enum(["PENDING", "PAID", "CANCELLED"]),
  transactionDate: date,
  dueDate: z.union([z.literal("").transform(() => null), date]),
});

function error(result: z.ZodError): FormState {
  return { error: result.issues[0]?.message ?? "Confira os dados informados." };
}

async function save(operation: () => Promise<string>, duplicateMessage?: string): Promise<FormState> {
  let destination: string;
  try {
    destination = await operation();
  } catch (cause) {
    if (cause instanceof InputError) return { error: cause.message };
    if (cause instanceof Prisma.PrismaClientKnownRequestError) {
      if (cause.code === "P2002" && duplicateMessage) return { error: duplicateMessage };
      if (cause.code === "P2025" || cause.code === "P2003") {
        return { error: "O registro ou um dos vínculos selecionados está indisponível." };
      }
    }
    console.error("Falha ao salvar no PostgreSQL.", cause instanceof Error ? cause.name : "Erro desconhecido");
    return { error: "Não foi possível salvar. Confira a conexão e tente novamente." };
  }
  redirect(destination);
}

export async function saveProject(projectId: string | null, _state: FormState, form: FormData) {
  await requireSession();
  const result = projectFields.safeParse(Object.fromEntries(form));
  if (!result.success) return error(result.error);

  return save(async () => {
    const db = getDb();
    const project = projectId
      ? await db.project.update({ where: { id: projectId }, data: result.data })
      : await db.project.create({ data: result.data });

    return projectHref(project.id, "overview", { salvo: "1" });
  });
}

export async function saveMember(projectId: string, memberId: string | null, _state: FormState, form: FormData) {
  await requireSession();
  const values = Object.fromEntries(form);
  const result = membershipFields.safeParse(values);
  if (!result.success) return error(result.error);

  const selected = optionalId.safeParse(values.employeeId ?? "");
  if (!selected.success) return error(selected.error);

  const employee = memberId || !selected.data ? employeeFields.safeParse(values) : null;
  if (employee && !employee.success) return error(employee.error);

  return save(async () => {
    const db = getDb();
    await db.$transaction(async (transaction) => {
      if (memberId) {
        const member = await transaction.projectMember.update({
          where: { id_projectId: { id: memberId, projectId } },
          data: result.data,
        });
        if (employee?.success) {
          await transaction.employee.update({ where: { id: member.employeeId }, data: employee.data });
        }
        return;
      }

      const employeeId = employee?.success
        ? (await transaction.employee.create({ data: employee.data })).id
        : selected.data;

      await transaction.projectMember.create({
        data: { ...result.data, projectId, employeeId },
      });
    });

    return projectHref(projectId, "employees", { salvo: "1" });
  }, "Esse usuário já existe ou já participa do projeto. Confira o cadastro existente.");
}

export async function saveComponent(projectId: string, componentId: string | null, _state: FormState, form: FormData) {
  await requireSession();
  const result = componentFields.safeParse(Object.fromEntries(form));
  if (!result.success) return error(result.error);

  return save(async () => {
    const db = getDb();
    if (componentId) {
      await db.component.update({ where: { id_projectId: { id: componentId, projectId } }, data: result.data });
    } else {
      await db.component.create({ data: { ...result.data, projectId } });
    }
    return projectHref(projectId, "equipment", { salvo: "1" });
  }, "Já existe um equipamento com esse nome neste projeto.");
}

export async function saveAssignment(projectId: string, assignmentId: string | null, _state: FormState, form: FormData) {
  await requireSession();
  const result = assignmentFields.safeParse(Object.fromEntries(form));
  if (!result.success) return error(result.error);

  return save(async () => {
    const db = getDb();
    await db.$transaction(async (transaction) => {
      const member = await transaction.projectMember.findUnique({
        where: { id_projectId: { id: result.data.projectMemberId, projectId } },
      });
      if (!member) throw new InputError("Selecione um funcionário deste projeto.");

      if (!member.active) {
        const previous = assignmentId && await transaction.assignment.findUnique({
          where: { id: assignmentId, projectId },
          select: { projectMemberId: true, status: true },
        });
        if (!previous || previous.projectMemberId !== member.id || (previous.status === "DONE" && result.data.status === "ACTIVE")) {
          throw new InputError("Selecione um funcionário ativo para este vínculo.");
        }
      }

      if (assignmentId) {
        await transaction.assignment.update({ where: { id: assignmentId, projectId }, data: result.data });
      } else {
        await transaction.assignment.create({ data: { ...result.data, projectId } });
      }
    });
    return projectHref(projectId, "assignments", { salvo: "1" });
  });
}

export async function saveEntry(projectId: string, entryId: string | null, _state: FormState, form: FormData) {
  await requireSession();
  const result = financeFields.safeParse(Object.fromEntries(form));
  if (!result.success) return error(result.error);

  return save(async () => {
    const db = getDb();
    if (entryId) {
      await db.financialEntry.update({ where: { id: entryId, projectId }, data: result.data });
    } else {
      await db.financialEntry.create({ data: { ...result.data, projectId } });
    }
    return projectHref(projectId, "finance", { salvo: "1" });
  });
}
