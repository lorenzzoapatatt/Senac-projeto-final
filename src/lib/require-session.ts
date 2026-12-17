import "server-only";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import type { TeamPermission } from "@/lib/team-permissions";
import { getTeamOrganizationId, readTeamAccess } from "@/server/team-access";

type Role = "admin" | "operador" | "consulta";
type Permission = TeamPermission | "inventario:excluir" | "financeiro:gerenciar" | "equipe:gerenciar";
export type PanelPage = "/componentes" | "/usuarios" | "/projetos" | "/equipe";
type SessionPage = "/" | PanelPage | "/acesso";
type PanelAccess = {
  userId: string;
  permissions: readonly Permission[];
  unavailable?: true;
};

const readPermissions = ["componentes:visualizar", "usuarios:visualizar", "projetos:visualizar"] as const;
const writePermissions = ["componentes:editar", "usuarios:editar", "projetos:editar"] as const;

const permissionsByRole: Record<Role, readonly Permission[]> = {
  admin: [...readPermissions, ...writePermissions, "inventario:excluir", "financeiro:gerenciar", "equipe:gerenciar"],
  operador: [...readPermissions, ...writePermissions],
  consulta: ["componentes:visualizar"],
};

const panelPages: Record<PanelPage, Permission> = {
  "/componentes": "componentes:visualizar",
  "/usuarios": "usuarios:visualizar",
  "/projetos": "projetos:visualizar",
  "/equipe": "equipe:gerenciar",
};

export const permissionDenied = "Você não tem permissão para realizar esta ação.";

export function hasPermission(access: PanelAccess, permission: Permission) {
  return access.permissions.includes(permission);
}

export function canOpenPanel(access: PanelAccess, page: PanelPage) {
  return hasPermission(access, panelPages[page]);
}

export function visiblePanels(access: PanelAccess) {
  return (Object.keys(panelPages) as PanelPage[]).filter(page => canOpenPanel(access, page));
}

export function panelDestination(access: PanelAccess) {
  return visiblePanels(access).at(0) ?? "/acesso";
}

export async function requireSession(returnTo: SessionPage = "/"): Promise<PanelAccess> {
  const { isAuthenticated, userId, sessionClaims } = await auth();
  if (!isAuthenticated || !userId) {
    redirect(returnTo === "/" ? "/login" : `/login?redirect_url=${encodeURIComponent(returnTo)}`);
  }

  try {
    const clerk = await clerkClient();
    const claim = sessionClaims?.senacRole;
    let role: unknown = claim;
    if (claim !== "admin" && claim !== "operador" && claim !== "consulta") {
      const { publicMetadata } = await clerk.users.getUser(userId);
      // Preserve existing admins until their metadata is migrated to senacRole.
      role = publicMetadata.senacRole ?? (publicMetadata.role === "admin" ? "admin" : "consulta");
    }
    if (role === "admin") return { userId, permissions: permissionsByRole.admin };

    const organizationId = getTeamOrganizationId();
    if (organizationId) {
      const { data: [membership] } = await clerk.organizations.getOrganizationMembershipList({
        organizationId, userId: [userId], limit: 1,
      });
      const customAccess = membership?.privateMetadata.senacTeamAccess;
      if (customAccess !== undefined) return { userId, permissions: readTeamAccess(customAccess)?.permissions ?? [] };
    }

    return { userId, permissions: permissionsByRole[role === "operador" ? "operador" : "consulta"] };
  } catch {
    console.error("Não foi possível consultar as permissões da conta no Clerk.");
    return { userId, permissions: [], unavailable: true };
  }
}

export async function requirePanelSession(returnTo: PanelPage) {
  const access = await requireSession(returnTo);
  if (!canOpenPanel(access, returnTo)) redirect(panelDestination(access));
  return access;
}
