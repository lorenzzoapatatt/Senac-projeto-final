import Link from "next/link";
import { saveAssignment, saveComponent, saveEntry, saveMember, saveProject } from "@/app/actions";
import type { FormState } from "@/app/actions";
import { dateInput, today } from "@/lib/format";
import { projectHref } from "@/lib/project-navigation";
import type { AvailableEmployee, ProjectDetail } from "@/server/project-queries";
import { projectEquipmentNameMaxLength, projectPeripheralsMaxLength } from "@/server/project-validation";
import { ActionForm, EmployeeFields } from "./action-form";

const priorities = { LOW: "Baixa", MEDIUM: "Média", HIGH: "Alta" };
const entryStates = { PENDING: "Pendente", PAID: "Pago", CANCELLED: "Cancelado" };

export { priorities, entryStates };

function FormPanel({ cancel, title, action, children }: {
  cancel: string;
  title: string;
  action: (state: FormState, fields: FormData) => Promise<FormState>;
  children: React.ReactNode;
}) {
  return (
    <section className="panel form-panel" aria-label={title}>
      <h2>{title}</h2>
      <ActionForm action={action} cancel={<Link className="button secondary" href={cancel}>Cancelar</Link>}>
        {children}
      </ActionForm>
    </section>
  );
}

export function ProjectForm({ project, copyComputers }: { project?: ProjectDetail; copyComputers?: boolean }) {
  return (
    <FormPanel
      cancel={project ? projectHref(project.id) : "/projetos"}
      title={project ? "Editar projeto" : "Novo projeto"}
      action={saveProject.bind(null, project?.id ?? null)}
    >
      <label className="full">Nome do projeto
        <input name="name" maxLength={120} required defaultValue={project?.name} />
      </label>
      <label className="full">Descrição
        <textarea name="description" maxLength={2000} rows={3} defaultValue={project?.description ?? ""} />
      </label>
      {copyComputers && <p className="full">Os computadores do inventário e do grupo monitorado no Zabbix, quando configurado, serão copiados para Equipamentos.</p>}
    </FormPanel>
  );
}

export function MemberForm({ project, member, choices }: {
  project: ProjectDetail;
  member?: ProjectDetail["members"][number];
  choices: AvailableEmployee[];
}) {
  return (
    <FormPanel
      cancel={projectHref(project.id, "employees")}
      title={member ? "Editar funcionário" : "Adicionar funcionário"}
      action={saveMember.bind(null, project.id, member?.id ?? null)}
    >
      {member ? (
        <>
          <label>Nome<input name="name" maxLength={120} required defaultValue={member.employee.name} /></label>
          <label>Usuário<input name="username" maxLength={48} required defaultValue={member.employee.username} /></label>
        </>
      ) : <EmployeeFields choices={choices} />}
      <label>Cargo<input name="jobTitle" required maxLength={100} defaultValue={member?.jobTitle} /></label>
      <label>Setor<input name="sector" required maxLength={80} defaultValue={member?.sector} /></label>
      <label>Situação
        <select name="active" defaultValue={String(member?.active ?? true)}>
          <option value="true">Ativo</option>
          <option value="false">Inativo</option>
        </select>
      </label>
    </FormPanel>
  );
}

export function ComponentForm({ project, component }: { project: ProjectDetail; component?: ProjectDetail["components"][number] }) {
  return (
    <FormPanel
      cancel={projectHref(project.id, "equipment")}
      title={component ? "Editar equipamento" : "Novo equipamento"}
      action={saveComponent.bind(null, project.id, component?.id ?? null)}
    >
      <label>Nome do equipamento<input name="name" required maxLength={projectEquipmentNameMaxLength} defaultValue={component?.name} /></label>
      <label>Código<input name="code" maxLength={60} defaultValue={component?.code ?? ""} /></label>
      <label>Marca<input name="brand" maxLength={80} defaultValue={component?.brand ?? ""} /></label>
      <label>Setor<input name="sector" maxLength={80} defaultValue={component?.sector ?? ""} /></label>
      <label className="full">Periféricos
        <textarea name="peripherals" rows={2} maxLength={projectPeripheralsMaxLength} defaultValue={component?.peripherals ?? ""} />
      </label>
      <label className="full">Descrição
        <textarea name="description" rows={2} maxLength={2000} defaultValue={component?.description ?? ""} />
      </label>
    </FormPanel>
  );
}

export function AssignmentForm({ project, assignment }: {
  project: ProjectDetail;
  assignment?: ProjectDetail["assignments"][number];
}) {
  const members = project.members.filter((member) => member.active || assignment?.projectMemberId === member.id);

  return (
    <FormPanel
      cancel={projectHref(project.id, "assignments")}
      title={assignment ? "Editar vínculo" : "Novo vínculo"}
      action={saveAssignment.bind(null, project.id, assignment?.id ?? null)}
    >
      <label>Funcionário
        <select name="projectMemberId" required defaultValue={assignment?.projectMemberId ?? ""}>
          <option value="" disabled>Selecione um funcionário</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>{member.employee.name}{member.active ? "" : " (inativo)"}</option>
          ))}
        </select>
      </label>
      <label>Equipamento
        <select name="componentId" required defaultValue={assignment?.componentId ?? ""}>
          <option value="" disabled>Selecione um equipamento</option>
          {project.components.map((component) => <option key={component.id} value={component.id}>{component.name}</option>)}
        </select>
      </label>
      <label>Prioridade
        <select name="priority" defaultValue={assignment?.priority ?? "LOW"}>
          {Object.entries(priorities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>Situação
        <select name="status" defaultValue={assignment?.status ?? "ACTIVE"}>
          <option value="ACTIVE">Em uso</option>
          <option value="DONE">Encerrado</option>
        </select>
      </label>
      <label>Data do vínculo
        <input name="assignedAt" type="date" required defaultValue={assignment ? dateInput(assignment.assignedAt) : today()} />
      </label>
      <label className="full">Observações
        <textarea name="notes" maxLength={1000} rows={2} defaultValue={assignment?.notes ?? ""} />
      </label>
    </FormPanel>
  );
}

export function EntryForm({ project, entry }: { project: ProjectDetail; entry?: ProjectDetail["financialEntries"][number] }) {
  return (
    <FormPanel
      cancel={projectHref(project.id, "finance")}
      title={entry ? "Editar lançamento" : "Novo lançamento"}
      action={saveEntry.bind(null, project.id, entry?.id ?? null)}
    >
      <label className="full">Descrição<input name="description" required maxLength={255} defaultValue={entry?.description} /></label>
      <label>Tipo
        <select name="type" defaultValue={entry?.type ?? "EXPENSE"}>
          <option value="EXPENSE">Despesa</option>
          <option value="INCOME">Receita</option>
        </select>
      </label>
      <label>Valor em reais
        <input name="amount" inputMode="decimal" placeholder="0,00" required maxLength={20}
          defaultValue={entry?.amount.toFixed(2).replace(".", ",")} />
      </label>
      <label>Categoria<input name="category" maxLength={80} defaultValue={entry?.category ?? ""} /></label>
      <label>Situação
        <select name="status" defaultValue={entry?.status ?? "PENDING"}>
          {Object.entries(entryStates).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>Data do lançamento
        <input name="transactionDate" type="date" required defaultValue={entry ? dateInput(entry.transactionDate) : today()} />
      </label>
      <label>Vencimento<input name="dueDate" type="date" defaultValue={dateInput(entry?.dueDate)} /></label>
    </FormPanel>
  );
}
