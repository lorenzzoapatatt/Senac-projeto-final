import type { z } from "zod";
import { getDb } from "./db";
import type { assignmentFields, componentFields, employeeFields, financeFields, membershipFields, projectFields } from "./project-validation";

export class InputError extends Error {}

export async function persistProject(projectId: string | null, data: z.output<typeof projectFields>) {
  const db = getDb();
  return projectId
    ? await db.project.update({ where: { id: projectId }, data })
    : await db.project.create({ data });
}

export async function persistMember(
  projectId: string,
  memberId: string | null,
  data: z.output<typeof membershipFields>,
  employee: z.output<typeof employeeFields> | undefined,
  selectedEmployeeId: string,
) {
  const db = getDb();
  await db.$transaction(async (transaction) => {
    if (memberId) {
      const member = await transaction.projectMember.update({
        where: { id_projectId: { id: memberId, projectId } },
        data,
      });
      if (employee) {
        await transaction.employee.update({ where: { id: member.employeeId }, data: employee });
      }
      return;
    }

    const employeeId = employee
      ? (await transaction.employee.create({ data: employee })).id
      : selectedEmployeeId;

    await transaction.projectMember.create({
      data: { ...data, projectId, employeeId },
    });
  });
}

export async function persistComponent(projectId: string, componentId: string | null, data: z.output<typeof componentFields>) {
  const db = getDb();
  if (componentId) {
    await db.component.update({ where: { id_projectId: { id: componentId, projectId } }, data });
  } else {
    await db.component.create({ data: { ...data, projectId } });
  }
}

export async function persistAssignment(projectId: string, assignmentId: string | null, data: z.output<typeof assignmentFields>) {
  const db = getDb();
  await db.$transaction(async (transaction) => {
    const member = await transaction.projectMember.findUnique({
      where: { id_projectId: { id: data.projectMemberId, projectId } },
    });
    if (!member) throw new InputError("Selecione um funcionário deste projeto.");

    if (!member.active) {
      const previous = assignmentId && await transaction.assignment.findUnique({
        where: { id: assignmentId, projectId },
        select: { projectMemberId: true, status: true },
      });
      if (!previous || previous.projectMemberId !== member.id || (previous.status === "DONE" && data.status === "ACTIVE")) {
        throw new InputError("Selecione um funcionário ativo para este vínculo.");
      }
    }

    if (assignmentId) {
      await transaction.assignment.update({ where: { id: assignmentId, projectId }, data });
    } else {
      await transaction.assignment.create({ data: { ...data, projectId } });
    }
  });
}

export async function persistEntry(projectId: string, entryId: string | null, data: z.output<typeof financeFields>) {
  const db = getDb();
  if (entryId) {
    await db.financialEntry.update({ where: { id: entryId, projectId }, data });
  } else {
    await db.financialEntry.create({ data: { ...data, projectId } });
  }
}
