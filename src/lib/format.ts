const displayDate = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Sao_Paulo",
});

const displayDateOnly = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "UTC",
});

const displayMoney = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const localCalendar = new Intl.DateTimeFormat("sv-SE", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "America/Sao_Paulo",
});

export function formatDate(value: Date, dateOnly = false) {
  return (dateOnly ? displayDateOnly : displayDate).format(value);
}

export function dateInput(value?: Date | null) {
  return value?.toISOString().slice(0, 10) ?? "";
}

export function today() {
  return localCalendar.format(new Date());
}

export function formatMoney(value: number | { toNumber(): number }) {
  return displayMoney.format(typeof value === "number" ? value : value.toNumber());
}
