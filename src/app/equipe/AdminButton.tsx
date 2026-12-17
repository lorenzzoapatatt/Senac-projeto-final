"use client";

import { useActionState } from "react";
import { changeAdministrator } from "./actions";

export default function AdminButton({ id, email, admin }: { id: string; email: string; admin: boolean }) {
  const [state, submit, pending] = useActionState(changeAdministrator, {});
  const label = admin ? "Retirar administração" : "Conceder administração";
  return (
    <form action={submit} onSubmit={event => {
      if (!window.confirm(`${label} — ${email}?`)) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="action" value={admin ? "revoke" : "grant"} />
      <button className="button secondary compact" disabled={pending}>{pending ? "Salvando…" : label}</button>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.message && <p role="status">{state.message}</p>}
    </form>
  );
}
