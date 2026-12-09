"""Scoring for the self-report questionnaire (WHO ASRS v1.1).

The Adult ADHD Self-Report Scale (ASRS) v1.1 was developed by the World Health
Organization with Kessler et al. Part A (items 1-6) is the validated screener.
This module only *scores* answers; it never diagnoses.
"""
from __future__ import annotations

ASRS_OPTIONS = ["Never", "Rarely", "Sometimes", "Often", "Very often"]

ASRS_QUESTIONS = [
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
]

# Zero-based item indexes.
PART_A = range(0, 6)
_PART_A_THRESHOLD = {0: 2, 1: 2, 2: 2, 3: 3, 4: 3, 5: 3}  # Sometimes (2) / Often (3)
INATTENTION_ITEMS = [0, 1, 2, 3, 6, 7, 8, 9, 10]
HYPERACTIVE_ITEMS = [4, 5, 11, 12, 13, 14, 15, 16, 17]


def score_asrs(answers: list[int]) -> dict:
    """Score 18 answers coded 0 (Never) .. 4 (Very often)."""
    if len(answers) != len(ASRS_QUESTIONS):
        raise ValueError(f"expected {len(ASRS_QUESTIONS)} answers, got {len(answers)}")
    if any(a not in range(5) for a in answers):
        raise ValueError("answers must be integers 0-4")

    part_a_hits = sum(answers[i] >= t for i, t in _PART_A_THRESHOLD.items())
    inatt = sum(answers[i] for i in INATTENTION_ITEMS)
    hyper = sum(answers[i] for i in HYPERACTIVE_ITEMS)
    return {
        "part_a_positive_items": part_a_hits,
        "screen_positive": part_a_hits >= 4,
        "total": inatt + hyper,
        "total_max": 72,
        "inattention": inatt,
        "inattention_pct": round(100 * inatt / 36),
        "hyperactivity": hyper,
        "hyperactivity_pct": round(100 * hyper / 36),
        "answers": list(answers),
    }


def asrs_message(result: dict) -> str:
    if result["screen_positive"]:
        return (
            f"{result['part_a_positive_items']} of 6 Part A answers fall in the range that the "
            "ASRS screener flags (4 or more is a positive screen). This suggests your "
            "experiences are worth discussing with a qualified clinician. It is not a diagnosis."
        )
    return (
        f"{result['part_a_positive_items']} of 6 Part A answers fall in the flagged range "
        "(4 or more is a positive screen), so this screen is negative. If your daily life is "
        "still affected, a clinician can help regardless of this score."
    )
