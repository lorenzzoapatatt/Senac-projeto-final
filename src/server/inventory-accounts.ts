import "server-only";
import { clerkClient, type User } from "@clerk/nextjs/server";
import { verifiedEmail } from "@/server/admin-access";

export function availableAccount(user: User) {
  return !user.banned && !!verifiedEmail(user);
}

function account(user: User) {
  return {
    id: user.id,
    nome: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || "",
    login: user.primaryEmailAddress?.emailAddress ?? user.username ?? user.id,
    disponivel: availableAccount(user),
  };
}

export async function inventoryAccounts() {
  const clerk = await clerkClient();
  const accounts = new Map<string, ReturnType<typeof account>>();
  let offset = 0;
  while (true) {
    const { data, totalCount } = await clerk.users.getUserList({ limit: 100, offset, orderBy: "+created_at" });
    for (const user of data) accounts.set(user.id, account(user));
    offset += data.length;
    if (!data.length || offset >= totalCount) break;
  }
  return [...accounts.values()].sort((a, b) => a.login.localeCompare(b.login, "pt-BR"));
}
