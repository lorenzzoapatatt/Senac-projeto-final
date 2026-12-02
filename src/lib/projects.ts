import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "./db";

const detail = {
  members: {
    include: { employee: true },
    orderBy: { employee: { name: "asc" } },
  },
  components: { orderBy: { name: "asc" } },
  assignments: {
    include: { projectMember: { include: { employee: true } }, component: true },
    orderBy: [{ assignedAt: "desc" }, { id: "desc" }],
  },
  financialEntries: { orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }] },
} satisfies Prisma.ProjectInclude;

export type ProjectDetail = Prisma.ProjectGetPayload<{ include: typeof detail }>;

export function listProjects() {
  return getDb().project.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: { _count: { select: { members: { where: { active: true } }, components: true } } },
  });
}

export function findProject(projectId: string) {
  return getDb().project.findUnique({ where: { id: projectId }, include: detail });
}

export function listAvailableEmployees(projectId: string) {
  return getDb().employee.findMany({
    where: { members: { none: { projectId } } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, username: true },
  });
}

export type AvailableEmployee = Awaited<ReturnType<typeof listAvailableEmployees>>[number];
