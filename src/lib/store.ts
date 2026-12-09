/** localStorage-backed record store. Data never leaves the browser. */
import { useSyncExternalStore } from "react";
import type { AppRecord, AsrsRecord, CheckinRecord, TaskId, TaskRecord } from "./types";

const KEY = "focusflow.records.v1";
const listeners = new Set<() => void>();
let cache: AppRecord[] | null = null;
let raw = "";

function read(): AppRecord[] {
  const s = localStorage.getItem(KEY) ?? "[]";
  if (cache && s === raw) return cache;
  raw = s;
  try { cache = JSON.parse(s) as AppRecord[]; } catch { cache = []; }
  return cache;
}
function write(records: AppRecord[]) {
  raw = JSON.stringify(records);
  cache = records;
  localStorage.setItem(KEY, raw);
  listeners.forEach((l) => l());
}

export const newId = () => Math.random().toString(36).slice(2, 10);
export const nowIso = () => new Date().toISOString();

export const store = {
  all: read,
  add(r: AppRecord) { write([...read(), r]); },
  replace(records: AppRecord[]) { write(records); },
  clear() { write([]); },
  exportJson: () => JSON.stringify(read(), null, 2),
};

export function useRecords(): AppRecord[] {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); window.addEventListener("storage", cb); return () => { listeners.delete(cb); window.removeEventListener("storage", cb); }; },
    read,
  );
}

export const tasksOf = (rs: AppRecord[], task?: TaskId) =>
  rs.filter((r): r is TaskRecord => r.kind === "task" && (!task || r.task === task)).sort((a, b) => a.ts.localeCompare(b.ts));
export const latestAsrs = (rs: AppRecord[]) =>
  rs.filter((r): r is AsrsRecord => r.kind === "asrs").sort((a, b) => a.ts.localeCompare(b.ts)).at(-1) ?? null;
export const checkinsOf = (rs: AppRecord[]) =>
  rs.filter((r): r is CheckinRecord => r.kind === "checkin").sort((a, b) => a.ts.localeCompare(b.ts));

export function parseImport(text: string): AppRecord[] {
  const data = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error("expected a list of records");
  for (const r of data) {
    if (!r || typeof r !== "object" || typeof r.id !== "string" || typeof r.ts !== "string"
      || !["task", "asrs", "checkin"].includes(r.kind)) throw new Error("file does not look like a FocusFlow export");
  }
  return data as AppRecord[];
}
