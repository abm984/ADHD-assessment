"""Turn results into practical, non-clinical suggestions."""
from __future__ import annotations

STRATEGIES = {
    "cpt": ("Attention lapses",
            "Work in 20-25 minute focus blocks with a 5 minute break (Pomodoro). Silence notifications and keep one task visible."),
    "gonogo": ("Acting before thinking",
               "Use a one-breath pause before replying or buying. Write impulsive ideas on a 'parking list' and revisit them later."),
    "stroop": ("Under conflict",
               "When tasks compete, name the one you are doing out loud and put the rest out of sight."),
    "span": ("Holding things in mind",
             "Offload memory: write it down at once, use calendar reminders, and keep items you need by the door."),
}


def weakest_domains(task_scores: dict[str, int], n: int = 2) -> list[str]:
    return [t for t, _ in sorted(task_scores.items(), key=lambda kv: kv[1])[:n]]


def recommendations(task_scores: dict[str, int], asrs: dict | None, checkins: list[dict]) -> list[str]:
    tips: list[str] = []
    for t in weakest_domains(task_scores):
        if task_scores[t] < 70:
            label, tip = STRATEGIES[t]
            tips.append(f"**{label}:** {tip}")
    if asrs and asrs["hyperactivity_pct"] >= 55:
        tips.append("**Restlessness:** build movement into your day: walk during calls, stand to work, "
                    "or fidget with a quiet object.")
    if asrs and asrs["inattention_pct"] >= 55:
        tips.append("**Organisation:** keep a single capture list, and break big tasks into a first 5-minute step.")
    if checkins:
        last = checkins[-1]["values"]
        if last.get("sleep_hours", 8) < 6.5:
            tips.append("**Sleep:** you logged under 6.5 hours. Short sleep worsens attention more than most habits; "
                        "protect a consistent bedtime first.")
        if last.get("mood", 5) <= 2:
            tips.append("**Mood:** your last check-in was low. Try the grounding exercise and talk to someone you trust.")
    if not tips:
        tips.append("Nothing needs attention right now. Keep logging check-ins to see trends.")
    return tips
