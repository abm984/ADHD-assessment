/**
 * Metrics for the cognitive trials. Reference ranges are ILLUSTRATIVE (general attention
 * literature), not clinical norms. They drive 0-100 domain scores for self-tracking only.
 */
import type { Metrics, SignalTrial, SpanTrial, StroopTrial, TaskId } from "./types";

export const MIN_VALID_RT = 150; // ms; faster = anticipatory guess

export const TASKS: Record<TaskId, { title: string; domain: string; icon: string; minutes: number; blurb: string }> = {
  cpt: { title: "Sustained Attention", domain: "Sustained attention", icon: "🎯", minutes: 3,
    blurb: "Spot the letter X in a fast stream. Reveals lapses and how steady your focus is." },
  gonogo: { title: "Go / No-Go", domain: "Impulse control", icon: "🚦", minutes: 2,
    blurb: "Tap for green, hold back for red. Measures how well you stop an automatic response." },
  stroop: { title: "Stroop Colour-Word", domain: "Cognitive control", icon: "🎨", minutes: 2,
    blurb: "Name the ink colour, ignore the word. Measures conflict handling." },
  span: { title: "Digit Span", domain: "Memory span", icon: "🔢", minutes: 3,
    blurb: "Hold digit sequences in mind, forwards and backwards." },
  nback: { title: "2-Back", domain: "Working memory", icon: "🧩", minutes: 2,
    blurb: "Does this letter match the one from two steps ago? Keeps your mind updating." },
};
export const TASK_ORDER: TaskId[] = ["cpt", "gonogo", "stroop", "span", "nback"];

const clip = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(mean(a.map((x) => (x - m) ** 2)));
};
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

/** Inverse standard-normal CDF (Acklam's approximation, |err| < 1.2e-9). */
export function normInv(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - lo) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** Signal-detection sensitivity with log-linear correction (never infinite). */
export function dPrime(hits: number, nTargets: number, fas: number, nNon: number): number {
  if (nTargets === 0 || nNon === 0) return 0;
  return normInv((hits + 0.5) / (nTargets + 1)) - normInv((fas + 0.5) / (nNon + 1));
}

const r1 = (x: number) => Math.round(x * 1000) / 1000;

export function summarizeSignal(trials: SignalTrial[]): Metrics {
  const targets = trials.filter((t) => t.isTarget);
  const non = trials.filter((t) => !t.isTarget);
  const hits = targets.filter((t) => t.responded);
  const fas = non.filter((t) => t.responded);
  const valid = hits.map((t) => t.rt).filter((x): x is number => x !== null && x >= MIN_VALID_RT);
  const rtMean = valid.length ? mean(valid) : null;
  const rtSd = valid.length > 1 ? sd(valid) : null;
  return {
    nTrials: trials.length,
    nTargets: targets.length,
    hits: hits.length,
    omissions: targets.length - hits.length,
    commissions: fas.length,
    omissionRate: targets.length ? r1((targets.length - hits.length) / targets.length) : 0,
    commissionRate: non.length ? r1(fas.length / non.length) : 0,
    anticipatory: hits.filter((t) => t.rt !== null && t.rt < MIN_VALID_RT).length,
    rtMean: rtMean === null ? null : Math.round(rtMean),
    rtMedian: valid.length ? Math.round(median(valid)) : null,
    rtSd: rtSd === null ? null : Math.round(rtSd),
    rtCv: rtSd !== null && rtMean ? r1(rtSd / rtMean) : null,
    dPrime: Math.round(dPrime(hits.length, targets.length, fas.length, non.length) * 100) / 100,
  };
}

export function summarizeStroop(trials: StroopTrial[]): Metrics {
  const rts = (cong: boolean) => trials.filter((t) => t.congruent === cong && t.correct && t.rt >= MIN_VALID_RT).map((t) => t.rt);
  const c = rts(true), i = rts(false);
  const cm = c.length ? mean(c) : null, im = i.length ? mean(i) : null;
  const wrong = (cong: boolean) => trials.filter((t) => t.congruent === cong && !t.correct).length;
  return {
    nTrials: trials.length,
    accuracy: trials.length ? r1(trials.filter((t) => t.correct).length / trials.length) : 0,
    rtCongruent: cm === null ? null : Math.round(cm),
    rtIncongruent: im === null ? null : Math.round(im),
    interference: cm !== null && im !== null ? Math.round(im - cm) : null,
    errorsIncongruent: wrong(false),
    errorsCongruent: wrong(true),
  };
}

export function summarizeSpan(trials: SpanTrial[]): Metrics {
  const best = (dir: SpanTrial["direction"]) =>
    Math.max(0, ...trials.filter((t) => t.direction === dir && t.correct).map((t) => t.length));
  return {
    spanForward: best("forward"),
    spanBackward: best("backward"),
    totalCorrect: trials.filter((t) => t.correct).length,
    nTrials: trials.length,
  };
}

export function domainScore(task: TaskId, m: Metrics): number {
  const g = (k: string, dflt: number) => (m[k] ?? dflt);
  switch (task) {
    case "cpt": {
      const sens = clip((g("dPrime", 0) / 4) * 100);
      const steady = clip(((0.5 - g("rtCv", 0.5)) / 0.35) * 100);
      return Math.round(0.6 * sens + 0.4 * steady);
    }
    case "gonogo": {
      const inhibit = clip((1 - g("commissionRate", 1) / 0.5) * 100);
      const engaged = clip((1 - g("omissionRate", 1) / 0.3) * 100);
      return Math.round(0.8 * inhibit + 0.2 * engaged);
    }
    case "stroop": {
      const cost = clip((1 - Math.max(g("interference", 300), 0) / 300) * 100);
      return Math.round(0.6 * cost + 0.4 * g("accuracy", 0) * 100);
    }
    case "span":
      return Math.round(clip(((g("spanForward", 0) + g("spanBackward", 0)) / 2 - 2) / 6 * 100));
    case "nback": {
      const sens = clip((g("dPrime", 0) / 3) * 100);
      const calm = clip((1 - g("commissionRate", 1) / 0.3) * 100);
      return Math.round(0.7 * sens + 0.3 * calm);
    }
  }
}

export function interpret(task: TaskId, m: Metrics): string[] {
  const notes: string[] = [];
  if (task === "cpt" || task === "gonogo" || task === "nback") {
    if ((m.omissionRate ?? 0) > 0.2) notes.push("You missed a fair number of targets, which points to lapses of attention.");
    if ((m.commissionRate ?? 0) > 0.3) notes.push("You often responded when you should have held back (impulsive responses).");
    if ((m.rtCv ?? 0) > 0.3) notes.push("Your reaction times varied a lot, a common marker of fluctuating attention.");
    if ((m.anticipatory ?? 0) >= 3) notes.push("Several responses were too fast to be real reactions (anticipatory guesses).");
  } else if (task === "stroop") {
    if (m.interference !== null) notes.push(`Naming incongruent colours cost you ${m.interference} ms on average.`);
    if ((m.accuracy ?? 1) < 0.9) notes.push("Accuracy dropped under conflict, so slow down on the hard items.");
  } else {
    notes.push(`Forward span ${m.spanForward}, backward span ${m.spanBackward}.`);
  }
  return notes.length ? notes : ["Nothing unusual stands out in this run."];
}

export function summarize(task: TaskId, trials: unknown[]): Metrics {
  if (task === "stroop") return summarizeStroop(trials as StroopTrial[]);
  if (task === "span") return summarizeSpan(trials as SpanTrial[]);
  return summarizeSignal(trials as SignalTrial[]);
}
