import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ScoreRing from "../components/ScoreRing";
import Tile from "../components/Tile";
import { TASKS, domainScore, interpret, summarize } from "../lib/metrics";
import { variability } from "../lib/stats";
import { newId, nowIso, store, tasksOf } from "../lib/store";
import type { SignalTrial, StroopTrial, TaskId, TaskRecord } from "../lib/types";
import SignalTask from "../tasks/SignalTask";
import SpanTask from "../tasks/SpanTask";
import StroopTask from "../tasks/StroopTask";
import { useFocusGuard } from "../tasks/useFocusGuard";
import { sleep } from "../tasks/util";

export const RULES: Record<TaskId, string[]> = {
  cpt: ["Letters flash briefly, one at a time.", "Tap the box or press SPACE every time you see the letter X.", "Do not respond to any other letter.", "About 3 minutes. Stay focused to the end."],
  gonogo: ["A shape appears on screen.", "GREEN CIRCLE: tap or press SPACE as fast as you can.", "RED SQUARE: do nothing.", "Speed matters, but so does holding back."],
  stroop: ["A colour word appears, printed in a colour.", "Choose the INK colour, not what the word says.", "Use the buttons or keys R G B Y.", "This task relies on colour vision. If colours are hard for you to tell apart, skip it."],
  span: ["Digits appear one at a time. Remember them.", "Forward round: enter them in the same order.", "Backward round: enter them in reverse.", "Sequences grow until you miss two in a row."],
  nback: ["Letters appear one at a time.", "Tap or press SPACE when the letter matches the one shown TWO steps earlier.", "Example: K, T, K → the second K is a match.", "Keep updating your memory as new letters arrive."],
};

type Phase = "intro" | "count" | "run" | "practiceDone" | "invalid" | "result";

export default function TaskPage() {
  const { task } = useParams();
  if (!task || !(task in TASKS)) return <Navigate to="/trials" replace />;
  return <Runner key={task} id={task as TaskId} />;
}

function Runner({ id }: { id: TaskId }) {
  const meta = TASKS[id];
  const hasPractice = id !== "span";
  const [phase, setPhase] = useState<Phase>("intro");
  const [practice, setPractice] = useState(false);
  const [practiceScore, setPracticeScore] = useState<[number, number]>([0, 0]);
  const [count, setCount] = useState(3);
  const [run, setRun] = useState(0);
  const [rec, setRec] = useState<TaskRecord | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const lost = useFocusGuard(phase === "run" && !practice);

  useEffect(() => {
    if (phase !== "count") return;
    let dead = false;
    (async () => {
      for (const n of [3, 2, 1]) { if (dead) return; setCount(n); await sleep(700); }
      if (!dead) setPhase("run");
    })();
    return () => { dead = true; };
  }, [phase, run]);

  const begin = (isPractice: boolean) => { setPractice(isPractice); setRun((n) => n + 1); setPhase("count"); };

  const finish = (trials: unknown[]) => {
    if (practice) {
      const ok = id === "stroop"
        ? (trials as StroopTrial[]).filter((t) => t.correct).length
        : (trials as SignalTrial[]).filter((t) => t.responded === t.isTarget).length;
      setPracticeScore([ok, trials.length]);
      setPhase("practiceDone");
      return;
    }
    if (lost.current) { setPhase("invalid"); return; }
    const metrics = summarize(id, trials);
    const series = id === "stroop" || id === "span" ? undefined : (trials as SignalTrial[]).filter((t) => t.isTarget).map((t) => t.rt);
    const r: TaskRecord = { id: newId(), ts: nowIso(), kind: "task", task: id, metrics, score: domainScore(id, metrics), series };
    setHistory(tasksOf(store.all(), id).map((t) => t.score));
    store.add(r);
    setRec(r);
    setPhase("result");
  };

  return (
    <div style={{ maxWidth: 760, margin: "30px auto 0" }}>
      <div className="row"><Link to="/trials" className="muted">← All trials</Link></div>
      <h1 style={{ fontSize: "2rem", marginTop: 8 }}>{meta.icon} {meta.title}</h1>
      {phase === "intro" && (
        <motion.div className="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <h3>How it works</h3>
          <ul className="clean muted">{RULES[id].map((r) => <li key={r}>{r}</li>)}</ul>
          <div className="row">
            <button className="btn" onClick={() => begin(false)}>Start</button>
            {hasPractice && <button className="btn ghost" onClick={() => begin(true)}>Practice first (not saved)</button>}
          </div>
        </motion.div>
      )}
      {phase === "count" && <div className="stage" style={{ cursor: "default" }} aria-live="assertive"><motion.div key={count} className="count" initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{count}</motion.div></div>}
      {phase === "run" && (
        id === "stroop" ? <StroopTask key={run} practice={practice} onDone={finish} />
          : id === "span" ? <SpanTask key={run} onDone={finish} />
          : <SignalTask key={run} variant={id} practice={practice} onDone={finish} />
      )}
      {phase === "practiceDone" && (
        <motion.div className="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <h3>Practice complete</h3>
          <p>You got <b>{practiceScore[0]} of {practiceScore[1]}</b> right. Practice runs are not saved.</p>
          <div className="row"><button className="btn" onClick={() => begin(false)}>Start the real test</button><button className="btn ghost" onClick={() => begin(true)}>Practice again</button></div>
        </motion.div>
      )}
      {phase === "invalid" && (
        <motion.div className="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="alert">
          <h3>This run was discarded</h3>
          <p className="muted">You left the page (switched tab or window) during the test, which makes reaction times unreliable. Nothing was saved. Try again with this tab in front.</p>
          <button className="btn" onClick={() => begin(false)}>Try again</button>
        </motion.div>
      )}
      {phase === "result" && rec && <Result rec={rec} history={history} onAgain={() => begin(false)} />}
    </div>
  );
}

