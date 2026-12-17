import "server-only";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

type Role = "admin" | "operador" | "consulta";
type Permission = "projetos:editar" | "inventario:editar" | "inventario:excluir" | "financeiro:gerenciar";
type SessionPage = "/" | "/componentes" | "/usuarios" | "/projetos" | "/acesso";

const permissionsByRole: Record<Role, readonly Permission[]> = {
  admin: ["projetos:editar", "inventario:editar", "inventario:excluir", "financeiro:gerenciar"],
  operador: ["projetos:editar", "inventario:editar"],
  consulta: [],
};

export const permissionDenied = "Você não tem permissão para realizar esta ação.";

export function hasPermission(role: Role | null, permission: Permission) {
  return role !== null && permissionsByRole[role].includes(permission);
}

export async function requireSession(returnTo: SessionPage = "/"): Promise<Role | null> {
  const { isAuthenticated, sessionClaims } = await auth();
  if (!isAuthenticated) {
    redirect(returnTo === "/" ? "/login" : `/login?redirect_url=${encodeURIComponent(returnTo)}`);
  }

  const role = sessionClaims?.senacRole;
  return role === "admin" || role === "operador" || role === "consulta" ? role : null;
}

export async function requirePanelSession(returnTo: SessionPage = "/") {
  const role = await requireSession(returnTo);
  if (!role) redirect("/acesso");
  return role;
}
