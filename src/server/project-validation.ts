import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";

const requiredText = (label: string, max: number) => z.string().trim()
  .min(1, `Preencha ${label}.`)
  .max(max, `Use até ${max} caracteres em ${label}.`);

const optionalText = (max: number) => z.string().trim().max(max)
  .transform((value) => value || null);

const id = z.string().min(1, "Selecione uma opção.").max(48);
export const optionalId = z.union([z.literal(""), id]);
const date = z.iso.date({ error: "Informe uma data válida." })
  .transform((value) => new Date(`${value}T00:00:00Z`));

const username = requiredText("o usuário", 48)
  .regex(/^[a-z0-9._-]+$/i, "Use letras sem acentos, números, ponto, hífen ou sublinhado no usuário.")
  .transform((value) => value.toLowerCase());

const money = z.string().trim().max(20).transform((value, context) => {
  const decimal = value.includes(",")
    ? /^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(value) && value.replaceAll(".", "").replace(",", ".")
    : /^\d+(?:\.\d{1,2})?$/.test(value) && value;
  if (decimal && Number(decimal) > 0 && Number(decimal) <= 9999999999.99) {
    return new Prisma.Decimal(decimal);
  }
  context.addIssue({ code: "custom", message: "Informe um valor positivo de até R$ 9.999.999.999,99." });
  return z.NEVER;
});

export const projectFields = z.object({
  name: requiredText("o nome do projeto", 120),
  description: optionalText(2000),
});

export const membershipFields = z.object({
  jobTitle: requiredText("o cargo", 100),
  sector: requiredText("o setor", 80),
  active: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export const employeeFields = z.object({
  name: requiredText("o nome", 120),
  username,
});

// An inventory computer can have 100 peripheral names of up to 120 characters each.
export const projectPeripheralsMaxLength = 12_200;
export const projectEquipmentNameMaxLength = 120;

export const componentFields = z.object({
  name: requiredText("o nome do equipamento", projectEquipmentNameMaxLength),
  code: optionalText(60),
  brand: optionalText(80),
  sector: optionalText(80),
  description: optionalText(2000),
  peripherals: optionalText(projectPeripheralsMaxLength),
});

export const assignmentFields = z.object({
  projectMemberId: id,
  componentId: id,
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  status: z.enum(["ACTIVE", "DONE"]),
  assignedAt: date,
  notes: optionalText(1000),
});

export const financeFields = z.object({
  description: requiredText("a descrição", 255),
  category: optionalText(80),
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: money,
  status: z.enum(["PENDING", "PAID", "CANCELLED"]),
  transactionDate: date,
  dueDate: z.union([z.literal("").transform(() => null), date]),
});
