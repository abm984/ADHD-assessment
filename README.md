# 🧠 FocusFlow: ADHD Screening & Wellbeing Companion

[![CI and deploy](https://github.com/abm984/ADHD-assessment/actions/workflows/deploy.yml/badge.svg)](https://github.com/abm984/ADHD-assessment/actions/workflows/deploy.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18-61dafb) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6) ![PWA](https://img.shields.io/badge/PWA-offline%20ready-5a0fc8)

An interactive web app that combines a validated self-report screener, five timed cognitive trials, a daily check-in
habit and a wellbeing toolkit, so people can see how their attention behaves and track it over time.

**Live demo:** https://abm984.github.io/ADHD-assessment/

> **Not a diagnosis.** FocusFlow is an educational and self-tracking project. Only a qualified clinician can diagnose ADHD.

| Dashboard | A trial | Mobile |
|---|---|---|
| ![Results dashboard](docs/screenshots/results.png) | ![Trial result](docs/screenshots/trial.png) | ![Mobile home](docs/screenshots/mobile.png) |

## Features

| Area | What it does |
|---|---|
| **ASRS v1.1 screening** | One-question-at-a-time wizard with keyboard shortcuts (1-5). Scores the 6-item Part A screen plus inattention and hyperactivity subscales |
| **Five trials** | Sustained attention (CPT), Go/No-Go, Stroop, digit span, 2-back |
| **Practice rounds** | Every trial can be practised first, with ✓/✗ feedback. Practice is never saved |
| **Data-quality guard** | If you switch tabs or windows mid-trial, the run is discarded because reaction times would be unreliable |
| **Daily 5-minute check** | Check-in plus three short trials, with a streak counter |
| **Results dashboard** | Profile radar, score trends, per-run reaction-time chart, mood/sleep charts, tailored suggestions |
| **Run-to-run variability** | Shows your usual score swing (SD) so a normal fluctuation isn't mistaken for a real change |
| **Sleep → focus insight** | Appears when your own data shows a meaningful link (n ≥ 6 days, |r| ≥ 0.4), with an honest "association, not cause" note |
| **Printable report** | A clean one-page summary you can save as a PDF and share with a clinician |
| **Wellbeing toolkit** | Emoji check-in, guided breathing (box and 4-7-8), 5-4-3-2-1 grounding, Pomodoro timer, habits |
| **Installable, works offline** | PWA with a service worker. Add it to your home screen |
| **Accessible** | Skip link, visible focus, ARIA labels and live regions, reduced-motion support, a shape (circle vs square) instead of colour alone in Go/No-Go, dashed chart lines, light and dark themes |
| **Private** | localStorage only. Export, import or delete your data as JSON |

## Run locally

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # unit tests (Vitest)
npm run test:coverage  # with a coverage table
npm run e2e            # end-to-end tests in a real browser (Playwright)
npm run build          # type-check + production build into dist/
```

Add `?quick=1` to a trial URL (for example `#/trials/cpt?quick=1`) to shorten it to a few trials for demos and testing.

## Deploy to GitHub Pages

1. Push to the `main` branch.
2. In the repo go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs unit tests, end-to-end tests, builds, and publishes the site
   (see [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). The deploy only happens if every test passes.

The app uses a hash router and relative asset paths, so it works under `https://<user>.github.io/<repo>/` with no extra config.

## How it works

- **Millisecond timing.** Trials stamp `performance.now()` on the animation frame where the stimulus is actually painted
  (`flushSync` then `requestAnimationFrame`) and respond to keyboard or touch pointer-down events.
- **Metrics are pure functions** in [`src/lib/metrics.ts`](src/lib/metrics.ts) and [`src/lib/stats.ts`](src/lib/stats.ts),
  unit tested separately from the UI. d′ uses a log-linear correction so perfect runs never produce infinite values, and
  responses faster than 150 ms are treated as anticipatory guesses, not reactions.
- **Honest scoring.** The 0-100 domain scores use *illustrative* ranges, not clinical norms, and are meant for comparing
  yourself over time. Every page carries a disclaimer.
- **Tested like a product.** Unit tests cover the scoring, statistics and storage. Playwright tests drive the real built app
  end to end: onboarding, screening, every trial type, practice, the focus guard, the daily streak, themes, keyboard
  accessibility, mobile overflow on six routes, and offline loading through the service worker.
- **Privacy by design.** No backend, no analytics, no accounts.

## Project layout

```
src/
  lib/        asrs · metrics · stats · insights · store · demo · types    (logic + unit tests)
  tasks/      SignalTask (CPT, Go/No-Go, 2-back) · StroopTask · SpanTask · useFocusGuard
  pages/      Home · Screening · Trials · TaskPage · Daily · Results · Report · Wellbeing
  components/ ScoreRing · Tile · Disclaimer · Onboarding · ThemeToggle
public/       manifest, service worker, icons
e2e/          Playwright end-to-end tests
.github/workflows/deploy.yml     test + build + deploy to Pages
streamlit-prototype/             the original Streamlit version, kept for reference
```

## Limitations and ideas

- **No normative data.** Scores are self-referential. Published age-banded norms would be a valuable next step, but need
  careful sourcing, so none are bundled.
- Browser timing varies with the device and display refresh rate (typically within one frame, about 16 ms). Compare runs from
  the same device.
- Not yet done: more tasks (trail-making, delay discounting), translations (for example Urdu) reviewed by a clinician-translator,
  and an optional ML layer, which would need labelled clinical data this project doesn't have.

## References

- Kessler et al. (2005). The World Health Organization Adult ADHD Self-Report Scale (ASRS). *Psychological Medicine*, 35(2).
- Continuous performance tests, Go/No-Go, Stroop (1935), digit span and n-back are standard paradigms in attention research.

## License

MIT
