import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export async function requireSession(returnTo: "/" | "/componentes" | "/usuarios" | "/projetos" = "/") {
  const { isAuthenticated } = await auth();
  if (!isAuthenticated) {
    redirect(returnTo === "/" ? "/login" : `/login?redirect_url=${encodeURIComponent(returnTo)}`);
  }
}

export async function isAdmin() {
  const user = await currentUser();
  return user?.publicMetadata.role === "admin";
}

export async function requireAdmin(returnTo: "/" | "/usuarios" | "/projetos" = "/") {
  await requireSession(returnTo);
  if (!(await isAdmin())) redirect("/componentes");
}
