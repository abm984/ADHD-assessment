"""Synthetic demo data so visitors can explore the dashboard without testing."""
from __future__ import annotations

import random
from datetime import datetime, timedelta

from .scoring import score_asrs
from .storage import new_record
from .tasks import TASKS, domain_score


def make_demo_records(seed: int = 7, sessions: int = 8) -> list[dict]:
    rng = random.Random(seed)
    now = datetime.now()
    recs: list[dict] = []
    answers = [rng.choice([1, 2, 2, 3, 3, 4]) for _ in range(18)]
    r = new_record("asrs", result=score_asrs(answers))
    r["ts"] = (now - timedelta(days=sessions * 3 + 1)).isoformat(timespec="seconds")
    recs.append(r)

    for s in range(sessions):
        day = now - timedelta(days=(sessions - s) * 3)
        gain = s / max(sessions - 1, 1)  # gentle improvement over time
        mood = {"mood": min(5, round(rng.uniform(2, 3.4) + gain * 1.2)),
                "energy": min(5, round(rng.uniform(2, 3.5) + gain)),
                "focus": min(5, round(rng.uniform(2, 3.2) + gain * 1.3)),
                "sleep_hours": round(rng.uniform(5.5, 7.8), 1), "note": ""}
        c = new_record("checkin", values=mood)
        c["ts"] = day.isoformat(timespec="seconds")
        recs.append(c)

        metrics = {
            "cpt": {"n_trials": 120, "n_targets": 24, "hits": 0, "omissions": 0, "commissions": 0,
                    "omission_rate": round(0.22 - 0.1 * gain + rng.uniform(-.03, .03), 3),
                    "commission_rate": round(0.12 - 0.05 * gain + rng.uniform(-.02, .02), 3),
                    "anticipatory": rng.randint(0, 3), "rt_mean": round(430 - 30 * gain + rng.uniform(-15, 15)),
                    "rt_median": 420, "rt_sd": 120, "rt_cv": round(0.34 - 0.08 * gain + rng.uniform(-.02, .02), 3),
                    "d_prime": round(2.2 + 0.9 * gain + rng.uniform(-.2, .2), 2), "extra_presses": 0},
            "gonogo": {"n_trials": 100, "n_targets": 75, "hits": 0, "omissions": 0, "commissions": 0,
                       "omission_rate": round(0.06 + rng.uniform(-.02, .03), 3),
                       "commission_rate": round(0.34 - 0.14 * gain + rng.uniform(-.04, .04), 3),
                       "anticipatory": rng.randint(0, 4), "rt_mean": round(360 + rng.uniform(-20, 20)),
                       "rt_median": 350, "rt_sd": 80, "rt_cv": 0.22, "d_prime": round(1.6 + 0.7 * gain, 2),
                       "extra_presses": 0},
            "stroop": {"n_trials": 48, "accuracy": round(0.9 + 0.06 * gain + rng.uniform(-.02, .02), 3),
                       "rt_congruent": 620, "rt_incongruent": round(620 + 150 - 50 * gain + rng.uniform(-20, 20)),
                       "interference_ms": round(150 - 50 * gain + rng.uniform(-20, 20)),
                       "errors_incongruent": rng.randint(1, 4), "errors_congruent": rng.randint(0, 1)},
            "span": {"span_forward": min(9, 5 + round(gain * 1.5) + rng.randint(0, 1)),
                     "span_backward": min(9, 4 + round(gain * 1.5) + rng.randint(0, 1)),
                     "total_correct": rng.randint(7, 11), "n_trials": 14},
        }
        for task, m in metrics.items():
            rec = new_record("task", task=task, title=TASKS[task]["title"], metrics=m,
                             score=domain_score(task, m), demo=True)
            rec["ts"] = (day + timedelta(minutes=5)).isoformat(timespec="seconds")
            recs.append(rec)
    return recs
