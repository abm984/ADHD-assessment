# 🧠 FocusFlow: ADHD Screening & Wellbeing Companion

An interactive web app that combines a validated self-report screener, five timed cognitive trials and a wellbeing
toolkit, so people can see how their attention behaves and track it over time.

**React · TypeScript · Vite · Framer Motion · Recharts.** It is a fully static site, so it deploys free on GitHub Pages
and your data never leaves your browser.

> **Not a diagnosis.** FocusFlow is an educational and self-tracking project. Only a qualified clinician can diagnose ADHD.

## Features

| Area | What it does |
|---|---|
| **ASRS v1.1 screening** | One-question-at-a-time wizard with keyboard shortcuts (1-5). Scores the 6-item Part A screen plus inattention and hyperactivity subscales |
| **Sustained attention (CPT)** | Spot the letter X in a fast stream. Reports misses, false alarms, d′ and reaction-time variability |
| **Go / No-Go** | Tap for green, hold back for red. Measures impulse control |
| **Stroop** | Name the ink colour. Measures interference cost, with live ✓/✗ feedback |
| **Digit span** | Adaptive forward and backward working-memory span with an on-screen keypad |
| **2-back** | Working-memory updating task |
| **Results dashboard** | Profile radar, score trends, per-run reaction-time chart, mood/sleep charts, tailored suggestions |
| **Wellbeing toolkit** | Emoji check-in, guided breathing (box and 4-7-8), 5-4-3-2-1 grounding, Pomodoro focus timer, habits |
| **Your data** | localStorage only. Export, import or delete as JSON. A demo-data button fills the dashboard for first-time visitors |

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run build      # type-check + production build into dist/
```

Add `?quick=1` to a trial URL (for example `#/trials/cpt?quick=1`) to shorten it to a few trials for demos and testing.

## Deploy to GitHub Pages

1. Create a GitHub repo and push this folder to the `main` branch.
2. In the repo go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs the tests, builds, and publishes the site (see `.github/workflows/deploy.yml`).

The app uses a hash router and relative asset paths, so it works under `https://<user>.github.io/<repo>/` with no extra config.

## How it works

- **Millisecond timing.** The trials stamp `performance.now()` on the animation frame where the stimulus is actually
  painted (`flushSync` then `requestAnimationFrame`), and respond to keyboard or touch pointer-down events.
- **Metrics are pure functions** in [`src/lib/metrics.ts`](src/lib/metrics.ts), unit tested separately from the UI.
  d′ uses a log-linear correction so perfect runs never produce infinite values, and responses faster than 150 ms are
  treated as anticipatory guesses, not reactions.
- **Honest scoring.** The 0-100 domain scores use *illustrative* ranges, not clinical norms, and are meant for comparing
  yourself over time. Every page carries a disclaimer.
- **Privacy by design.** No backend, no analytics, no accounts.

## Project layout

```
src/
  lib/        asrs.ts · metrics.ts · insights.ts · store.ts · demo.ts · types.ts   (logic + tests)
  tasks/      SignalTask (CPT, Go/No-Go, 2-back) · StroopTask · SpanTask            (trial engines)
  pages/      Home · Screening · Trials · TaskPage · Results · Wellbeing
  components/ ScoreRing · Tile · Disclaimer
.github/workflows/deploy.yml     test + build + deploy to Pages
streamlit-prototype/             the original Streamlit version of the project, kept for reference
```

## Limitations and ideas

- No normative data, so scores are self-referential. A next step is age-banded norms from published datasets.
- Browser timing varies with the device and display refresh rate (typically within one frame, about 16 ms). Compare runs from the same device.
- Ideas: PWA/offline install, PDF report export, accessibility audit with screen-reader mode, more tasks (trail-making, delay discounting).

## References

- Kessler et al. (2005). The World Health Organization Adult ADHD Self-Report Scale (ASRS). *Psychological Medicine*, 35(2).
- Continuous performance tests, Go/No-Go, Stroop (1935), digit span and n-back are standard paradigms in attention research.

## License

MIT
