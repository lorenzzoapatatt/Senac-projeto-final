import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Link2, Monitor, Pencil, Users } from "lucide-react";
import type { ProjectDetail } from "@/server/project-queries";
import { formatDate, formatMoney } from "@/lib/format";
import { projectHref } from "@/lib/project-navigation";
import type { Section } from "@/lib/project-navigation";
import { entryStates, priorities } from "./forms";

function Table({ title, columns, empty, children }: {
  title: string;
  columns: string[];
  empty: string;
  children: React.ReactNode[];
}) {
  return (
    <section className="panel">
      <header className="panel-heading"><h2>{title}</h2><span>{children.length} {children.length === 1 ? "registro" : "registros"}</span></header>
      {children.length === 0 ? <p className="empty-table">{empty}</p> : (
        <div className="table-scroll" tabIndex={0} aria-label={title}>
          <table aria-label={title}>
            <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>{children}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function EditLink({ projectId, section, id, name }: { projectId: string; section: Section; id: string; name: string }) {
  return (
    <Link className="icon-button" href={projectHref(projectId, section, { editar: id })} aria-label={`Editar ${name}`} title="Editar">
      <Pencil size={16} aria-hidden="true" />
    </Link>
  );
}

function Status({ children, tone }: { children: React.ReactNode; tone: "green" | "gray" | "amber" | "red" }) {
  return <span className={`status ${tone}`}>{children}</span>;
}

function Metric({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return <div className="metric"><div className="metric-icon">{icon}</div><div><p>{title}</p><strong>{children}</strong></div></div>;
}

export function Overview({ project, canManageFinance }: { project: ProjectDetail; canManageFinance: boolean }) {
  const active = project.members.filter((member) => member.active);
  const today = formatDate(new Date());
  const addedToday = active.filter((member) => formatDate(member.joinedAt) === today).length;
  const links = project.assignments.filter((assignment) => assignment.status === "ACTIVE");

  return (
    <>
      <div className="metric-grid">
        <Metric icon={<Users size={19} />} title="Funcionários ativos">{active.length}</Metric>
        <Metric icon={<Monitor size={19} />} title="Equipamentos">{project.components.length}</Metric>
        <Metric icon={<Link2 size={19} />} title="Vínculos em uso">{links.length}</Metric>
      </div>
      <section className="panel">
        <header className="panel-heading"><h2>Atividade do projeto</h2></header>
        <div className="summary-links">
          <Link href={projectHref(project.id, "employees")}><Users size={19} /><span><strong>Funcionários</strong><small>{addedToday} {addedToday === 1 ? "entrada" : "entradas"} hoje</small></span><ArrowUpRight size={17} /></Link>
          <Link href={projectHref(project.id, "equipment")}><Monitor size={19} /><span><strong>Equipamentos</strong><small>{project.components.length} {project.components.length === 1 ? "equipamento cadastrado" : "equipamentos cadastrados"}</small></span><ArrowUpRight size={17} /></Link>
          {canManageFinance && (
            <Link href={projectHref(project.id, "finance")}><CircleDollarSign size={19} /><span><strong>Financeiro</strong><small>{project.financialEntries.length} {project.financialEntries.length === 1 ? "lançamento" : "lançamentos"}</small></span><ArrowUpRight size={17} /></Link>
          )}
        </div>
      </section>
    </>
  );
}

export function Employees({ project, canEdit }: { project: ProjectDetail; canEdit: boolean }) {
  return (
    <Table title="Equipe do projeto" columns={["Nome", "Cargo", "Setor", "Entrada", "Situação", ...(canEdit ? ["Ações"] : [])]}
      empty="Nenhum funcionário cadastrado no projeto.">
      {project.members.map((member) => (
        <tr key={member.id}>
          <td><strong>{member.employee.name}</strong><small>@{member.employee.username}</small></td>
          <td>{member.jobTitle}</td><td>{member.sector}</td><td className="date">{formatDate(member.joinedAt)}</td>
          <td><Status tone={member.active ? "green" : "gray"}>{member.active ? "Ativo" : "Inativo"}</Status></td>
          {canEdit && <td><EditLink projectId={project.id} section="employees" id={member.id} name={member.employee.name} /></td>}
        </tr>
      ))}
    </Table>
  );
}

export function Equipment({ project, canEdit }: { project: ProjectDetail; canEdit: boolean }) {
  const usersByEquipment = new Map<string, Set<string>>();
  for (const assignment of project.assignments) {
    if (assignment.status !== "ACTIVE") continue;
    const names = usersByEquipment.get(assignment.componentId) ?? new Set<string>();
    names.add(assignment.projectMember.employee.name);
    usersByEquipment.set(assignment.componentId, names);
  }

  return (
    <Table title="Inventário do projeto" columns={["Equipamento", "Código", "Marca", "Setor", "Em uso por", ...(canEdit ? ["Ações"] : [])]}
      empty="Nenhum equipamento cadastrado no projeto.">
      {project.components.map((component) => (
        <tr key={component.id}>
          <td>
            <Link className="record-link" href={projectHref(project.id, "equipment", { ver: component.id })}>{component.name}</Link>
          </td>
          <td>{component.code || "—"}</td><td>{component.brand || "—"}</td><td>{component.sector || "—"}</td>
          <td>{[...(usersByEquipment.get(component.id) ?? [])].join(", ") || "—"}</td>
          {canEdit && <td><EditLink projectId={project.id} section="equipment" id={component.id} name={component.name} /></td>}
        </tr>
      ))}
    </Table>
  );
}

export function EquipmentDetail({ project, component, canEdit }: {
  project: ProjectDetail;
  component: ProjectDetail["components"][number];
  canEdit: boolean;
}) {
  return (
    <section className="panel form-panel">
      <div className="detail-header">
        <h2>{component.name}</h2>
        {canEdit && (
          <Link className="button secondary compact" href={projectHref(project.id, "equipment", { editar: component.id })}><Pencil size={15} /> Editar equipamento</Link>
        )}
      </div>
      <dl className="detail-grid">
        <div><dt>Código</dt><dd>{component.code || "—"}</dd></div>
        <div><dt>Marca</dt><dd>{component.brand || "—"}</dd></div>
        <div><dt>Setor</dt><dd>{component.sector || "—"}</dd></div>
        <div><dt>Periféricos</dt><dd>{component.peripherals || "—"}</dd></div>
        <div><dt>Descrição</dt><dd>{component.description || "—"}</dd></div>
      </dl>
    </section>
  );
}

export function Assignments({ project, canEdit }: { project: ProjectDetail; canEdit: boolean }) {
  return (
    <Table title="Atribuições do projeto" columns={["Funcionário", "Equipamento", "Data", "Prioridade", "Situação", ...(canEdit ? ["Ações"] : [])]}
      empty="Nenhum vínculo cadastrado no projeto.">
      {project.assignments.map((assignment) => (
        <tr key={assignment.id}>
          <td><strong>{assignment.projectMember.employee.name}</strong><small>{assignment.projectMember.jobTitle}</small></td>
          <td>{assignment.component.name}</td><td className="date">{formatDate(assignment.assignedAt, true)}</td>
          <td><Status tone={assignment.priority === "HIGH" ? "red" : assignment.priority === "MEDIUM" ? "amber" : "gray"}>{priorities[assignment.priority]}</Status></td>
          <td><Status tone={assignment.status === "ACTIVE" ? "green" : "gray"}>{assignment.status === "ACTIVE" ? "Em uso" : "Encerrado"}</Status></td>
          {canEdit && <td><EditLink projectId={project.id} section="assignments" id={assignment.id} name={`vínculo de ${assignment.projectMember.employee.name}`} /></td>}
        </tr>
      ))}
    </Table>
  );
}

export function Finance({ project }: { project: ProjectDetail }) {
  let income = 0;
  let expenses = 0;
  for (const entry of project.financialEntries) {
    if (entry.status !== "PAID") continue;
    const cents = entry.amount.times(100).toNumber();
    if (entry.type === "INCOME") income += cents;
    else expenses += cents;
  }

  return (
    <>
      <div className="metric-grid">
        <Metric icon={<ArrowDownLeft size={19} />} title="Receitas recebidas">{formatMoney(income / 100)}</Metric>
        <Metric icon={<ArrowUpRight size={19} />} title="Despesas pagas">{formatMoney(expenses / 100)}</Metric>
        <Metric icon={<CircleDollarSign size={19} />} title="Saldo liquidado">{formatMoney((income - expenses) / 100)}</Metric>
      </div>
      <Table title="Lançamentos" columns={["Descrição", "Tipo", "Data", "Valor", "Situação", "Ações"]}
        empty="Registre uma receita ou despesa para começar o acompanhamento financeiro.">
        {project.financialEntries.map((entry) => (
          <tr key={entry.id}>
            <td><strong>{entry.description}</strong>{entry.category && <small>{entry.category}</small>}</td>
            <td>{entry.type === "INCOME" ? "Receita" : "Despesa"}</td><td className="date">{formatDate(entry.transactionDate, true)}</td>
            <td className="money">{formatMoney(entry.amount)}</td>
            <td><Status tone={entry.status === "PAID" ? "green" : entry.status === "PENDING" ? "amber" : "gray"}>{entryStates[entry.status]}</Status></td>
            <td><EditLink projectId={project.id} section="finance" id={entry.id} name={entry.description} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
