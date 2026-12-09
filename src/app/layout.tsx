import { ClerkProvider } from "@clerk/nextjs";
import { ptBR } from "@clerk/localizations/pt-BR";
import { connection } from "next/server";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gestão de Projetos | Senac",
  description: "Gestão de projetos, funcionários, equipamentos e financeiro.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  return (
    <html lang="pt-BR">
      <body>
        <ClerkProvider
          publishableKey={process.env.CLERK_PUBLISHABLE_KEY}
          localization={ptBR}
          signInUrl="/login"
          signUpUrl="/sign-up"
          signInFallbackRedirectUrl="/componentes"
          signUpFallbackRedirectUrl="/componentes"
          afterSignOutUrl="/login"
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
