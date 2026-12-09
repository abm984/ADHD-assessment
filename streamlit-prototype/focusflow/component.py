"""Bridge to the in-browser trial runner (frontend/index.html + app.js).

Streamlit reruns the script on every interaction, which is too slow for
millisecond reaction times. The trials therefore run entirely in the browser
and send one JSON payload back when finished.
"""
from __future__ import annotations

from pathlib import Path

import streamlit.components.v1 as components

_FRONTEND = Path(__file__).parent / "frontend"
_component = components.declare_component("focusflow_task", path=str(_FRONTEND))

DEFAULT_CONFIG = {
    "cpt": {"n_trials": 120, "soa": 1500, "stim_ms": 250, "target_prob": 0.2},
    "gonogo": {"n_trials": 100, "soa": 1200, "stim_ms": 500, "go_prob": 0.75},
    "stroop": {"n_trials": 48},
    "span": {"start_length": 3, "max_length": 9},
}
HEIGHTS = {"cpt": 560, "gonogo": 560, "stroop": 560, "span": 620}


def run_task(task: str, run_id: str, config: dict | None = None):
    """Render the task; returns ``{"task","run_id","trials"}`` once, when finished."""
    cfg = {**DEFAULT_CONFIG[task], **(config or {})}
    return _component(task=task, config=cfg, run_id=run_id, height=HEIGHTS[task],
                      key=f"ff-{task}-{run_id}", default=None)
