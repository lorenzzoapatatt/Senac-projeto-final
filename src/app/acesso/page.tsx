import { SignOutButton } from "@clerk/nextjs";
import { requireSession } from "@/lib/require-session";
import { redirect } from "next/navigation";

export default async function AccessPage() {
  const role = await requireSession("/acesso");
  if (role) redirect("/componentes");

  return (
    <main className="standalone-page">
      <h1>Acesso aguardando liberação</h1>
      <p>Seu cadastro foi concluído. Peça à administração do sistema para liberar o acesso à sua conta.</p>
      <SignOutButton redirectUrl="/login">
        <button type="button" className="button secondary">Sair</button>
      </SignOutButton>
    </main>
  );
}
