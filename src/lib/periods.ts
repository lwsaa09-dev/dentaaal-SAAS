import type { Lang } from "./types";

export type Period = "day" | "week" | "month" | "year";

export function normalizePeriod(value: string | null, fallback: Period = "month"): Period {
  if (value === "day" || value === "week" || value === "month" || value === "year") return value;
  return fallback;
}

const SHORT_FR = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

const SHORT_AR = [
  "جانفي",
  "فيفري",
  "مارس",
  "أفريل",
  "ماي",
  "جوان",
  "جويلية",
  "أوت",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export function shortMonth(monthIndex: number, lang: Lang): string {
  const safe = ((monthIndex % 12) + 12) % 12;
  return lang === "ar" ? SHORT_AR[safe] : SHORT_FR[safe];
}

function pad(value: number): string {
  return `${value}`.padStart(2, "0");
}

export function toIsoDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function startOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (copy.getDay() + 6) % 7; // Monday = 0
  copy.setDate(copy.getDate() - day);
  return copy;
}

export type Bucket = { key: string; label: string };

export function buildBuckets(period: Period, lang: Lang): Bucket[] {
  const now = new Date();
  const buckets: Bucket[] = [];

  if (period === "day") {
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      buckets.push({
        key: toIsoDay(date),
        label: `${date.getDate()} ${shortMonth(date.getMonth(), lang)}`,
      });
    }
    return buckets;
  }

  if (period === "week") {
    const base = startOfWeek(now);
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i * 7);
      buckets.push({
        key: toIsoDay(date),
        label: `${date.getDate()} ${shortMonth(date.getMonth(), lang)}`,
      });
    }
    return buckets;
  }

  if (period === "month") {
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        key: `${date.getFullYear()}-${pad(date.getMonth() + 1)}`,
        label: shortMonth(date.getMonth(), lang),
      });
    }
    return buckets;
  }

  for (let i = 4; i >= 0; i -= 1) {
    const year = now.getFullYear() - i;
    buckets.push({ key: `${year}`, label: `${year}` });
  }
  return buckets;
}

export function bucketKey(dateISO: string, period: Period): string {
  const value = dateISO.slice(0, 10);
  if (period === "day") return value;
  if (period === "month") return value.slice(0, 7);
  if (period === "year") return value.slice(0, 4);
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return toIsoDay(startOfWeek(parsed));
}

export function seriesFrom(
  rows: { date: string; amount: number }[],
  period: Period,
  lang: Lang,
): { label: string; value: number }[] {
  const buckets = buildBuckets(period, lang);
  const index = new Map(buckets.map((bucket, i) => [bucket.key, i]));
  const totals = new Array<number>(buckets.length).fill(0);

  for (const row of rows) {
    const key = bucketKey(row.date, period);
    const position = index.get(key);
    if (position !== undefined) totals[position] += row.amount;
  }

  return buckets.map((bucket, i) => ({ label: bucket.label, value: totals[i] }));
}

export function periodStart(period: Period): string {
  const now = new Date();
  if (period === "day") return toIsoDay(now);
  if (period === "week") return toIsoDay(startOfWeek(now));
  if (period === "month") {
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  }
  return `${now.getFullYear()}-01-01`;
}
