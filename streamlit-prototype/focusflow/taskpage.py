"""Shared page logic for the four cognitive trials."""
from __future__ import annotations

import streamlit as st

from . import charts, ui
from .component import run_task
from .storage import get_store, new_record
from .tasks import TASKS, domain_score, interpret, summarize

BLURB = {
    "cpt": "Watch a stream of letters and press only for **X**. Measures lapses, false alarms and "
           "how steady your reaction times are. ~3 minutes.",
    "gonogo": "Respond to green circles, hold back for red ones. Measures impulse control. ~2 minutes.",
    "stroop": "Pick the *ink colour*, ignoring the word. Measures how well you manage conflict. ~2 minutes.",
    "span": "Remember and repeat digit sequences forwards and backwards. Measures working memory. ~3 minutes.",
}


def render(task: str, icon: str) -> None:
    ui.setup(TASKS[task]["title"], icon)
    ui.disclaimer()
    st.write(BLURB[task])
    st.caption("Tip: sit somewhere quiet, close other tabs, and use a keyboard if you can. "
               "Click inside the box before pressing keys.")

    store = get_store()
    counter_key, saved_key = f"{task}_run", f"{task}_saved"
    st.session_state.setdefault(counter_key, 1)
    st.session_state.setdefault(saved_key, {})

    run_id = str(st.session_state[counter_key])
    result = run_task(task, run_id)

    if result and result.get("run_id") == run_id:
        if run_id not in st.session_state[saved_key]:
            metrics = summarize(task, result["trials"])
            score = domain_score(task, metrics)
            rec = new_record("task", task=task, title=TASKS[task]["title"], metrics=metrics, score=score)
            store.add(rec)
            st.session_state[saved_key][run_id] = (rec, result["trials"])
        rec, trials = st.session_state[saved_key][run_id]
        show_result(task, rec, trials)
        if st.button("Run again", type="primary"):
            st.session_state[counter_key] += 1
            st.rerun()


def show_result(task: str, rec: dict, trials: list[dict]) -> None:
    m = rec["metrics"]
    st.success("Run saved to this session.")
    st.subheader(f"{TASKS[task]['domain']} score: {rec['score']} / 100")
    cols = st.columns(4)
    if task in ("cpt", "gonogo"):
        cols[0].metric("d′ (sensitivity)", m["d_prime"])
        cols[1].metric("Missed targets", f"{m['omissions']} ({m['omission_rate']:.0%})")
        cols[2].metric("False alarms", f"{m['commissions']} ({m['commission_rate']:.0%})")
        cols[3].metric("Mean RT", f"{m['rt_mean']} ms" if m["rt_mean"] else "n/a")
        st.plotly_chart(charts.rt_distribution(trials), use_container_width=True)
    elif task == "stroop":
        cols[0].metric("Accuracy", f"{m['accuracy']:.0%}")
        cols[1].metric("Congruent RT", f"{m['rt_congruent']} ms" if m["rt_congruent"] else "n/a")
        cols[2].metric("Incongruent RT", f"{m['rt_incongruent']} ms" if m["rt_incongruent"] else "n/a")
        cols[3].metric("Interference", f"{m['interference_ms']} ms" if m["interference_ms"] is not None else "n/a")
    else:
        cols[0].metric("Forward span", m["span_forward"])
        cols[1].metric("Backward span", m["span_backward"])
        cols[2].metric("Sequences correct", f"{m['total_correct']} / {m['n_trials']}")
    for note in interpret(task, m, rec["score"]):
        st.markdown(f"- {note}")
    st.page_link("pages/6_Results.py", label="See all results", icon="📊")
