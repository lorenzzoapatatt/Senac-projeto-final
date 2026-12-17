export const sectionTitles = {
  overview: "Visão geral",
  employees: "Funcionários",
  equipment: "Equipamentos",
  assignments: "Vínculos",
  finance: "Financeiro",
} as const;

export type Section = keyof typeof sectionTitles;

export function getSection(value: unknown): Section {
  return typeof value === "string" && Object.hasOwn(sectionTitles, value) ? (value as Section) : "overview";
}

export function projectHref(projectId: string, section: Section = "overview", options?: Record<string, string>) {
  const params = new URLSearchParams({ projeto: projectId });
  if (section !== "overview") params.set("aba", section);
  for (const [key, value] of Object.entries(options ?? {})) params.set(key, value);
  return `/projetos?${params}`;
}
