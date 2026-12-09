import { scoreAsrs } from "./asrs";
import { domainScore } from "./metrics";
import type { AppRecord, Metrics, TaskId } from "./types";

/** Deterministic PRNG so demo data is stable. */
function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
}

export function makeDemoRecords(sessions = 8): AppRecord[] {
  const rand = rng(7);
  const u = (a: number, b: number) => a + (b - a) * rand();
  const day = 86400000, now = Date.now();
  const recs: AppRecord[] = [];
  const iso = (t: number) => new Date(t).toISOString();
  const answers = Array.from({ length: 18 }, () => [1, 2, 2, 3, 3, 4][Math.floor(rand() * 6)]);
  recs.push({ id: "demo-asrs", ts: iso(now - (sessions * 3 + 1) * day), kind: "asrs", demo: true, result: scoreAsrs(answers) });

  for (let s = 0; s < sessions; s++) {
    const t = now - (sessions - s) * 3 * day;
    const g = s / Math.max(sessions - 1, 1);
    const sleepH = Math.round(u(5.5, 7.8) * 10) / 10;
    const z = sleepH - 6.6; // better sleep nudges scores up (synthetic, so visitors can see the insight)
    recs.push({
      id: `demo-c${s}`, ts: iso(t), kind: "checkin", demo: true,
      values: {
        mood: Math.min(5, Math.round(u(2, 3.4) + g * 1.2)), energy: Math.min(5, Math.round(u(2, 3.5) + g)),
        focus: Math.min(5, Math.round(u(2, 3.2) + g * 1.3)), sleep: sleepH, note: "",
      },
    });
    const m: Record<TaskId, Metrics> = {
      cpt: { nTrials: 120, omissionRate: 0.22 - 0.1 * g + u(-0.03, 0.03), commissionRate: 0.12 - 0.05 * g + u(-0.02, 0.02),
        rtMean: Math.round(430 - 30 * g + u(-15, 15)), rtCv: 0.34 - 0.08 * g + u(-0.02, 0.02), dPrime: 2.2 + 0.9 * g + 0.6 * z + u(-0.2, 0.2), anticipatory: 1 },
      gonogo: { nTrials: 100, omissionRate: 0.06 + u(-0.02, 0.03), commissionRate: 0.34 - 0.14 * g - 0.05 * z + u(-0.04, 0.04),
        rtMean: Math.round(360 + u(-20, 20)), rtCv: 0.22, dPrime: 1.6 + 0.7 * g, anticipatory: 1 },
      stroop: { nTrials: 48, accuracy: 0.9 + 0.06 * g + u(-0.02, 0.02), rtCongruent: 620,
        rtIncongruent: Math.round(770 - 50 * g), interference: Math.round(150 - 50 * g - 25 * z + u(-20, 20)), errorsIncongruent: 2, errorsCongruent: 0 },
      span: { spanForward: Math.min(9, 5 + Math.round(g * 1.5) + Math.floor(u(0, 2))), spanBackward: Math.min(9, 4 + Math.round(g * 1.5) + Math.floor(u(0, 2))), totalCorrect: 9, nTrials: 14 },
      nback: { nTrials: 40, omissionRate: 0.3 - 0.12 * g, commissionRate: 0.12 - 0.04 * g, rtMean: 700, rtCv: 0.25, dPrime: 1.2 + 0.9 * g + 0.5 * z + u(-0.15, 0.15), anticipatory: 0 },
    };
    (Object.keys(m) as TaskId[]).forEach((task, k) => {
      const rounded: Metrics = Object.fromEntries(Object.entries(m[task]).map(([key, v]) => [key, v === null ? null : Math.round((v as number) * 1000) / 1000]));
      recs.push({ id: `demo-${s}-${task}`, ts: iso(t + (k + 1) * 60000), kind: "task", task, demo: true, metrics: rounded, score: domainScore(task, rounded) });
    });
  }
  return recs;
}
