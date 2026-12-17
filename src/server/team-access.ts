import "server-only";

import { z } from "zod";
import { normalizeTeamPermissions, teamAccessOptions } from "@/lib/team-permissions";
import type { TeamAccess } from "@/lib/team-permissions";

const permissions = teamAccessOptions.flatMap(({ read, write }) => [read, write]);
const teamPermission = z.enum(permissions);
const jobTitle = z.string().trim().min(1).max(80);

export const teamAccessSchema = z.object({
  jobTitle,
  permissions: z.array(teamPermission).max(permissions.length).transform(normalizeTeamPermissions),
});

const metadataSchema = z.object({ jobTitle, grants: z.partialRecord(teamPermission, z.boolean()) });

export function readTeamAccess(value: unknown): TeamAccess | null {
  const result = metadataSchema.safeParse(value);
  if (!result.success) return null;
  return {
    jobTitle: result.data.jobTitle,
    permissions: normalizeTeamPermissions(permissions.filter(permission => result.data.grants[permission])),
  };
}

export function teamAccessMetadata({ jobTitle, permissions: selected }: TeamAccess) {
  // Clerk merges metadata keys, so each revoked permission is written as false.
  return { jobTitle, grants: Object.fromEntries(permissions.map(permission => [permission, selected.includes(permission)])) };
}

export function getTeamOrganizationId() {
  return process.env.CLERK_SENAC_TEAM_ORGANIZATION_ID?.trim() || null;
}
