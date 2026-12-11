function calendarDays(iso: Date, now: Date): number {
  const asUtc = Date.UTC(iso.getUTCFullYear(), iso.getUTCMonth(), iso.getUTCDate());
  const nowUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((nowUtc - asUtc) / 86_400_000);
}

function calendarMonths(iso: Date, now: Date): number {
  const months = (now.getUTCFullYear() - iso.getUTCFullYear()) * 12 + (now.getUTCMonth() - iso.getUTCMonth());
  return now.getUTCDate() < iso.getUTCDate() ? months - 1 : months;
}

const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

export function relativeDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  const elapsed = date.getTime() - now.getTime();
  const forward = elapsed > 0;

  if (Math.abs(elapsed) < 60_000) return "Just now";
  const minutes = Math.floor(Math.abs(elapsed) / 60_000);
  if (minutes < 60) return forward ? `in ${count(minutes, "minute")}` : `${count(minutes, "minute")} ago`;

  const days = calendarDays(date, now);
  if (days === 0) {
    const hours = Math.floor(Math.abs(elapsed) / 3_600_000);
    return forward ? `in ${count(hours, "hour")}` : `${count(hours, "hour")} ago`;
  }
  if (Math.abs(days) === 1) return forward ? "Tomorrow" : "Yesterday";
  if (Math.abs(days) < 30)
    return forward ? `in ${count(Math.abs(days), "day")}` : `${count(Math.abs(days), "day")} ago`;

  const months = Math.abs(calendarMonths(date, now));
  if (months < 12) return forward ? `in ${count(months, "month")}` : `${count(months, "month")} ago`;
  const years = Math.floor(months / 12);
  return forward ? `in ${count(years, "year")}` : `${count(years, "year")} ago`;
}

export { formatDate, isoDate, type DateInput, type MonthStyle } from "../format.ts";
