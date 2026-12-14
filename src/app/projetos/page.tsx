import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { requireSession } from "@/lib/require-session";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronRight, CircleDollarSign, FolderKanban, FolderOpen, LayoutDashboard, Link2, Monitor, Pencil, Plus, Users } from "lucide-react";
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

async function SectionContent({ project, section, search }: { project: ProjectDetail; section: Section; search: Search }) {
  const id = search.editar;

  switch (section) {
    case "overview":
      return <>{id === project.id && <ProjectForm project={project} />}<Overview project={project} /></>;
    case "employees": {
      const member = project.members.find((item) => item.id === id);
      const choices = search.novo === "1" ? await listAvailableEmployees(project.id) : [];
      return <>{(search.novo === "1" || member) && <MemberForm key={member?.id ?? "new"} project={project} member={member} choices={choices} />}<Employees project={project} /></>;
    }
    case "equipment": {
      const component = project.components.find((item) => item.id === id);
      const detail = project.components.find((item) => item.id === search.ver);
      return <>
        {(search.novo === "1" || component) && <ComponentForm key={component?.id ?? "new"} project={project} component={component} />}
        {detail && <EquipmentDetail project={project} component={detail} />}
        <Equipment project={project} />
      </>;
    }
    case "assignments": {
      const assignment = project.assignments.find((item) => item.id === id);
      const ready = project.members.some((member) => member.active) && project.components.length > 0;
      return <>
        {(assignment || (search.novo === "1" && ready)) && <AssignmentForm key={assignment?.id ?? "new"} project={project} assignment={assignment} />}
        {!ready && <p className="notice">Para criar um vínculo, adicione um funcionário ativo e um equipamento ao projeto.</p>}
        <Assignments project={project} />
      </>;
    }
    case "finance": {
      const entry = project.financialEntries.find((item) => item.id === id);
      return <>{(search.novo === "1" || entry) && <EntryForm key={entry?.id ?? "new"} project={project} entry={entry} />}<Finance project={project} /></>;
    }
  }
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireSession("/projetos");
  const search = await searchParams;
  const projectId = typeof search.projeto === "string" ? search.projeto : undefined;
  const section = getSection(search.aba);
  const [projects, project] = await Promise.all([
    listProjects(),
    projectId ? findProject(projectId) : Promise.resolve(null),
  ]);
  if (projectId && !project) notFound();

  const canCreateAssignment = project && project.members.some((member) => member.active) && project.components.length > 0;
  const showAction = Boolean(project && (section !== "assignments" || canCreateAssignment));
  const addingProject = !project && search.novo === "projeto";

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link className="brand" href="/projetos">
          <span className="brand-mark"><FolderKanban size={21} /></span>
          <span><strong>Gestão de projetos <span className="brand-version">V2</span></strong><small>Senac</small></span>
        </Link>
        <nav className="side-nav" aria-label="Projetos">
          <Link className="nav-item" href="/componentes"><Monitor size={18} /> Componentes</Link>
          <Link className="nav-item" href="/usuarios"><Users size={18} /> Usuários</Link>
          <Link className={`nav-item ${!project ? "selected" : ""}`} href="/projetos" aria-current={!project ? "page" : undefined}>
            <FolderOpen size={18} /> Todos os projetos
          </Link>
          {projects.length > 0 && <p className="nav-label">Projetos</p>}
          {projects.map((item) => (
            <Link className={`nav-item project-nav ${project?.id === item.id ? "selected" : ""}`} key={item.id}
              href={projectHref(item.id)} aria-current={project?.id === item.id ? "location" : undefined}>
              <span className="project-dot" /><span>{item.name}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <main className="workspace" id="conteudo">
        <div className="topbar">
          <Link href="/projetos">Projetos</Link>
          {project && <><ChevronRight size={14} aria-hidden="true" /><span>{project.name}</span></>}
          <div className="topbar-account"><UserButton /></div>
        </div>
        <div className="page">
          <header className="page-heading">
            <div><h1>{project ? project.name : "Projetos"}</h1>
              {project ? project.description && <p>{project.description}</p> : <p>Gerencie a equipe, os equipamentos e o financeiro de cada projeto.</p>}
            </div>
            {!project && !addingProject && <Link href="/projetos?novo=projeto" className="button primary"><Plus size={18} /> Novo projeto</Link>}
          </header>

          {project ? (
            <>
              <nav className="tabs" aria-label="Seções do projeto">
                {Object.entries(sections).map(([key, { icon: Icon }]) => (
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
              {search.salvo === "1" && <p className="notice success" role="status">Alterações salvas.</p>}
              <SectionContent project={project} section={section} search={search} />
            </>
          ) : (
            <>
              {addingProject && <ProjectForm />}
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
                  <p>Crie o primeiro projeto para reunir a equipe, o inventário e os lançamentos.</p>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
