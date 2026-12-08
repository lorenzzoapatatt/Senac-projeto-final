"use client";

import { startTransition, useActionState, useState } from "react";
import type { FormState } from "@/app/actions";
import type { AvailableEmployee } from "@/server/project-queries";

type ServerAction = (state: FormState, fields: FormData) => Promise<FormState>;

export function ActionForm({ action, children, cancel }: {
  action: ServerAction;
  children: React.ReactNode;
  cancel: React.ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, {});

  return (
    <form action={submit} onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      startTransition(() => submit(fields));
    }}>
      <fieldset disabled={pending}>
        <div className="form-grid">{children}</div>
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <div className="form-footer">
          {cancel}
          <button className="button primary" type="submit">{pending ? "Salvando…" : "Salvar"}</button>
        </div>
      </fieldset>
    </form>
  );
}

export function EmployeeFields({ choices }: { choices: AvailableEmployee[] }) {
  const [employeeId, setEmployeeId] = useState("");
  return (
    <>
      {choices.length > 0 && (
        <label className="full">
          Pessoa
          <select name="employeeId" value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
            <option value="">Cadastrar novo funcionário</option>
            {choices.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name} ({employee.username})
              </option>
            ))}
          </select>
        </label>
      )}
      {employeeId === "" && (
        <>
          <label>Nome<input name="name" maxLength={120} required /></label>
          <label>Usuário<input name="username" maxLength={48} required autoComplete="off" /></label>
        </>
      )}
    </>
  );
}
