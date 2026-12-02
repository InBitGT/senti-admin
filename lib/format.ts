const dateFmt = new Intl.DateTimeFormat("es-GT", { dateStyle: "medium" });
const dateTimeFmt = new Intl.DateTimeFormat("es-GT", { dateStyle: "medium", timeStyle: "short" });

export function formatMoney(cents: number | null | undefined, currency = "USD"): string {
  if (cents === null || cents === undefined) return "—";
  try {
    return new Intl.NumberFormat("es-GT", { style: "currency", currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : dateFmt.format(d);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : dateTimeFmt.format(d);
}

const intervalLabel: Record<string, [string, string]> = {
  week: ["semana", "semanas"],
  month: ["mes", "meses"],
  year: ["año", "años"],
};

export function formatInterval(interval: string | null | undefined, count = 1): string {
  if (!interval) return "—";
  const [one, many] = intervalLabel[interval] ?? [interval, interval];
  return count > 1 ? `cada ${count} ${many}` : `por ${one}`;
}

export function formatDuration(interval: string | null | undefined, count: number | null | undefined): string {
  if (!interval || !count) return "—";
  const [one, many] = intervalLabel[interval] ?? [interval, interval];
  return `${count} ${count === 1 ? one : many}`;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado";
}
