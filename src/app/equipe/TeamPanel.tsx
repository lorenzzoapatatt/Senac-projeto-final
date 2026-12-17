"use client";

import { Link2, Mail, Pencil, Plus, X } from "lucide-react";
import { useActionState, useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/format";
import { normalizeTeamPermissions, teamAccessOptions } from "@/lib/team-permissions";
import type { TeamAccess, TeamPermission } from "@/lib/team-permissions";
import type { TeamRoster } from "@/server/team";
import { getTeamInvitationLink, inviteTeamMember, revokeTeamInvitation, updateTeamMember } from "./actions";
import styles from "./team.module.css";

type Member = TeamRoster["members"][number];
type Invite = TeamRoster["invites"][number];
type DialogMode = { kind: "invite" } | { kind: "edit"; member: Member } | { kind: "revoke"; invite: Invite };
type LinkMode = { kind: "link"; email: string; url: string };

function AccessSummary({ access }: { access: TeamAccess | null }) {
  if (!access) return null;
  if (access.permissions.length === 0) return <small>Sem acesso aos módulos</small>;
  return <ul className={styles.accessSummary} aria-label="Acessos">
    {teamAccessOptions.filter(({ read }) => access.permissions.includes(read)).map(({ label, write }) => (
      <li key={label}>{label} · {access.permissions.includes(write) ? "Editar" : "Visualizar"}</li>
    ))}
  </ul>;
}

function TeamDialog({ mode, close, saved }: {
  mode: DialogMode;
  close: () => void;
  saved: (message: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const editing = mode.kind === "edit";
  const revoking = mode.kind === "revoke";
  const [email, setEmail] = useState("");
  const [jobTitle, setJobTitle] = useState(editing ? mode.member.access?.jobTitle ?? "" : "");
  const [permissions, setPermissions] = useState<TeamPermission[]>(editing ? mode.member.access?.permissions ?? [] : []);
  const action = revoking ? revokeTeamInvitation : editing ? updateTeamMember : inviteTeamMember;
  const [state, submit, pending] = useActionState(action, {});
  const title = revoking ? "Cancelar convite" : editing ? "Editar acessos" : "Convidar usuário";

  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    if (state.message) {
      dialog.current?.close();
      saved(state.message);
    }
  }, [state.message, saved]);

  function closeDialog() {
    dialog.current?.close();
    close();
  }

  function toggle(permission: TeamPermission, read: TeamPermission, write: TeamPermission, checked: boolean) {
    setPermissions((current) => {
      const next = new Set(current);
      if (checked) next.add(permission);
      else next.delete(permission);
      if (permission === read && !checked) next.delete(write);
      return normalizeTeamPermissions([...next]);
    });
  }

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="team-dialog-title"
    onCancel={(event) => { event.preventDefault(); if (!pending) closeDialog(); }}>
    <form action={submit}>
      <header className={styles.dialogHeader}>
        <div>
          <h2 id="team-dialog-title">{title}</h2>
          {editing && <p>{mode.member.name}</p>}
          {mode.kind === "invite" && <p>O Clerk enviará o link por e-mail.</p>}
        </div>
        <button type="button" className="icon-button" aria-label="Fechar" onClick={closeDialog} disabled={pending}>
          <X size={18} />
        </button>
      </header>

      <div className={styles.dialogBody}>
        {revoking ? <>
          <input type="hidden" name="invitationId" value={mode.invite.id} />
          <p>Cancelar o convite de <strong>{mode.invite.email}</strong>?</p>
        </> : <>
          {editing ? <input type="hidden" name="userId" value={mode.member.userId} /> : (
            <label className={styles.field}>
              E-mail
              <input type="email" name="email" autoComplete="email" autoFocus required maxLength={254}
                placeholder="pessoa@exemplo.com" value={email} onChange={event => setEmail(event.target.value)} />
            </label>
          )}
          <label className={styles.field}>
            Cargo
            <input name="cargo" placeholder="Ex.: Analista de TI" required maxLength={80}
              value={jobTitle} onChange={event => setJobTitle(event.target.value)} />
          </label>
          <fieldset className={styles.permissions} aria-describedby="team-permissions-hint">
            <legend>Acessos</legend>
            <p id="team-permissions-hint">Selecione os módulos que a pessoa pode usar. Editar também libera a visualização.</p>
            {teamAccessOptions.map(({ label, read, write }) => (
              <div key={label} className={styles.permissionRow} role="group" aria-label={label}>
                <strong>{label}</strong>
                <label><input type="checkbox" name="acessos" value={read} checked={permissions.includes(read)}
                  aria-label={`Visualizar ${label.toLowerCase()}`}
                  onChange={event => toggle(read, read, write, event.target.checked)} /> Visualizar</label>
                <label><input type="checkbox" name="acessos" value={write} checked={permissions.includes(write)}
                  aria-label={`Editar ${label.toLowerCase()}`}
                  onChange={event => toggle(write, read, write, event.target.checked)} /> Editar</label>
              </div>
            ))}
          </fieldset>
        </>}
        {state.error && <p className={styles.error} role="alert">{state.error}</p>}
      </div>

      <footer className={styles.dialogFooter}>
        <button type="button" className="button secondary" onClick={closeDialog} disabled={pending}>
          {revoking ? "Voltar" : "Cancelar"}
        </button>
        <button type="submit" className="button primary" disabled={pending || (mode.kind === "invite" && permissions.length === 0)}>
          {pending ? (mode.kind === "invite" ? "Enviando…" : "Salvando…")
            : revoking ? "Cancelar convite" : editing ? "Salvar acessos" : "Enviar convite"}
        </button>
      </footer>
    </form>
  </dialog>;
}

function InviteLinkDialog({ email, url, close }: LinkMode & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState("");
  const subject = encodeURIComponent("Convite para a equipe Senac");
  const message = encodeURIComponent([
    "Olá,",
    "",
    "Você foi convidado para fazer parte da equipe Senac.",
    "Abra o link abaixo e entre com o endereço que recebeu este convite.",
    "",
    url,
  ].join("\r\n"));
  const recipient = encodeURIComponent(email).replace("%40", "@");
  const emailDraft = `mailto:${recipient}?subject=${subject}&body=${message}`;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Link copiado.");
    } catch {
      field.current?.focus();
      field.current?.select();
      setFeedback("Link selecionado. Use Ctrl+C ou o comando Copiar do navegador.");
    }
  }

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="invite-link-title" onClose={close}>
    <header className={styles.dialogHeader}>
      <div>
        <h2 id="invite-link-title">Link do convite</h2>
        <p>Compartilhe este link com {email}.</p>
      </div>
      <form method="dialog">
        <button className="icon-button" aria-label="Fechar"><X size={18} /></button>
      </form>
    </header>
    <div className={styles.dialogBody}>
      <label className={styles.field}>
        Link de aceite
        <input ref={field} type="url" readOnly value={url} onFocus={event => event.currentTarget.select()} />
      </label>
      <div role="status">{feedback}</div>
    </div>
    <footer className={styles.dialogFooter}>
      <a className="button secondary" href={emailDraft}><Mail size={16} /> Abrir rascunho de e-mail</a>
      <button type="button" className="button primary" onClick={copyLink}>Copiar link</button>
    </footer>
  </dialog>;
}

