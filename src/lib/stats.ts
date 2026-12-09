/** Small statistics helpers: run-to-run variability, streaks and the sleep→focus link. */
import type { CheckinRecord, TaskRecord } from "./types";

export const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

export interface Variability { n: number; mean: number; sd: number; min: number; max: number }

/** Sample SD of repeated scores: how much a score moves between runs by chance alone. */
export function variability(scores: number[]): Variability | null {
  if (scores.length === 0) return null;
  const m = mean(scores);
  const sd = scores.length > 1 ? Math.sqrt(scores.reduce((s, x) => s + (x - m) ** 2, 0) / (scores.length - 1)) : 0;
  return { n: scores.length, mean: m, sd, min: Math.min(...scores), max: Math.max(...scores) };
}

export function pearson(x: number[], y: number[]): number | null {
  if (x.length !== y.length || x.length < 3) return null;
  const mx = mean(x), my = mean(y);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy);
}

/** Local calendar day, yyyy-mm-dd. */
export function dayKey(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const shiftDay = (key: string, delta: number) => {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + delta));
};

/** Current streak counts back from today (or yesterday, so an unfinished day doesn't break it). */
export function streak(days: string[], today: Date = new Date()): { current: number; best: number } {
  const set = new Set(days);
  let best = 0;
  for (const d of set) {
    if (set.has(shiftDay(d, -1))) continue; // only start counting at the beginning of a run
    let len = 1;
    while (set.has(shiftDay(d, len))) len++;
    best = Math.max(best, len);
  }
  let cursor = dayKey(today);
  if (!set.has(cursor)) cursor = shiftDay(cursor, -1);
  let current = 0;
  while (set.has(cursor)) { current++; cursor = shiftDay(cursor, -1); }
  return { current, best };
}

export const MIN_PAIRS = 6;

/** Correlation between hours slept (check-in) and the mean trial score on the same day. */
export function sleepFocusLink(checkins: CheckinRecord[], tasks: TaskRecord[]): { r: number; n: number } | null {
  const sleep = new Map<string, number>();
  checkins.forEach((c) => sleep.set(dayKey(c.ts), c.values.sleep)); // later check-in of the day wins
  const scores = new Map<string, number[]>();
  tasks.forEach((t) => scores.set(dayKey(t.ts), [...(scores.get(dayKey(t.ts)) ?? []), t.score]));
  const xs: number[] = [], ys: number[] = [];
  sleep.forEach((h, day) => {
    const s = scores.get(day);
    if (s) { xs.push(h); ys.push(mean(s)); }
  });
  if (xs.length < MIN_PAIRS) return null;
  const r = pearson(xs, ys);
  return r === null ? null : { r, n: xs.length };
}

export function sleepFocusMessage(link: { r: number; n: number } | null): string | null {
  if (!link || Math.abs(link.r) < 0.4) return null;
  const dir = link.r > 0 ? "higher" : "lower";
  return `Pattern in your data (${link.n} days): your trial scores tend to be ${dir} on days after more sleep (r = ${link.r.toFixed(2)}). ` +
    "This is an association from a small sample, not proof of cause.";
}
