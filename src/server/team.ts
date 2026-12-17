import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { readTeamAccess } from "@/server/team-access";

export const teamPageSize = 15;

export async function listTeam(organizationId: string, memberPage: number, invitePage: number) {
  const clerk = await clerkClient();
  const [members, invites] = await Promise.all([
    clerk.organizations.getOrganizationMembershipList({
      organizationId, orderBy: "+created_at", limit: teamPageSize, offset: (memberPage - 1) * teamPageSize,
    }),
    clerk.organizations.getOrganizationInvitationList({
      organizationId, status: ["pending"], limit: teamPageSize, offset: (invitePage - 1) * teamPageSize,
    }),
  ]);

  return {
    members: members.data.map((membership) => {
      const user = membership.publicUserData;
      return {
        id: membership.id,
        userId: user?.userId,
        name: [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.identifier || "Membro",
        identifier: user?.identifier,
        imageUrl: user?.hasImage ? user.imageUrl : undefined,
        joinedAt: membership.createdAt,
        admin: membership.role === "org:admin",
        access: readTeamAccess(membership.privateMetadata.senacTeamAccess),
      };
    }),
    invites: invites.data.filter(invite => invite.status === "pending" && invite.expiresAt > Date.now()).map((invite) => ({
      id: invite.id,
      email: invite.emailAddress,
      sentAt: invite.createdAt,
      access: readTeamAccess(invite.privateMetadata.senacTeamAccess),
    })),
    memberCount: members.totalCount,
    inviteCount: invites.totalCount,
  };
}

export type TeamRoster = Awaited<ReturnType<typeof listTeam>>;
