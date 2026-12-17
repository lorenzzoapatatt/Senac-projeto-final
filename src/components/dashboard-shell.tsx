import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PanelPage } from "@/lib/require-session";

const labels: Record<PanelPage, string> = {
  "/componentes": "Componentes",
  "/usuarios": "Usuários",
  "/projetos": "Projetos",
  "/equipe": "Equipe",
};

type DashboardShellProps = {
  currentPage: PanelPage;
  pages: readonly PanelPage[];
  children: ReactNode;
  secondaryNavigation?: ReactNode;
  breadcrumb?: ReactNode;
  search?: { label: string; value: string; onChange: (value: string) => void };
};

export function DashboardShell({
  currentPage, pages, children, secondaryNavigation, breadcrumb, search,
}: DashboardShellProps) {
  return (
    <div className="dashboard">
      <aside className="dashboard-sidebar">
        <h2>PROGRAMA</h2>
        <nav className="dashboard-nav" aria-label="Painel">
          {pages.map(page => (
            <Link key={page} href={page} aria-current={page === currentPage ? "page" : undefined}>
              {labels[page]}
            </Link>
          ))}
        </nav>
        {secondaryNavigation}
        <button type="button" className="dashboard-settings">Configurações</button>
      </aside>

      <main className="dashboard-main" id="conteudo">
        <header className="dashboard-header">
          {breadcrumb}
          {search && (
            <input type="search" className="dashboard-search" placeholder="Pesquisar..."
              aria-label={search.label} value={search.value} onChange={event => search.onChange(event.target.value)} />
          )}
          <button type="button" className="dashboard-header-icon" aria-label="Ajuda">?</button>
          <button type="button" className="dashboard-header-icon" aria-label="Notificações">🔔</button>
          <div className="dashboard-account"><UserButton /></div>
        </header>
        <div className="dashboard-content">{children}</div>
      </main>
    </div>
  );
}
