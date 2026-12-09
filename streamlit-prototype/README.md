# 🧠 FocusFlow: ADHD Screening & Wellbeing Companion

A Streamlit app that combines a validated self-report screener with four short, timed cognitive trials and a
wellbeing toolkit, so people can understand their attention patterns and track them over time.

> **Not a diagnosis.** FocusFlow is an educational and self-tracking project. Only a qualified clinician can
> diagnose ADHD.

## Features

| Area | What it does |
|---|---|
| **ASRS v1.1 questionnaire** | 18-item WHO screener, scored for the Part A screen plus inattention and hyperactivity subscales |
| **Sustained attention (CPT)** | Respond to `X` only. Reports omissions, commissions, d′ and reaction-time variability |
| **Go / No-Go** | Respond to green, withhold for red. Measures impulse control |
| **Stroop** | Name the ink colour. Measures interference cost under conflict |
| **Digit span** | Forward and backward working-memory span, adaptive length |
| **Results dashboard** | Profile radar, trends across sessions, mood/sleep charts, tailored suggestions |
| **Wellbeing toolkit** | Daily check-in, guided box breathing, 5-4-3-2-1 grounding, focus habits |
| **Privacy** | Data lives in your browser session only. Download or delete it any time |

## Design decisions

- **Timing happens in the browser.** Streamlit reruns the whole script per interaction, which is far too slow for
  millisecond reaction times. The trials are a small dependency-free JS component
  ([`focusflow/frontend/app.js`](focusflow/frontend/app.js)) that stamps `performance.now()` on the painted
  frame and sends raw per-trial data back once. No npm build is needed.
- **Metrics are computed in Python** ([`focusflow/tasks.py`](focusflow/tasks.py)) so they are unit tested.
  d′ uses a log-linear correction so perfect runs do not produce infinite values.
- **Honest scoring.** The 0-100 domain scores use *illustrative* ranges, not clinical norms, and are meant for
  comparing yourself over time. The README and every page say so.
- **Privacy by default.** A deployed Streamlit app is shared by all visitors, so records are kept per session
  (`st.session_state`) rather than on the server. Set `FOCUSFLOW_PERSIST=1` for a single-user local install that
  also saves to `data/records.json` (git-ignored).

## Run locally

```bash
pip install -r requirements.txt
streamlit run app.py
```

Click **Load demo data** on the home page to explore the dashboard with synthetic sessions.

## Tests

```bash
pip install -r requirements-dev.txt
pytest
```

Covers ASRS scoring, trial metrics, storage/import validation, recommendations, and a render smoke test of every page.

## Deploy

1. Push this folder to GitHub.
2. Go to [share.streamlit.io](https://share.streamlit.io), pick the repo and set the main file to `app.py`.

## Project layout

```
app.py                  home page
pages/                  questionnaire, four trials, results, wellbeing
focusflow/
  scoring.py            ASRS items + scoring
  tasks.py              trial metrics, 0-100 domain scores, interpretation
  storage.py            session store, JSON export/import validation
  insights.py           suggestions from results
  charts.py             Plotly figures
  component.py          Python bridge to the JS trials
  frontend/             index.html + app.js (the timed trials)
tests/                  pytest suite
```

## Limitations and ideas

- No normative data: scores are self-referential. Next step would be age-banded norms from published datasets.
- Browser timing varies with device and display refresh rate (typically ±16 ms). Compare results from the same device.
- Ideas: n-back task, per-user accounts with encrypted storage, PDF report export, ML model on trial-level features
  (needs labelled clinical data, which this project does not have).

## References

- Kessler et al. (2005). The World Health Organization Adult ADHD Self-Report Scale (ASRS). *Psychological Medicine*, 35(2).
- Conners' Continuous Performance Test, Stroop (1935) and digit span are standard paradigms in attention research.
