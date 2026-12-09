import type { AsrsResult, CheckinRecord, TaskId } from "./types";

const STRATEGIES: Record<TaskId, [string, string]> = {
  cpt: ["Attention lapses", "Work in 20-25 minute focus blocks with a 5 minute break. Silence notifications and keep one task visible."],
  gonogo: ["Acting before thinking", "Take a one-breath pause before replying or buying. Keep a 'parking list' for impulsive ideas and revisit them later."],
  stroop: ["Handling conflict", "When tasks compete, say aloud which one you are doing and put the others out of sight."],
  span: ["Holding things in mind", "Offload memory: write it down at once, use calendar reminders, keep things you need by the door."],
  nback: ["Mental updating", "Use checklists for multi-step jobs so you do not have to track the current step in your head."],
};

export function recommendations(
  scores: Partial<Record<TaskId, number>>, asrs: AsrsResult | null, checkins: CheckinRecord[],
): string[] {
  const tips: string[] = [];
  Object.entries(scores)
    .sort((a, b) => (a[1] as number) - (b[1] as number))
    .slice(0, 2)
    .forEach(([t, s]) => {
      if ((s as number) < 70) tips.push(`${STRATEGIES[t as TaskId][0]}: ${STRATEGIES[t as TaskId][1]}`);
    });
  if (asrs && asrs.hyperactivityPct >= 55) tips.push("Restlessness: build movement into your day. Walk during calls, stand to work, or use a quiet fidget object.");
  if (asrs && asrs.inattentionPct >= 55) tips.push("Organisation: keep a single capture list and break big tasks into a first 5-minute step.");
  const last = checkins[checkins.length - 1]?.values;
  if (last && last.sleep < 6.5) tips.push("Sleep: you logged under 6.5 hours. Short sleep hurts attention more than most habits. Protect a steady bedtime first.");
  if (last && last.mood <= 2) tips.push("Mood: your last check-in was low. Try the breathing or grounding exercise, and talk to someone you trust.");
  return tips.length ? tips : ["Nothing needs attention right now. Keep logging check-ins to see trends."];
}
