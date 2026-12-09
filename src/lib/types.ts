export type TaskId = "cpt" | "gonogo" | "stroop" | "span" | "nback";

export interface SignalTrial {
  i: number;
  stim: string;
  isTarget: boolean;
  responded: boolean;
  rt: number | null;
  extra: number;
}
export interface StroopTrial {
  i: number;
  congruent: boolean;
  correct: boolean;
  rt: number;
}
export interface SpanTrial {
  direction: "forward" | "backward";
  length: number;
  correct: boolean;
}
export type AnyTrials = SignalTrial[] | StroopTrial[] | SpanTrial[];

export type Metrics = Record<string, number | null>;

export interface BaseRecord {
  id: string;
  ts: string; // ISO
  demo?: boolean;
  /** created by the Daily 5-minute check (drives the streak) */
  daily?: boolean;
}
export interface TaskRecord extends BaseRecord {
  kind: "task";
  task: TaskId;
  score: number;
  metrics: Metrics;
  /** per-trial reaction times (ms), in order, for the run chart */
  series?: (number | null)[];
}
export interface AsrsResult {
  answers: number[];
  partAPositive: number;
  screenPositive: boolean;
  total: number;
  inattention: number;
  hyperactivity: number;
  inattentionPct: number;
  hyperactivityPct: number;
}
export interface AsrsRecord extends BaseRecord {
  kind: "asrs";
  result: AsrsResult;
}
export interface Checkin {
  mood: number;
  energy: number;
  focus: number;
  sleep: number;
  note: string;
}
export interface CheckinRecord extends BaseRecord {
  kind: "checkin";
  values: Checkin;
}
export type AppRecord = TaskRecord | AsrsRecord | CheckinRecord;
