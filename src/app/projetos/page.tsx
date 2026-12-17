import { DashboardShell } from "@/components/dashboard-shell";
import Link from "next/link";
import { hasPermission, requirePanelSession, visiblePanels } from "@/lib/require-session";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, ChevronRight, CircleDollarSign, FolderOpen, LayoutDashboard, Link2, Monitor, Pencil, Plus, Users } from "lucide-react";
import { AssignmentForm, ComponentForm, EntryForm, MemberForm, ProjectForm } from "@/components/forms";
import { Assignments, Employees, Equipment, EquipmentDetail, Finance, Overview } from "@/components/project-sections";
import { getSection, projectHref, sectionTitles } from "@/lib/project-navigation";
import type { Section } from "@/lib/project-navigation";
import { findProject, listAvailableEmployees, listProjects } from "@/server/project-queries";
import type { ProjectDetail } from "@/server/project-queries";

export const dynamic = "force-dynamic";

type Search = { projeto?: string; aba?: string; novo?: string; editar?: string; ver?: string; salvo?: string };

const sections = {
  overview: { icon: LayoutDashboard, action: "Editar projeto" },
  employees: { icon: Users, action: "Adicionar funcionário" },
  equipment: { icon: Monitor, action: "Novo equipamento" },
  assignments: { icon: Link2, action: "Novo vínculo" },
  finance: { icon: CircleDollarSign, action: "Novo lançamento" },
};

