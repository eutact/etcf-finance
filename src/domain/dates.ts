import { format, parseISO } from "date-fns";
export function today(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Edmonton",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export const dateLabel = (date: string, pattern = "MMM d, yyyy") =>
  format(parseISO(date.slice(0, 10) + "T12:00:00"), pattern);
export const timestampLabel = (stamp: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Edmonton",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(stamp));
export function validDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const value = new Date(date + "T12:00:00Z");
  return !Number.isNaN(+value) && value.toISOString().slice(0, 10) === date;
}
export function financialYearStart(date: string, startMonth: number): number {
  return (
    Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < startMonth ? 1 : 0)
  );
}
export function annualRange(year: number, startMonth: number) {
  const from = `${year}-${String(startMonth).padStart(2, "0")}-01`;
  const end = new Date(Date.UTC(year + 1, startMonth - 1, 0));
  return { from, to: end.toISOString().slice(0, 10) };
}
