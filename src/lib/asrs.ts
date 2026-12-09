/**
 * WHO Adult ADHD Self-Report Scale (ASRS) v1.1. Part A (items 1-6) is the validated screener.
 * This module only scores answers. It never diagnoses.
 */
import type { AsrsResult } from "./types";

export const ASRS_OPTIONS = ["Never", "Rarely", "Sometimes", "Often", "Very often"] as const;

export const ASRS_QUESTIONS: string[] = [
  "How often do you have trouble wrapping up the final details of a project, once the challenging parts have been done?",
  "How often do you have difficulty getting things in order when you have to do a task that requires organization?",
  "How often do you have problems remembering appointments or obligations?",
  "When you have a task that requires a lot of thought, how often do you avoid or delay getting started?",
  "How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?",
  "How often do you feel overly active and compelled to do things, as if you were driven by a motor?",
  "How often do you make careless mistakes when you have to work on a boring or difficult project?",
  "How often do you have difficulty keeping your attention when you are doing boring or repetitive work?",
  "How often do you have difficulty concentrating on what people say to you, even when they are speaking to you directly?",
  "How often do you misplace or have difficulty finding things at home or at work?",
  "How often are you distracted by activity or noise around you?",
  "How often do you leave your seat in meetings or other situations in which you are expected to remain seated?",
  "How often do you feel restless or fidgety?",
  "How often do you have difficulty unwinding and relaxing when you have time to yourself?",
  "How often do you find yourself talking too much when you are in social situations?",
  "When you're in a conversation, how often do you find yourself finishing the sentences of the people you are talking to, before they can finish them themselves?",
  "How often do you have difficulty waiting your turn in situations when turn taking is required?",
  "How often do you interrupt others when they are busy?",
];

// zero-based item index -> minimum answer (0-4) that counts as flagged
const PART_A_THRESHOLD = [2, 2, 2, 3, 3, 3]; // Sometimes for items 1-3, Often for items 4-6
const INATTENTION = [0, 1, 2, 3, 6, 7, 8, 9, 10];
const HYPERACTIVE = [4, 5, 11, 12, 13, 14, 15, 16, 17];
const sum = (a: number[], idx: number[]) => idx.reduce((s, i) => s + a[i], 0);

export function scoreAsrs(answers: number[]): AsrsResult {
  if (answers.length !== ASRS_QUESTIONS.length) {
    throw new Error(`expected ${ASRS_QUESTIONS.length} answers, got ${answers.length}`);
  }
  if (answers.some((a) => !Number.isInteger(a) || a < 0 || a > 4)) {
    throw new Error("answers must be integers 0-4");
  }
  const partAPositive = PART_A_THRESHOLD.filter((t, i) => answers[i] >= t).length;
  const inattention = sum(answers, INATTENTION);
  const hyperactivity = sum(answers, HYPERACTIVE);
  return {
    answers: [...answers],
    partAPositive,
    screenPositive: partAPositive >= 4,
    total: inattention + hyperactivity,
    inattention,
    hyperactivity,
    inattentionPct: Math.round((100 * inattention) / 36),
    hyperactivityPct: Math.round((100 * hyperactivity) / 36),
  };
}

export function asrsMessage(r: AsrsResult): string {
  return r.screenPositive
    ? `${r.partAPositive} of 6 Part A answers fall in the range the ASRS screener flags (4 or more is a positive screen). ` +
        "Your experiences are worth discussing with a qualified clinician. This is not a diagnosis."
    : `${r.partAPositive} of 6 Part A answers fall in the flagged range (4 or more is a positive screen), so this screen is negative. ` +
        "If daily life is still affected, a clinician can help regardless of this score.";
}
