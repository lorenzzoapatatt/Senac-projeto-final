import { SignOutButton } from "@clerk/nextjs";
import { panelDestination, requireSession } from "@/lib/require-session";
import { redirect } from "next/navigation";

export default async function AccessPage() {
  const access = await requireSession("/acesso");
  const destination = panelDestination(access);
  if (destination !== "/acesso") redirect(destination);

  return (
    <main className="standalone-page">
      {access.unavailable ? (
        <>
          <h1>Não foi possível confirmar seus acessos</h1>
          <p>Tente novamente em instantes. Se o problema continuar, avise a administração do sistema.</p>
          <a href="/" className="button primary">Tentar novamente</a>{" "}
        </>
      ) : (
        <>
          <h1>Acesso aguardando liberação</h1>
          <p>Seu cadastro foi concluído. Peça à administração do sistema para liberar o acesso à sua conta.</p>
        </>
      )}
      <SignOutButton redirectUrl="/login">
        <button type="button" className="button secondary">Sair</button>
      </SignOutButton>
    </main>
  );
}
