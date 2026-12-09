import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { makeDemoRecords } from "../lib/demo";
import { TASK_ORDER } from "../lib/metrics";
import { checkinsOf, latestAsrs, store, tasksOf, useRecords } from "../lib/store";
import { dailyStreak } from "./Daily";

const steps = [
  ["1", "Screen", "18-question WHO ASRS self-report screener.", "/screening"],
  ["2", "Test", "Five short, timed trials that measure attention, impulse control and memory.", "/trials"],
  ["3", "Understand", "A dashboard with your profile, trends and tailored suggestions.", "/results"],
  ["4", "Care", "Check-ins, breathing, grounding and a focus timer.", "/wellbeing"],
] as const;

export default function Home() {
  const rs = useRecords();
  const done = new Set(tasksOf(rs).map((t) => t.task));
  const st = dailyStreak(rs);
  return (
    <>
      <section className="hero">
        <motion.span className="tag" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Open-source · runs in your browser · private</motion.span>
        <h1 style={{ marginTop: 14 }}>Understand your attention.<br /><span className="grad">Look after your mind.</span></h1>
        <p>FocusFlow combines a validated screener with interactive cognitive trials and a wellbeing toolkit, so you can see how your focus behaves and track it over time.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link to="/screening" className="btn">Start screening</Link>
          <Link to="/daily" className="btn ghost">⚡ Daily 5-min check</Link>
          <Link to="/trials" className="btn ghost">Jump to the trials</Link>
          {rs.length === 0 && <button className="btn ghost" onClick={() => store.replace(makeDemoRecords())}>Load demo data</button>}
        </div>
      </section>

      <div className="grid g2" style={{ marginTop: 10 }}>
        {steps.map(([n, title, text, to], i) => (
          <motion.div key={n} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
            <Link to={to} className="card hover-lift" style={{ display: "block" }}>
              <div className="row"><span className="stepno">{n}</span><h3 style={{ margin: 0 }}>{title}</h3></div>
              <p className="muted">{text}</p>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Your progress</h3>
        <div className="row" style={{ marginTop: 8 }}>
          <span className={"tag " + (latestAsrs(rs) ? "good" : "")}>{latestAsrs(rs) ? "✓" : "○"} Screening</span>
          <span className={"tag " + (done.size === TASK_ORDER.length ? "good" : "")}>{done.size}/{TASK_ORDER.length} trials</span>
          <span className="tag">{checkinsOf(rs).length} check-ins</span>
          <span className="tag">🔥 {st.current}-day streak</span>
          {rs.length > 0 && <Link to="/results" className="btn sm">Open results →</Link>}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>How it works</h3>
        <ul className="clean muted">
          <li><b>Sustained attention</b> and <b>Go/No-Go</b> are signal-detection tasks: misses show lapses, false alarms show impulsivity, and reaction-time variability tracks fluctuating focus.</li>
          <li><b>Stroop</b> measures the slow-down when automatic reading conflicts with the task. <b>Digit span</b> and <b>2-back</b> measure working-memory capacity and updating.</li>
          <li>The 0-100 scores use illustrative ranges, not clinical norms. Use them to compare <i>yourself</i> over time.</li>
        </ul>
      </div>
    </>
  );
}
