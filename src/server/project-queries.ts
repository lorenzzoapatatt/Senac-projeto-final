import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "./db";

const operationalDetail = {
  members: {
    include: { employee: true },
    orderBy: { employee: { name: "asc" } },
  },
  components: { orderBy: { name: "asc" } },
  assignments: {
    include: { projectMember: { include: { employee: true } }, component: true },
    orderBy: [{ assignedAt: "desc" }, { id: "desc" }],
  },
} satisfies Prisma.ProjectInclude;

const detail = {
  ...operationalDetail,
  financialEntries: { orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }] },
} satisfies Prisma.ProjectInclude;

export type ProjectDetail = Prisma.ProjectGetPayload<{ include: typeof detail }>;

export function listProjects() {
  return getDb().project.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: { _count: { select: { members: { where: { active: true } }, components: true } } },
  });
}

export async function findProject(projectId: string, includeFinance: boolean): Promise<ProjectDetail | null> {
  const db = getDb();
  const where = { id: projectId };
  if (includeFinance) return db.project.findUnique({ where, include: detail });

  const project = await db.project.findUnique({ where, include: operationalDetail });
  return project && { ...project, financialEntries: [] };
}

export function listAvailableEmployees(projectId: string) {
  return getDb().employee.findMany({
    where: { members: { none: { projectId } } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, username: true },
  });
}

export type AvailableEmployee = Awaited<ReturnType<typeof listAvailableEmployees>>[number];
