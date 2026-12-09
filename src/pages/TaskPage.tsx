import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ScoreRing from "../components/ScoreRing";
import Tile from "../components/Tile";
import { TASKS, domainScore, interpret, summarize } from "../lib/metrics";
import { newId, nowIso, store, tasksOf } from "../lib/store";
import type { SignalTrial, TaskId, TaskRecord } from "../lib/types";
import SignalTask from "../tasks/SignalTask";
import SpanTask from "../tasks/SpanTask";
import StroopTask from "../tasks/StroopTask";
import { sleep } from "../tasks/util";

const RULES: Record<TaskId, string[]> = {
  cpt: ["Letters flash briefly, one at a time.", "Tap the box or press SPACE every time you see the letter X.", "Do not respond to any other letter.", "About 3 minutes. Stay focused to the end."],
  gonogo: ["A circle appears on screen.", "GREEN: tap or press SPACE as fast as you can.", "RED: do nothing.", "Speed matters, but so does holding back."],
  stroop: ["A colour word appears, printed in a colour.", "Choose the INK colour, not what the word says.", "Use the buttons or keys R G B Y.", "Be fast but accurate."],
  span: ["Digits appear one at a time. Remember them.", "Forward round: enter them in the same order.", "Backward round: enter them in reverse.", "Sequences grow until you miss two in a row."],
  nback: ["Letters appear one at a time.", "Tap or press SPACE when the letter matches the one shown TWO steps earlier.", "Example: K, T, K → the second K is a match.", "Keep updating your memory as new letters arrive."],
};

type Phase = "intro" | "count" | "run" | "result";

export default function TaskPage() {
  const { task } = useParams();
  if (!task || !(task in TASKS)) return <Navigate to="/trials" replace />;
  return <Runner key={task} id={task as TaskId} />;
}

function Runner({ id }: { id: TaskId }) {
  const meta = TASKS[id];
  const [phase, setPhase] = useState<Phase>("intro");
  const [count, setCount] = useState(3);
  const [run, setRun] = useState(0);
  const [rec, setRec] = useState<TaskRecord | null>(null);
  const [prev, setPrev] = useState<TaskRecord | null>(null);

  useEffect(() => {
    if (phase !== "count") return;
    let dead = false;
    (async () => {
      for (const n of [3, 2, 1]) { if (dead) return; setCount(n); await sleep(700); }
      if (!dead) setPhase("run");
    })();
    return () => { dead = true; };
  }, [phase, run]);

  const finish = (trials: unknown[]) => {
    const metrics = summarize(id, trials);
    const series = id === "stroop" || id === "span" ? undefined : (trials as SignalTrial[]).filter((t) => t.isTarget).map((t) => t.rt);
    const r: TaskRecord = { id: newId(), ts: nowIso(), kind: "task", task: id, metrics, score: domainScore(id, metrics), series };
    setPrev(tasksOf(store.all(), id).at(-1) ?? null);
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
          <button className="btn" onClick={() => setPhase("count")}>Start</button>
        </motion.div>
      )}
      {phase === "count" && <div className="stage" style={{ cursor: "default" }}><motion.div key={count} className="count" initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{count}</motion.div></div>}
      {phase === "run" && (
        id === "stroop" ? <StroopTask key={run} onDone={finish} />
          : id === "span" ? <SpanTask key={run} onDone={finish} />
          : <SignalTask key={run} variant={id} onDone={finish} />
      )}
      {phase === "result" && rec && <Result rec={rec} prev={prev} onAgain={() => { setRun((n) => n + 1); setPhase("count"); }} />}
    </div>
  );
}

function Result({ rec, prev, onAgain }: { rec: TaskRecord; prev: TaskRecord | null; onAgain: () => void }) {
  const m = rec.metrics;
  const meta = TASKS[rec.task];
  const delta = prev ? rec.score - prev.score : null;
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
          {delta !== null && <p><span className={"tag " + (delta >= 0 ? "good" : "bad")}>{delta >= 0 ? "▲" : "▼"} {Math.abs(delta)} vs last run</span></p>}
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
            <LineChart data={series}><CartesianGrid stroke="rgba(255,255,255,.08)" /><XAxis dataKey="n" stroke="#9aa3c7" /><YAxis stroke="#9aa3c7" unit=" ms" />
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