function Result({ rec, history, onAgain }: { rec: TaskRecord; history: number[]; onAgain: () => void }) {
  const m = rec.metrics;
  const meta = TASKS[rec.task];
  const prev = history.length ? history[history.length - 1] : null;
  const delta = prev === null ? null : rec.score - prev;
  const v = history.length >= 3 ? variability(history) : null;
  const normal = v !== null && delta !== null && Math.abs(delta) <= Math.max(v.sd, 5);
  const pct = (x: number | null | undefined) => `${Math.round((x ?? 0) * 100)}%`;
  const ms = (x: number | null | undefined) => (x == null ? "n/a" : `${x} ms`);
  const series = (rec.series ?? []).map((rt, i) => ({ n: i + 1, rt })).filter((d) => d.rt !== null);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="card row" style={{ gap: 28 }}>
        <ScoreRing score={rec.score} label="/ 100" />
        <div style={{ flex: 1, minWidth: 220 }}>
          <span className="tag good">Saved</span>
          <h2 style={{ marginTop: 8 }}>{meta.domain}</h2>
          {delta !== null && (
            <p>
              <span className={"tag " + (delta >= 0 ? "good" : "bad")}>{delta >= 0 ? "▲" : "▼"} {Math.abs(delta)} vs last run</span>{" "}
              {normal && v && <span className="tag">within your normal range (±{Math.round(v.sd)})</span>}
            </p>
          )}
          <ul className="clean muted">{interpret(rec.task, m).map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      </div>
      <div className="grid g3" style={{ marginTop: 14 }}>
        {rec.task === "stroop" ? (<>
          <Tile label="Accuracy" value={pct(m.accuracy)} /><Tile label="Congruent RT" value={ms(m.rtCongruent)} />
          <Tile label="Incongruent RT" value={ms(m.rtIncongruent)} /><Tile label="Interference" value={ms(m.interference)} />
        </>) : rec.task === "span" ? (<>
          <Tile label="Forward span" value={m.spanForward ?? 0} /><Tile label="Backward span" value={m.spanBackward ?? 0} />
          <Tile label="Sequences correct" value={`${m.totalCorrect}/${m.nTrials}`} />
        </>) : (<>
          <Tile label="d′ (sensitivity)" value={m.dPrime ?? 0} /><Tile label="Missed targets" value={`${m.omissions} (${pct(m.omissionRate)})`} />
          <Tile label="False alarms" value={`${m.commissions} (${pct(m.commissionRate)})`} /><Tile label="Mean RT" value={ms(m.rtMean)} />
          <Tile label="RT variability (CV)" value={m.rtCv ?? "n/a"} />
        </>)}
      </div>
      {series.length > 2 && (
        <div className="card" style={{ marginTop: 14 }}>
          <h3>Reaction time across the run</h3>
          <p className="muted">Drifting up or swinging widely over time is the classic “vigilance decrement”.</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={series}><CartesianGrid stroke="rgba(128,128,128,.25)" /><XAxis dataKey="n" stroke="#9aa3c7" /><YAxis stroke="#9aa3c7" unit=" ms" />
              <Tooltip contentStyle={{ background: "#121629", border: "1px solid #333" }} /><Line type="monotone" dataKey="rt" stroke="#7c9cff" strokeWidth={2} dot={{ r: 3 }} /></LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn" onClick={onAgain}>Run again</button>
        <Link to="/results" className="btn ghost">See all results</Link>
        <Link to="/trials" className="btn ghost">Other trials</Link>
      </div>
    </motion.div>
  );
}
