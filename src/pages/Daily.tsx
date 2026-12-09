import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ScoreRing from "../components/ScoreRing";
import { TASKS, domainScore, summarize } from "../lib/metrics";
import { dayKey, streak } from "../lib/stats";
import { newId, nowIso, store, tasksOf, useRecords } from "../lib/store";
import type { SignalTrial, TaskId, TaskRecord } from "../lib/types";
import SignalTask from "../tasks/SignalTask";
import StroopTask from "../tasks/StroopTask";
import { useFocusGuard } from "../tasks/useFocusGuard";
import { isQuick, sleep } from "../tasks/util";
import { CheckIn } from "./Wellbeing";

/** Short versions of three trials, about 5 minutes in total with the check-in. */
const STEPS: { id: TaskId; count: number; hint: string }[] = [
  { id: "gonogo", count: 40, hint: "Green circle: tap. Red square: hold back." },
  { id: "stroop", count: 18, hint: "Pick the INK colour, not the word." },
  { id: "cpt", count: 60, hint: "Tap only when you see X." },
];

export function dailyStreak(records: ReturnType<typeof useRecords>) {
  const days = records.filter((r) => r.daily).map((r) => dayKey(r.ts));
  return streak(days);
}

export default function Daily() {
  const records = useRecords();
  const [step, setStep] = useState(-1); // -1 check-in, 0..n-1 trials, n summary
  const [sub, setSub] = useState<"ready" | "count" | "run" | "invalid">("ready");
  const [count, setCount] = useState(3);
  const [saved, setSaved] = useState<TaskRecord[]>([]);
  const lost = useFocusGuard(sub === "run");
  const s = dailyStreak(records);
  const todayDone = records.some((r) => r.daily && dayKey(r.ts) === dayKey(new Date()));

  useEffect(() => {
    if (sub !== "count") return;
    let dead = false;
    (async () => {
      for (const n of [3, 2, 1]) { if (dead) return; setCount(n); await sleep(600); }
      if (!dead) setSub("run");
    })();
    return () => { dead = true; };
  }, [sub]);

  const cur = STEPS[step];
  const finish = (trials: unknown[]) => {
    if (lost.current) { setSub("invalid"); return; }
    const metrics = summarize(cur.id, trials);
    const series = cur.id === "stroop" ? undefined : (trials as SignalTrial[]).filter((t) => t.isTarget).map((t) => t.rt);
    const r: TaskRecord = { id: newId(), ts: nowIso(), kind: "task", task: cur.id, metrics, score: domainScore(cur.id, metrics), series, daily: true };
    store.add(r);
    setSaved((x) => [...x, r]);
    setSub("ready");
    setStep((n) => n + 1);
  };

  return (
    <div style={{ maxWidth: 760, margin: "30px auto 0" }}>
      <h1 style={{ fontSize: "2rem" }}>⚡ Daily 5-minute check</h1>
      <p className="muted">A quick check-in plus three short trials. Do it most days to build a streak and see your own baseline.</p>
      <p><span className="tag">🔥 {s.current}-day streak</span> <span className="tag">best {s.best}</span> {todayDone && step === -1 && <span className="tag good">done today ✓</span>}</p>

      {step === -1 && (
        <>
          <h3>Step 1 · How are you today?</h3>
          <CheckIn onSaved={() => setStep(0)} />
          <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => setStep(0)}>Skip check-in</button>
        </>
      )}

      {cur && step >= 0 && (
        <>
          <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={step}><div style={{ width: `${(step / STEPS.length) * 100}%` }} /></div>
          <h3 style={{ marginTop: 14 }}>Step {step + 2} · {TASKS[cur.id].icon} {TASKS[cur.id].title}</h3>
          {sub === "ready" && (
            <div className="card"><p>{cur.hint}</p><button className="btn" onClick={() => setSub("count")}>Start</button></div>
          )}
          {sub === "count" && <div className="stage" style={{ cursor: "default" }}><motion.div key={count} className="count" initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{count}</motion.div></div>}
          {sub === "run" && (cur.id === "stroop"
            ? <StroopTask key={step} count={isQuick() ? 4 : cur.count} onDone={finish} />
            : <SignalTask key={step} variant={cur.id as "cpt" | "gonogo"} count={isQuick() ? 6 : cur.count} onDone={finish} />)}
          {sub === "invalid" && (
            <div className="card" role="alert"><p>You left the page during this trial, so it was discarded. Try again with this tab in front.</p><button className="btn" onClick={() => setSub("ready")}>Retry</button></div>
          )}
        </>
      )}

      {step >= STEPS.length && (
        <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h2>All done 🎉</h2>
          <p className="muted">Streak: <b>{s.current}</b> day{s.current === 1 ? "" : "s"}. Today's scores:</p>
          <div className="row" style={{ gap: 24, justifyContent: "center", margin: "12px 0" }}>
            {saved.map((r) => {
              const prev = tasksOf(records, r.task).filter((t) => t.id !== r.id).at(-1);
              return (
                <div key={r.id} className="center"><ScoreRing score={r.score} size={110} />
                  <div style={{ fontWeight: 700 }}>{TASKS[r.task].domain}</div>
                  {prev && <div className="muted" style={{ fontSize: ".8rem" }}>{r.score - prev.score >= 0 ? "▲" : "▼"} {Math.abs(r.score - prev.score)} vs last</div>}
                </div>
              );
            })}
          </div>
          <div className="row"><Link to="/results" className="btn">See results</Link><button className="btn ghost" onClick={() => { setSaved([]); setStep(-1); setSub("ready"); }}>Do it again</button></div>
        </motion.div>
      )}
    </div>
  );
}
