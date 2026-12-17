import { DashboardShell } from "@/components/dashboard-shell";
import Link from "next/link";
import { requirePanelSession, visiblePanels } from "@/lib/require-session";
import { getTeamOrganizationId } from "@/server/team-access";
import { listTeam, teamPageSize } from "@/server/team";
import TeamPanel from "./TeamPanel";
import styles from "./team.module.css";

type PageKey = "membros" | "convites";

function parsePage(value: string | string[] | undefined) {
  if (typeof value !== "string" || !/^[1-9]\d{0,3}$/.test(value)) return 1;
  return Number(value);
}

function Pagination({ pageKey, pages, total, label }: {
  pageKey: PageKey; pages: Record<PageKey, number>; total: number; label: string;
}) {
  const page = pages[pageKey];
  const lastPage = Math.max(1, Math.ceil(total / teamPageSize));
  if (lastPage === 1 && page === 1) return null;
  const href = (target: number) => {
    const next = { ...pages, [pageKey]: target };
    return `/equipe?${new URLSearchParams({ membros: String(next.membros), convites: String(next.convites) })}`;
  };

  return <nav className={styles.pagination} aria-label={label}>
    <span>Página {page} de {lastPage}</span>
    {page > 1 && <Link className="button secondary compact" href={href(Math.min(page - 1, lastPage))}>Anterior</Link>}
    {page < lastPage && <Link className="button secondary compact" href={href(page + 1)}>Próxima</Link>}
  </nav>;
}

async function TeamContent({ userId, search }: { userId: string; search: Record<string, string | string[] | undefined> }) {
  const organizationId = getTeamOrganizationId();
  if (!organizationId) return <>
    <h1>Equipe</h1>
    <p className="notice">Configure a organização do Senac no Clerk para gerenciar convites e membros.</p>
  </>;

  const pages = { membros: parsePage(search.membros), convites: parsePage(search.convites) };
  try {
    const team = await listTeam(organizationId, pages.membros, pages.convites);
    return <TeamPanel team={team} currentUserId={userId}
      memberPagination={<Pagination pageKey="membros" pages={pages} total={team.memberCount} label="Páginas de membros" />}
      invitePagination={<Pagination pageKey="convites" pages={pages} total={team.inviteCount} label="Páginas de convites" />}
    />;
  } catch (error) {
    console.error("Não foi possível consultar a equipe no Clerk.", error instanceof Error ? error.name : "Erro desconhecido");
    return <>
      <h1>Equipe</h1>
      <p className="notice" role="alert">Não foi possível carregar a equipe. Confira a configuração do Clerk e tente novamente.</p>
    </>;
  }
}

export default async function TeamPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const access = await requirePanelSession("/equipe");

  return (
    <DashboardShell currentPage="/equipe" pages={visiblePanels(access)}>
      <TeamContent userId={access.userId} search={await searchParams} />
    </DashboardShell>
  );
}
