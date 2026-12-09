import { describe, expect, it } from "vitest";
import { dayKey, pearson, sleepFocusLink, sleepFocusMessage, streak, variability } from "./stats";
import type { CheckinRecord, TaskRecord } from "./types";

const at = (day: number, h = 12) => new Date(2026, 0, day, h).toISOString();
const checkin = (day: number, sleep: number): CheckinRecord =>
  ({ id: `c${day}`, ts: at(day), kind: "checkin", values: { mood: 3, energy: 3, focus: 3, sleep, note: "" } });
const task = (day: number, score: number): TaskRecord =>
  ({ id: `t${day}`, ts: at(day, 13), kind: "task", task: "cpt", score, metrics: {} });

describe("variability", () => {
  it("returns null when empty and sd 0 for one run", () => {
    expect(variability([])).toBeNull();
    expect(variability([50])).toMatchObject({ n: 1, sd: 0, mean: 50 });
  });
  it("uses the sample standard deviation", () => {
    const v = variability([40, 50, 60])!;
    expect(v.mean).toBe(50);
    expect(v.sd).toBeCloseTo(10, 6);
    expect([v.min, v.max]).toEqual([40, 60]);
  });
});

describe("pearson", () => {
  it("detects perfect relationships and guards degenerate input", () => {
    expect(pearson([1, 2, 3, 4], [2, 4, 6, 8])).toBeCloseTo(1, 9);
    expect(pearson([1, 2, 3, 4], [8, 6, 4, 2])).toBeCloseTo(-1, 9);
    expect(pearson([1, 1, 1], [1, 2, 3])).toBeNull();
    expect(pearson([1, 2], [1, 2])).toBeNull();
  });
});

describe("streak", () => {
  const today = new Date(2026, 0, 10, 9);
  it("counts consecutive days ending today", () => {
    expect(streak([dayKey(at(10)), dayKey(at(9)), dayKey(at(8))], today).current).toBe(3);
  });
  it("keeps the streak alive if today is not done yet", () => {
    expect(streak([dayKey(at(9)), dayKey(at(8))], today).current).toBe(2);
  });
  it("breaks after a gap and tracks the best run", () => {
    const r = streak([dayKey(at(10)), dayKey(at(6)), dayKey(at(5)), dayKey(at(4)), dayKey(at(3))], today);
    expect(r).toEqual({ current: 1, best: 4 });
  });
  it("is zero when the last activity was two or more days ago", () => {
    expect(streak([dayKey(at(7))], today).current).toBe(0);
    expect(streak([], today)).toEqual({ current: 0, best: 0 });
  });
  it("handles month boundaries", () => {
    const t = new Date(2026, 1, 1);
    expect(streak(["2026-01-31", "2026-02-01"], t).current).toBe(2);
  });
});

describe("sleep → focus link", () => {
  const days = [1, 2, 3, 4, 5, 6, 7, 8];
  it("finds a positive link when more sleep goes with higher scores", () => {
    const link = sleepFocusLink(days.map((d) => checkin(d, 5 + d * 0.4)), days.map((d) => task(d, 40 + d * 5)))!;
    expect(link.n).toBe(8);
    expect(link.r).toBeGreaterThan(0.95);
    expect(sleepFocusMessage(link)).toContain("higher");
  });
  it("needs enough paired days and a meaningful correlation", () => {
    expect(sleepFocusLink(days.slice(0, 4).map((d) => checkin(d, 6)), days.slice(0, 4).map((d) => task(d, 50)))).toBeNull();
    expect(sleepFocusMessage(null)).toBeNull();
    expect(sleepFocusMessage({ r: 0.1, n: 10 })).toBeNull();
  });
});

describe("demo data", () => {
  it("contains a detectable sleep → score link so the insight is visible", async () => {
    const { makeDemoRecords } = await import("./demo");
    const recs = makeDemoRecords();
    const link = sleepFocusLink(recs.filter((r): r is CheckinRecord => r.kind === "checkin"), recs.filter((r): r is TaskRecord => r.kind === "task"));
    expect(link).not.toBeNull();
    expect(link!.r).toBeGreaterThan(0.4);
  });
});
