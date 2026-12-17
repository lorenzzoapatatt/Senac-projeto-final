"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { isAdministrator, isOwner, verifiedEmail } from "@/server/admin-access";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasPermission, permissionDenied, requireSession } from "@/lib/require-session";
import { getTeamOrganizationId, teamAccessMetadata, teamAccessSchema } from "@/server/team-access";

export type TeamActionState = { error?: string; message?: string };

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const memberIdSchema = z.string().regex(/^user_[a-zA-Z0-9]+$/);

export async function changeAdministrator(_prev: TeamActionState, form: FormData): Promise<TeamActionState> {
  const actor = await requireSession("/equipe");
  const id = memberIdSchema.safeParse(form.get("id"));
  const action = form.get("action");
  if (!actor.owner || !id.success || id.data === actor.userId ||
      (action !== "grant" && action !== "revoke")) return { error: permissionDenied };

  try {
    const clerk = await clerkClient();
    const target = await clerk.users.getUser(id.data);
    if (isOwner(target)) return { error: permissionDenied };
    const grant = action === "grant";
    if (grant && (!verifiedEmail(target) || verifiedEmail(target) !== form.get("email"))) {
      return { error: "Confira o e-mail verificado e atualize a página." };
    }
    await clerk.users.updateUserMetadata(target.id, { privateMetadata: { senacAdminGranted: grant } });
  } catch (error) {
    return clerkFailure(error, "Não foi possível alterar o acesso. Tente novamente.");
  }
  revalidatePath("/equipe");
  return { message: action === "grant" ? "Administração concedida." : "Administração retirada." };
}

const invitationIdSchema = z.string().min(1).max(128).regex(/^[a-zA-Z0-9_]+$/);
const clerkErrors = z.object({ errors: z.array(z.object({ code: z.string() })) });

async function authorizeTeamAction() {
  const access = await requireSession("/equipe");
  if (!hasPermission(access, "equipe:gerenciar")) return { error: permissionDenied } as const;

  const organizationId = getTeamOrganizationId();
  if (!organizationId) return { error: "Configure a organização da equipe no Clerk." } as const;

  try {
    const clerk = await clerkClient();
    return { organizationId, clerk, actorId: access.userId };
  } catch {
    return { error: "Não foi possível confirmar seu acesso no Clerk. Tente novamente." } as const;
  }
}

function parseAccess(form: FormData) {
  return teamAccessSchema.safeParse({ jobTitle: form.get("cargo"), permissions: form.getAll("acessos") });
}

function clerkFailure(error: unknown, fallback: string): { error: string } {
  const result = clerkErrors.safeParse(error);
  const code = result.success ? result.data.errors[0]?.code : undefined;
  if (code === "organization_invitation_not_unique") return { error: "Já existe um convite pendente para esse e-mail." };
  if (code === "organization_membership_already_exists") return { error: "Essa pessoa já faz parte da equipe." };
  if (code === "organization_invitation_not_pending") return { error: "Esse convite já foi aceito ou cancelado." };
  console.error("Operação de equipe no Clerk falhou.", code ?? (error instanceof Error ? error.name : "Erro desconhecido"));
  return { error: fallback };
}

export async function inviteTeamMember(_prev: TeamActionState, form: FormData): Promise<TeamActionState> {
  const team = await authorizeTeamAction();
  if ("error" in team) return { error: team.error };

  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return { error: "Informe um e-mail válido." };
  const access = parseAccess(form);
  if (!access.success || access.data.permissions.length === 0) return { error: "Informe o cargo e selecione pelo menos um acesso válido." };

  const invitation = {
    organizationId: team.organizationId,
    emailAddress: email.data,
    role: "org:member" as const,
    notify: true,
    privateMetadata: { senacTeamAccess: teamAccessMetadata(access.data) },
  };

  try {
    await team.clerk.organizations.createOrganizationInvitation(invitation);
  } catch (error) {
    return clerkFailure(error, "Não foi possível enviar o convite. Confira o e-mail e tente novamente.");
  }

  revalidatePath("/equipe");
  return { message: "Convite criado. O link está disponível em Convites pendentes." };
}

export async function updateTeamMember(_prev: TeamActionState, form: FormData): Promise<TeamActionState> {
  const team = await authorizeTeamAction();
  if ("error" in team) return { error: team.error };

  const userId = memberIdSchema.safeParse(form.get("userId"));
  const access = parseAccess(form);
  if (!userId.success || !access.success) return { error: "Confira o cargo e os acessos." };
  if (team.actorId === userId.data) return { error: permissionDenied };

  try {
    const { data: [member] } = await team.clerk.organizations.getOrganizationMembershipList({
      organizationId: team.organizationId, userId: [userId.data], limit: 1,
    });
    if (!member || member.role === "org:admin") return { error: permissionDenied };
    const target = await team.clerk.users.getUser(userId.data);
    if (isAdministrator(target)) return { error: permissionDenied };

    await team.clerk.organizations.updateOrganizationMembershipMetadata({
      organizationId: team.organizationId,
      userId: userId.data,
      privateMetadata: { senacTeamAccess: teamAccessMetadata(access.data) },
    });
  } catch (error) {
    return clerkFailure(error, "Não foi possível salvar os acessos. Tente novamente.");
  }

  revalidatePath("/equipe");
  return { message: "Acessos atualizados." };
}

export async function getTeamInvitationLink(invitationId: string): Promise<{ url: string } | { error: string }> {
  const team = await authorizeTeamAction();
  if ("error" in team) return { error: team.error ?? permissionDenied };

  const id = invitationIdSchema.safeParse(invitationId);
  if (!id.success) return { error: "Convite inválido." };

  try {
    const invite = await team.clerk.organizations.getOrganizationInvitation({
      organizationId: team.organizationId, invitationId: id.data,
    });
    if (invite.status !== "pending" || invite.expiresAt <= Date.now()) {
      return { error: "Esse convite já foi aceito, cancelado ou expirou." };
    }
    const url = z.url({ protocol: /^https$/ }).safeParse(invite.url);
    if (!url.success) return { error: "O Clerk não disponibilizou um link para esse convite." };
    return { url: url.data };
  } catch (error) {
    return clerkFailure(error, "Não foi possível carregar o link do convite. Tente novamente.");
  }
}

export async function revokeTeamInvitation(_prev: TeamActionState, form: FormData): Promise<TeamActionState> {
  const team = await authorizeTeamAction();
  if ("error" in team) return { error: team.error };

  const id = invitationIdSchema.safeParse(form.get("invitationId"));
  if (!id.success) return { error: "Convite inválido." };

  try {
    const invite = await team.clerk.organizations.getOrganizationInvitation({
      organizationId: team.organizationId, invitationId: id.data,
    });
    if (invite.status !== "pending") return { error: "Esse convite já foi aceito ou cancelado." };
    await team.clerk.organizations.revokeOrganizationInvitation({
      organizationId: team.organizationId, invitationId: id.data,
    });
  } catch (error) {
    return clerkFailure(error, "Não foi possível cancelar o convite. Tente novamente.");
  }

  revalidatePath("/equipe");
  return { message: "Convite cancelado." };
}