async function SectionContent({ project, section, search, canEdit, canManageFinance }: {
  project: ProjectDetail;
  section: Section;
  search: Search;
  canEdit: boolean;
  canManageFinance: boolean;
}) {
  const id = canEdit ? search.editar : undefined;
  const adding = canEdit && search.novo === "1";

  switch (section) {
    case "overview":
      return <>{id === project.id && <ProjectForm project={project} />}<Overview project={project} canManageFinance={canManageFinance} /></>;
    case "employees": {
      const member = project.members.find((item) => item.id === id);
      const choices = adding ? await listAvailableEmployees(project.id) : [];
      return <>{(adding || member) && <MemberForm key={member?.id ?? "new"} project={project} member={member} choices={choices} />}<Employees project={project} canEdit={canEdit} /></>;
    }
    case "equipment": {
      const component = project.components.find((item) => item.id === id);
      const detail = project.components.find((item) => item.id === search.ver);
      return <>
        {(adding || component) && <ComponentForm key={component?.id ?? "new"} project={project} component={component} />}
        {detail && <EquipmentDetail project={project} component={detail} canEdit={canEdit} />}
        <Equipment project={project} canEdit={canEdit} />
      </>;
    }
    case "assignments": {
      const assignment = project.assignments.find((item) => item.id === id);
      const ready = project.members.some((member) => member.active) && project.components.length > 0;
      return <>
        {(assignment || (adding && ready)) && <AssignmentForm key={assignment?.id ?? "new"} project={project} assignment={assignment} />}
        {canEdit && !ready && <p className="notice">Para criar um vínculo, adicione um funcionário ativo e um equipamento ao projeto.</p>}
        <Assignments project={project} canEdit={canEdit} />
      </>;
    }
    case "finance": {
      const entry = project.financialEntries.find((item) => item.id === id);
      return <>{(adding || entry) && <EntryForm key={entry?.id ?? "new"} project={project} entry={entry} />}<Finance project={project} /></>;
    }
  }
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const access = await requirePanelSession("/projetos");
  const canEditProjects = hasPermission(access, "projetos:editar");
  const canManageFinance = hasPermission(access, "financeiro:gerenciar");
  const search = await searchParams;
  const projectId = typeof search.projeto === "string" ? search.projeto : undefined;
  const section = getSection(search.aba);
  if (section === "finance" && !canManageFinance) redirect(projectId ? projectHref(projectId) : "/projetos");

  const canEditSection = section === "finance" ? canManageFinance : canEditProjects;
  const includeFinance = canManageFinance && (section === "overview" || section === "finance");
  const [projects, project] = await Promise.all([
    listProjects(),
    projectId ? findProject(projectId, includeFinance) : Promise.resolve(null),
  ]);
  if (projectId && !project) notFound();

  const canCreateAssignment = project && project.members.some((member) => member.active) && project.components.length > 0;
  const showAction = canEditSection && project && (section !== "assignments" || canCreateAssignment);
  const addingProject = canEditProjects && !project && search.novo === "projeto";

  return (
    <DashboardShell
      currentPage="/projetos"
      pages={visiblePanels(access)}
      breadcrumb={project && (
        <nav className="dashboard-breadcrumb" aria-label="Projeto atual">
          <Link href="/projetos">Projetos</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span>{project.name}</span>
        </nav>
      )}
      secondaryNavigation={projects.length > 0 && (
        <nav className="dashboard-nav dashboard-projects" aria-label="Projetos cadastrados">
          <span>Projetos cadastrados</span>
          {projects.map(item => (
            <Link key={item.id} href={projectHref(item.id)} aria-current={project?.id === item.id ? "location" : undefined}>
              {item.name}
            </Link>
          ))}
        </nav>
      )}
    >
      <header className="page-heading">
        <div><h1>{project ? project.name : "Projetos"}</h1>
          {project ? project.description && <p>{project.description}</p> : <p>Gerencie a equipe, os equipamentos e o financeiro de cada projeto.</p>}
        </div>
        {canEditProjects && !project && !addingProject && <Link href="/projetos?novo=projeto" className="button primary"><Plus size={18} /> Novo projeto</Link>}
      </header>

      {project ? (
        <>
          <nav className="tabs" aria-label="Seções do projeto">
            {Object.entries(sections).filter(([key]) => key !== "finance" || canManageFinance).map(([key, { icon: Icon }]) => (
              <Link key={key} href={projectHref(project.id, key as Section)} aria-current={section === key ? "page" : undefined}
                className={section === key ? "active-tab" : ""}>
                <Icon size={17} />{sectionTitles[key as Section]}
              </Link>
            ))}
          </nav>
          <div className="section-bar">
            <h2>{sectionTitles[section]}</h2>
            {showAction && (
              <Link className={`button ${section === "overview" ? "secondary" : "primary"} compact`}
                href={projectHref(project.id, section, section === "overview" ? { editar: project.id } : { novo: "1" })}>
                {section === "overview" ? <Pencil size={15} /> : <Plus size={17} />}
                {sections[section].action}
              </Link>
            )}
          </div>
          {canEditSection && search.salvo === "1" && <p className="notice success" role="status">Alterações salvas.</p>}
          {canEditSection && search.salvo === "inventario" && (
            <p className="notice" role="status">Projeto criado com os computadores do inventário. O Zabbix estava indisponível.</p>
          )}
          <SectionContent project={project} section={section} search={search} canEdit={canEditSection} canManageFinance={canManageFinance} />
        </>
      ) : (
        <>
          {addingProject && <ProjectForm copyComputers={hasPermission(access, "componentes:visualizar")} />}
          {projects.length > 0 ? (
            <section className="panel">
              <header className="panel-heading"><h2>Projetos cadastrados</h2><span>{projects.length} {projects.length === 1 ? "projeto" : "projetos"}</span></header>
              <div className="project-list">
                {projects.map((item) => (
                  <Link key={item.id} href={projectHref(item.id)}>
                    <span className="metric-icon"><FolderOpen size={20} /></span>
                    <span className="project-title"><strong>{item.name}</strong>{item.description && <small>{item.description}</small>}</span>
                    <span className="project-counts">{item._count.members} {item._count.members === 1 ? "funcionário" : "funcionários"} · {item._count.components} {item._count.components === 1 ? "equipamento" : "equipamentos"}</span>
                    <ArrowUpRight size={18} />
                  </Link>
                ))}
              </div>
            </section>
          ) : !addingProject && (
            <section className="panel empty-projects">
              <div className="metric-icon"><FolderOpen size={26} /></div>
              <h2>Nenhum projeto cadastrado</h2>
              {canEditProjects && <p>Crie o primeiro projeto para reunir a equipe, o inventário e os lançamentos.</p>}
            </section>
          )}
        </>
      )}
    </DashboardShell>
  );
}
