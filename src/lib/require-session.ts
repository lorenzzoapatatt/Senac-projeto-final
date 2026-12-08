import "server-only";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export async function requireSession(returnTo: "/" | "/componentes" | "/usuarios" | "/projetos" = "/") {
  const { isAuthenticated } = await auth();
  if (!isAuthenticated) {
    redirect(returnTo === "/" ? "/login" : `/login?redirect_url=${encodeURIComponent(returnTo)}`);
  }
}
