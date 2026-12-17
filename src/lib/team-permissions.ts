export const teamAccessOptions = [
  { label: "Usuários", read: "usuarios:visualizar", write: "usuarios:editar" },
  { label: "Componentes", read: "componentes:visualizar", write: "componentes:editar" },
  { label: "Projetos", read: "projetos:visualizar", write: "projetos:editar" },
] as const;

type AccessOption = (typeof teamAccessOptions)[number];
export type TeamPermission = AccessOption["read"] | AccessOption["write"];

export type TeamAccess = {
  jobTitle: string;
  permissions: TeamPermission[];
};

export function normalizeTeamPermissions(permissions: readonly TeamPermission[]): TeamPermission[] {
  const selected = new Set(permissions);
  for (const { read, write } of teamAccessOptions) {
    if (selected.has(write)) selected.add(read);
  }
  return [...selected];
}
