import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Link } from "react-router-dom";
import { ASRS_OPTIONS, ASRS_QUESTIONS, asrsMessage, scoreAsrs } from "../lib/asrs";
import { newId, nowIso, store } from "../lib/store";
import type { AsrsResult } from "../lib/types";

export default function Screening() {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(18).fill(null));
  const [result, setResult] = useState<AsrsResult | null>(null);
  const [dir, setDir] = useState(1);

  const choose = (v: number) => {
    setAnswers((a) => a.map((x, k) => (k === i ? v : x)));
    setDir(1);
    if (i < 17) setTimeout(() => setI((n) => Math.min(n + 1, 17)), 220);
  };
  const finish = () => {
    const r = scoreAsrs(answers as number[]);
    store.add({ id: newId(), ts: nowIso(), kind: "asrs", result: r });
    setResult(r);
  };
  useEffect(() => {
    if (result) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^[1-5]$/.test(e.key)) choose(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (result) {
    const data = [{ n: "Inattention", v: result.inattentionPct }, { n: "Hyperactivity / impulsivity", v: result.hyperactivityPct }];
    return (
      <div className="grid g2" style={{ marginTop: 30 }}>
        <div className="card">
          <h2>Your screening result</h2>
          <p><span className={"tag " + (result.screenPositive ? "bad" : "good")}>{result.screenPositive ? "Positive screen" : "Negative screen"}</span> <span className="tag">{result.partAPositive}/6 Part A items flagged</span></p>
          <p>{asrsMessage(result)}</p>
          <p className="muted">Total score {result.total} / 72</p>
          <div className="row" style={{ marginTop: 14 }}>
            <Link to="/trials" className="btn">Continue to trials</Link>
            <button className="btn ghost" onClick={() => { setResult(null); setI(0); setAnswers(Array(18).fill(null)); }}>Retake</button>
          </div>
        </div>
        <div className="card">
          <h3>Symptom load (% of maximum)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data}><CartesianGrid stroke="rgba(255,255,255,.08)" vertical={false} />
              <XAxis dataKey="n" stroke="#9aa3c7" tick={{ fontSize: 12 }} /><YAxis domain={[0, 100]} stroke="#9aa3c7" />
              <Bar dataKey="v" fill="#7c9cff" radius={[8, 8, 0, 0]} isAnimationActive />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  const allDone = answers.every((a) => a !== null);
  return (
    <div style={{ maxWidth: 720, margin: "30px auto 0" }}>
      <h1 style={{ fontSize: "2rem" }}>ASRS screening</h1>
      <p className="muted">Think about the <b>past 6 months</b>. Press keys 1-5 to answer quickly. Source: WHO Adult ADHD Self-Report Scale v1.1.</p>
      <div className="progress-bar" style={{ margin: "16px 0" }}><div style={{ width: `${(answers.filter((a) => a !== null).length / 18) * 100}%` }} /></div>
      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={i} className="card" initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.2 }}>
          <span className="tag">Question {i + 1} of 18 · Part {i < 6 ? "A" : "B"}</span>
          <h3 style={{ margin: "12px 0 6px", fontSize: "1.25rem" }}>{ASRS_QUESTIONS[i]}</h3>
          {ASRS_OPTIONS.map((o, v) => (
            <button key={o} className={"opt" + (answers[i] === v ? " sel" : "")} onClick={() => choose(v)}><kbd>{v + 1}</kbd>{o}</button>
          ))}
        </motion.div>
      </AnimatePresence>
      <div className="row" style={{ justifyContent: "space-between", marginTop: 16 }}>
        <button className="btn ghost" disabled={i === 0} onClick={() => { setDir(-1); setI(i - 1); }}>← Back</button>
        {i < 17 ? <button className="btn ghost" disabled={answers[i] === null} onClick={() => { setDir(1); setI(i + 1); }}>Next →</button>
          : <button className="btn" disabled={!allDone} onClick={finish}>See my result</button>}
      </div>
    </div>
  );
}
