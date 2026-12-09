import { describe, expect, it } from "vitest";
import { ASRS_QUESTIONS, scoreAsrs } from "./asrs";
import { makeDemoRecords } from "./demo";
import { dPrime, domainScore, normInv, summarize, summarizeSignal, summarizeSpan, summarizeStroop } from "./metrics";
import { recommendations } from "./insights";
import { parseImport } from "./store";
import type { SignalTrial } from "./types";

const sig = (isTarget: boolean, responded: boolean, rt: number | null = null): SignalTrial =>
  ({ i: 0, stim: "", isTarget, responded, rt, extra: 0 });

describe("ASRS", () => {
  it("has 18 questions", () => expect(ASRS_QUESTIONS).toHaveLength(18));
  it("all-never is negative", () => {
    const r = scoreAsrs(Array(18).fill(0));
    expect(r.total).toBe(0);
    expect(r.screenPositive).toBe(false);
  });
  it("uses different Part A thresholds for items 1-3 vs 4-6", () => {
    expect(scoreAsrs([2, 2, 2, 2, 2, 2, ...Array(12).fill(0)]).partAPositive).toBe(3);
    const r = scoreAsrs([2, 2, 2, 3, 3, 3, ...Array(12).fill(0)]);
    expect(r.partAPositive).toBe(6);
    expect(r.screenPositive).toBe(true);
  });
  it("4 flagged items is the positive cut-off", () => {
    expect(scoreAsrs([2, 2, 2, 3, ...Array(14).fill(0)]).screenPositive).toBe(true);
    expect(scoreAsrs([2, 2, 2, 2, ...Array(14).fill(0)]).screenPositive).toBe(false);
  });
  it("subscales add up to the total", () => {
    const r = scoreAsrs(Array(18).fill(4));
    expect([r.inattention, r.hyperactivity, r.total]).toEqual([36, 36, 72]);
  });
  it("rejects invalid input", () => {
    expect(() => scoreAsrs(Array(17).fill(0))).toThrow();
    expect(() => scoreAsrs([5, ...Array(17).fill(0)])).toThrow();
  });
});

describe("signal metrics", () => {
  it("normInv matches known values", () => {
    expect(normInv(0.5)).toBeCloseTo(0, 6);
    expect(normInv(0.975)).toBeCloseTo(1.959964, 4);
    expect(normInv(0.01)).toBeCloseTo(-2.326348, 4);
  });
  it("d' is finite at extremes", () => {
    expect(Math.abs(dPrime(10, 10, 0, 40))).toBeLessThan(10);
    expect(dPrime(0, 10, 40, 40)).toBeLessThan(0);
    expect(dPrime(0, 0, 0, 0)).toBe(0);
  });
  it("perfect run scores well", () => {
    const m = summarizeSignal([...Array(10).fill(0).map((_, i) => sig(true, true, 400 + i)), ...Array(40).fill(0).map(() => sig(false, false))]);
    expect(m.omissions).toBe(0);
    expect(m.commissions).toBe(0);
    expect(domainScore("cpt", m)).toBeGreaterThan(70);
  });
  it("counts errors and excludes anticipatory responses from RT", () => {
    const m = summarizeSignal([sig(true, true, 100), sig(true, true, 500), sig(true, false), sig(false, true, 300), sig(false, false)]);
    expect([m.omissions, m.commissions, m.anticipatory, m.rtMean]).toEqual([1, 1, 1, 500]);
  });
  it("scores stay within 0-100 for a terrible run", () => {
    const m = summarizeSignal([...Array(10).fill(0).map(() => sig(true, false)), ...Array(40).fill(0).map(() => sig(false, true, 200))]);
    for (const t of ["cpt", "gonogo", "nback"] as const) {
      const s = domainScore(t, m);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(100);
    }
  });
});

describe("stroop and span", () => {
  it("computes interference", () => {
    const t = [
      ...Array(10).fill(0).map((_, i) => ({ i, congruent: true, correct: true, rt: 600 })),
      ...Array(10).fill(0).map((_, i) => ({ i, congruent: false, correct: true, rt: 800 })),
      { i: 99, congruent: false, correct: false, rt: 2000 },
    ];
    const m = summarizeStroop(t);
    expect(m.interference).toBe(200);
    expect(m.errorsIncongruent).toBe(1);
    expect(domainScore("stroop", m)).toBeLessThanOrEqual(100);
  });
  it("takes the longest correct sequence per direction", () => {
    const m = summarizeSpan([
      { direction: "forward", length: 3, correct: true }, { direction: "forward", length: 4, correct: true },
      { direction: "forward", length: 5, correct: false }, { direction: "backward", length: 3, correct: true },
    ]);
    expect([m.spanForward, m.spanBackward, m.totalCorrect]).toEqual([4, 3, 3]);
    expect(summarize("span", [])).toMatchObject({ spanForward: 0 });
  });
});

describe("storage helpers", () => {
  it("demo data contains every record kind and round-trips through import", () => {
    const recs = makeDemoRecords();
    expect(new Set(recs.map((r) => r.kind))).toEqual(new Set(["asrs", "task", "checkin"]));
    expect(parseImport(JSON.stringify(recs))).toHaveLength(recs.length);
  });
  it("rejects bad imports", () => {
    for (const bad of ["{}", "[1]", JSON.stringify([{ id: "x", ts: "t", kind: "evil" }])]) expect(() => parseImport(bad)).toThrow();
  });
  it("always returns at least one recommendation", () => {
    expect(recommendations({}, null, []).length).toBeGreaterThan(0);
    expect(recommendations({ cpt: 30, gonogo: 90 }, null, []).join(" ")).toContain("Attention lapses");
  });
});
