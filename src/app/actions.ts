"use server";

import { redirect } from "next/navigation";
import type { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { hasPermission, permissionDenied, requireSession } from "@/lib/require-session";
import { projectHref } from "@/lib/project-navigation";
import { assignmentFields, componentFields, employeeFields, financeFields, membershipFields, optionalId, projectFields } from "@/server/project-validation";
import { InputError, persistAssignment, persistComponent, persistEntry, persistMember, persistProject } from "@/server/project-mutations";

export type FormState = { error?: string };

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
  const access = await requireSession();
  if (!hasPermission(access, "projetos:editar")) return { error: permissionDenied };
  const result = projectFields.safeParse(Object.fromEntries(form));
  if (!result.success) return error(result.error);

  return save(async () => {
    const { project, networkUnavailable } = await persistProject(
      projectId, result.data, hasPermission(access, "componentes:visualizar"),
    );
    return projectHref(project.id, "overview", { salvo: networkUnavailable ? "inventario" : "1" });
  });
}

export async function saveMember(projectId: string, memberId: string | null, _state: FormState, form: FormData) {
  if (!hasPermission(await requireSession(), "projetos:editar")) return { error: permissionDenied };
  const values = Object.fromEntries(form);
  const result = membershipFields.safeParse(values);
  if (!result.success) return error(result.error);

  const selected = optionalId.safeParse(values.employeeId ?? "");
  if (!selected.success) return error(selected.error);

  const employee = memberId || !selected.data ? employeeFields.safeParse(values) : null;
  if (employee && !employee.success) return error(employee.error);

  return save(async () => {
    await persistMember(projectId, memberId, result.data, employee?.data, selected.data);
    return projectHref(projectId, "employees", { salvo: "1" });
  }, "Esse usuário já existe ou já participa do projeto. Confira o cadastro existente.");
}

export async function saveComponent(projectId: string, componentId: string | null, _state: FormState, form: FormData) {
  if (!hasPermission(await requireSession(), "projetos:editar")) return { error: permissionDenied };
  const result = componentFields.safeParse(Object.fromEntries(form));
  if (!result.success) return error(result.error);

  return save(async () => {
    await persistComponent(projectId, componentId, result.data);
    return projectHref(projectId, "equipment", { salvo: "1" });
  }, "Já existe um equipamento com esse nome neste projeto.");
}

export async function saveAssignment(projectId: string, assignmentId: string | null, _state: FormState, form: FormData) {
  if (!hasPermission(await requireSession(), "projetos:editar")) return { error: permissionDenied };
  const result = assignmentFields.safeParse(Object.fromEntries(form));
  if (!result.success) return error(result.error);

  return save(async () => {
    await persistAssignment(projectId, assignmentId, result.data);
    return projectHref(projectId, "assignments", { salvo: "1" });
  });
}

export async function saveEntry(projectId: string, entryId: string | null, _state: FormState, form: FormData) {
  if (!hasPermission(await requireSession(), "financeiro:gerenciar")) return { error: permissionDenied };
  const result = financeFields.safeParse(Object.fromEntries(form));
  if (!result.success) return error(result.error);

  return save(async () => {
    await persistEntry(projectId, entryId, result.data);
    return projectHref(projectId, "finance", { salvo: "1" });
  });
}