export default function TeamPanel({ team, currentUserId, memberPagination, invitePagination }: {
  team: TeamRoster;
  currentUserId: string;
  memberPagination: ReactNode;
  invitePagination: ReactNode;
}) {
  const [mode, setMode] = useState<DialogMode | LinkMode | null>(null);
  const [notice, setNotice] = useState("");
  const [linkError, setLinkError] = useState("");
  const [linkPending, startLinkTransition] = useTransition();
  const saved = useCallback((message: string) => { setNotice(message); setMode(null); }, []);

  function showInviteLink(invite: Invite) {
    setLinkError("");
    startLinkTransition(async () => {
      try {
        const result = await getTeamInvitationLink(invite.id);
        if ("error" in result) setLinkError(result.error);
        else setMode({ kind: "link", email: invite.email, url: result.url });
      } catch {
        setLinkError("Não foi possível abrir o link do convite. Tente novamente.");
      }
    });
  }

  return <>
    <header className="page-heading">
      <div>
        <h1>Equipe</h1>
        <p>Convide pessoas e escolha quais módulos elas podem acessar no Senac.</p>
      </div>
      <button type="button" className="button primary" onClick={() => setMode({ kind: "invite" })}>
        <Plus size={18} /> Convidar usuário
      </button>
    </header>
    <div role="status">{notice && <p className="notice success">{notice}</p>}</div>

    <section className="panel" aria-labelledby="members-heading">
      <header className="panel-heading">
        <h2 id="members-heading">Membros</h2>
        <span>{team.memberCount} {team.memberCount === 1 ? "membro" : "membros"}</span>
      </header>
      <div className="table-scroll" tabIndex={0} aria-label="Tabela de membros">
        <table className={styles.table}>
          <thead><tr><th scope="col">Pessoa</th><th scope="col">Perfil</th><th scope="col">Cargo e acessos</th>
            <th scope="col">Entrou em</th><th scope="col">Ações</th></tr></thead>
          <tbody>
            {team.members.length === 0 && <tr><td colSpan={5} className={styles.empty}>Nenhum membro nesta página.</td></tr>}
            {team.members.map((member) => (
              <tr key={member.id}>
                <td><div className={styles.person}>
                  {member.imageUrl ? <img src={member.imageUrl} alt="" width={36} height={36} loading="lazy" className={styles.avatar} />
                    : <span className={styles.avatar} aria-hidden="true">
                      {member.name.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toLocaleUpperCase("pt-BR")}
                    </span>}
                  <span><strong>{member.name}{member.userId === currentUserId ? " (você)" : ""}</strong>
                    {member.identifier && member.identifier !== member.name && <small>{member.identifier}</small>}
                  </span>
                </div></td>
                <td><span className={styles.badge}>{member.admin ? "Admin da organização" : "Membro"}</span></td>
                <td><strong>{member.access?.jobTitle ?? "—"}</strong><AccessSummary access={member.access} /></td>
                <td className="date">{formatDate(new Date(member.joinedAt), true)}</td>
                <td>{member.userId && member.userId !== currentUserId && !member.admin && (
                  <button type="button" className="icon-button" aria-label={`Editar acessos de ${member.name}`}
                    onClick={() => setMode({ kind: "edit", member })}>
                    <Pencil size={16} />
                  </button>
                )}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {memberPagination}
    </section>

    <section className="panel" aria-labelledby="invites-heading">
      <header className="panel-heading">
        <h2 id="invites-heading">Convites pendentes</h2>
        <span>{team.inviteCount} {team.inviteCount === 1 ? "convite" : "convites"}</span>
      </header>
      {linkError && <p className={styles.invitationError} role="alert">{linkError}</p>}
      <div className="table-scroll" tabIndex={0} aria-label="Tabela de convites pendentes">
        <table className={styles.table}>
          <thead><tr><th scope="col">E-mail</th><th scope="col">Cargo e acessos</th><th scope="col">Status</th>
            <th scope="col">Enviado em</th><th scope="col">Ações</th></tr></thead>
          <tbody>
            {team.invites.length === 0 && <tr><td colSpan={5} className={styles.empty}>Nenhum convite pendente nesta página.</td></tr>}
            {team.invites.map((invite) => (
              <tr key={invite.id}>
                <td><div className={styles.person}><span className={styles.avatar}><Mail size={16} aria-hidden="true" /></span>
                  <strong>{invite.email}</strong></div></td>
                <td><strong>{invite.access?.jobTitle ?? "—"}</strong><AccessSummary access={invite.access} /></td>
                <td><span className={`${styles.badge} ${styles.pending}`}>Pendente</span></td>
                <td className="date">{formatDate(new Date(invite.sentAt), true)}</td>
                <td><div className={styles.inviteActions}>
                  <button type="button" className="icon-button" aria-label={`Abrir link do convite de ${invite.email}`}
                    title="Link do convite" disabled={linkPending} onClick={() => showInviteLink(invite)}>
                    <Link2 size={16} />
                  </button>
                  <button type="button" className="icon-button" aria-label={`Cancelar convite de ${invite.email}`}
                    title="Cancelar convite" disabled={linkPending} onClick={() => setMode({ kind: "revoke", invite })}>
                    <X size={16} />
                  </button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {invitePagination}
    </section>

    {mode?.kind === "link" && <InviteLinkDialog {...mode} close={() => setMode(null)} />}
    {mode && mode.kind !== "link" && <TeamDialog mode={mode} close={() => setMode(null)} saved={saved} />}
  </>;
}
