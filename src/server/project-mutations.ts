import type { Prisma } from "@/generated/prisma/client";
import type { z } from "zod";
import { getDb } from "./db";
import { projectEquipmentNameMaxLength } from "./project-validation";
import type { assignmentFields, componentFields, employeeFields, financeFields, membershipFields, projectFields } from "./project-validation";
import { getNetworkComputers } from "./zabbix";

export class InputError extends Error {}

export async function persistProject(
  projectId: string | null,
  data: z.output<typeof projectFields>,
  copyComputers: boolean,
) {
  const db = getDb();
  if (projectId) {
    const project = await db.project.update({ where: { id: projectId }, data });
    return { project, networkUnavailable: false };
  }
  if (!copyComputers) {
    const project = await db.project.create({ data });
    return { project, networkUnavailable: false };
  }

  const network = await getNetworkComputers();
  const project = await db.$transaction(async (transaction) => {
    const computers = await transaction.inventoryComputer.findMany({
      select: { nome: true, setor: true, descricao: true, perifericos: true },
    });
    const components: Prisma.ComponentCreateManyProjectInput[] = computers.map(({ nome, setor, descricao, perifericos }) => {
      const peripheralNames = Array.isArray(perifericos)
        ? perifericos.flatMap((item) =>
          item && typeof item === "object" && !Array.isArray(item) && typeof item.nome === "string"
            ? [item.nome]
            : [],
        )
        : [];

      return {
        name: nome,
        sector: setor,
        description: descricao || null,
        peripherals: peripheralNames.join("\n") || null,
      };
    });

    if (network.status === "ready") {
      const nameKey = (name: string) => name.trim().normalize().toLocaleLowerCase("pt-BR");
      const names = new Set(components.map(({ name }) => nameKey(name)));
      for (const computer of network.computers) {
        const fullName = computer.name.trim();
        if (!fullName || names.has(nameKey(fullName))) continue;

        const suffix = ` (${computer.id.slice(0, 20)})`;
        const name = fullName.length > projectEquipmentNameMaxLength
          ? fullName.slice(0, projectEquipmentNameMaxLength - suffix.length).toWellFormed() + suffix
          : fullName;
        if (names.has(nameKey(name))) continue;

        names.add(nameKey(fullName));
        names.add(nameKey(name));
        components.push({
          name,
          description: fullName === name ? "Computador monitorado pelo Zabbix." : `Nome no Zabbix: ${fullName}`,
        });
      }
    }

    return transaction.project.create({
      data: { ...data, components: { createMany: { data: components } } },
    });
  });
  return { project, networkUnavailable: network.status === "unavailable" };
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
