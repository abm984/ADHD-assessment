"""Metrics for the in-browser cognitive trials.

The browser (frontend/app.js) records raw per-trial data; everything is turned
into metrics here so it can be unit tested and reused.

Reference ranges below are *illustrative* values from the general attention
literature, not clinical norms. They only drive the 0-100 "domain scores" used
for self-tracking over time.
"""
from __future__ import annotations

from statistics import NormalDist, mean, median, pstdev

MIN_VALID_RT = 150  # ms; faster responses are anticipatory guesses

TASKS = {
    "cpt": {"title": "Sustained Attention (CPT)", "domain": "Sustained attention"},
    "gonogo": {"title": "Go / No-Go", "domain": "Impulse control"},
    "stroop": {"title": "Stroop Colour-Word", "domain": "Cognitive control"},
    "span": {"title": "Digit Span", "domain": "Working memory"},
}


def _clip(x: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, x))


def d_prime(hits: int, n_targets: int, false_alarms: int, n_nontargets: int) -> float:
    """Signal-detection sensitivity with a log-linear correction (no infinities)."""
    if n_targets == 0 or n_nontargets == 0:
        return 0.0
    z = NormalDist().inv_cdf
    hr = (hits + 0.5) / (n_targets + 1)
    far = (false_alarms + 0.5) / (n_nontargets + 1)
    return z(hr) - z(far)


def summarize_signal_task(trials: list[dict]) -> dict:
    """CPT and Go/No-Go share a structure: respond to targets, withhold otherwise."""
    targets = [t for t in trials if t["is_target"]]
    nontargets = [t for t in trials if not t["is_target"]]
    hits = [t for t in targets if t["responded"]]
    fas = [t for t in nontargets if t["responded"]]
    valid = [t["rt"] for t in hits if t["rt"] is not None and t["rt"] >= MIN_VALID_RT]
    anticipatory = sum(1 for t in hits if t["rt"] is not None and t["rt"] < MIN_VALID_RT)
    rt_mean = mean(valid) if valid else None
    rt_sd = pstdev(valid) if len(valid) > 1 else None
    return {
        "n_trials": len(trials),
        "n_targets": len(targets),
        "hits": len(hits),
        "omissions": len(targets) - len(hits),
        "commissions": len(fas),
        "omission_rate": round((len(targets) - len(hits)) / len(targets), 3) if targets else 0.0,
        "commission_rate": round(len(fas) / len(nontargets), 3) if nontargets else 0.0,
        "anticipatory": anticipatory,
        "rt_mean": round(rt_mean) if rt_mean is not None else None,
        "rt_median": round(median(valid)) if valid else None,
        "rt_sd": round(rt_sd) if rt_sd is not None else None,
        "rt_cv": round(rt_sd / rt_mean, 3) if rt_sd is not None and rt_mean else None,
        "d_prime": round(d_prime(len(hits), len(targets), len(fas), len(nontargets)), 2),
        "extra_presses": sum(t.get("extra", 0) for t in trials),
    }


def summarize_stroop(trials: list[dict]) -> dict:
    def rts(cong: bool) -> list[float]:
        return [t["rt"] for t in trials
                if t["congruent"] == cong and t["correct"] and t["rt"] >= MIN_VALID_RT]

    c, i = rts(True), rts(False)
    cm = mean(c) if c else None
    im = mean(i) if i else None
    n_i = sum(1 for t in trials if not t["congruent"])
    n_c = sum(1 for t in trials if t["congruent"])
    return {
        "n_trials": len(trials),
        "accuracy": round(sum(t["correct"] for t in trials) / len(trials), 3) if trials else 0.0,
        "rt_congruent": round(cm) if cm is not None else None,
        "rt_incongruent": round(im) if im is not None else None,
        "interference_ms": round(im - cm) if cm is not None and im is not None else None,
        "errors_incongruent": n_i - sum(t["correct"] for t in trials if not t["congruent"]),
        "errors_congruent": n_c - sum(t["correct"] for t in trials if t["congruent"]),
    }


def summarize_span(trials: list[dict]) -> dict:
    def best(direction: str) -> int:
        lengths = [t["length"] for t in trials if t["direction"] == direction and t["correct"]]
        return max(lengths) if lengths else 0

    return {
        "span_forward": best("forward"),
        "span_backward": best("backward"),
        "total_correct": sum(t["correct"] for t in trials),
        "n_trials": len(trials),
    }


def summarize(task: str, trials: list[dict]) -> dict:
    if task in ("cpt", "gonogo"):
        return summarize_signal_task(trials)
    if task == "stroop":
        return summarize_stroop(trials)
    if task == "span":
        return summarize_span(trials)
    raise ValueError(f"unknown task: {task}")


def domain_score(task: str, m: dict) -> int:
    """Map metrics to a 0-100 score (higher = better) with transparent rules."""
    if task == "cpt":
        sens = _clip(m["d_prime"] / 4.0 * 100)                 # d' 0..4
        cv = m["rt_cv"] if m["rt_cv"] is not None else 0.5
        steady = _clip((0.5 - cv) / 0.35 * 100)                # CV 0.15 best .. 0.5 worst
        return round(0.6 * sens + 0.4 * steady)
    if task == "gonogo":
        inhibit = _clip((1 - m["commission_rate"] / 0.5) * 100)  # 0%..50% commissions
        speed_ok = _clip((1 - m["omission_rate"] / 0.3) * 100)
        return round(0.8 * inhibit + 0.2 * speed_ok)
    if task == "stroop":
        interf = m["interference_ms"] if m["interference_ms"] is not None else 300
        cost = _clip((1 - max(interf, 0) / 300) * 100)         # 0..300 ms cost
        return round(0.6 * cost + 0.4 * m["accuracy"] * 100)
    if task == "span":
        best = (m["span_forward"] + m["span_backward"]) / 2
        return round(_clip((best - 2) / 6 * 100))              # span 2..8
    raise ValueError(f"unknown task: {task}")


def interpret(task: str, m: dict, score: int) -> list[str]:
    """Plain-language observations for the results card."""
    notes: list[str] = []
    if task in ("cpt", "gonogo"):
        if m["omission_rate"] > 0.2:
            notes.append("You missed a fair number of targets (lapses of attention).")
        if m["commission_rate"] > 0.3:
            notes.append("You often responded when you should have held back (impulsive responses).")
        if m["rt_cv"] is not None and m["rt_cv"] > 0.3:
            notes.append("Your reaction times varied a lot, which is a common marker of fluctuating attention.")
        if m["anticipatory"] >= 3:
            notes.append("Several responses were too fast to be reactions (anticipatory guesses).")
    elif task == "stroop":
        if m["interference_ms"] is not None:
            notes.append(f"Naming incongruent colours cost you {m['interference_ms']} ms on average.")
        if m["accuracy"] < 0.9:
            notes.append("Accuracy dropped under conflict, so slow down on the hard items.")
    elif task == "span":
        notes.append(f"Forward span {m['span_forward']}, backward span {m['span_backward']}.")
    if not notes:
        notes.append("Nothing unusual stands out in this run.")
    return notes
