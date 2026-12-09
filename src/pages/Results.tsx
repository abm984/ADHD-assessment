import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Tile from "../components/Tile";
import { asrsMessage } from "../lib/asrs";
import { makeDemoRecords } from "../lib/demo";
import { recommendations } from "../lib/insights";
import { TASKS, TASK_ORDER } from "../lib/metrics";
import { sleepFocusLink, sleepFocusMessage, variability } from "../lib/stats";
import { checkinsOf, latestAsrs, parseImport, store, tasksOf, useRecords } from "../lib/store";
import type { TaskId } from "../lib/types";

const COLORS: Record<TaskId, string> = { cpt: "#7c9cff", gonogo: "#f59e0b", stroop: "#4ade80", span: "#c084fc", nback: "#f472b6" };
// distinct dash patterns so lines stay distinguishable without relying on colour
const DASH: Record<TaskId, string | undefined> = { cpt: undefined, gonogo: "6 3", stroop: "2 3", span: "10 4", nback: "8 3 2 3" };
const tip = { contentStyle: { background: "#121629", border: "1px solid #333", borderRadius: 10 } };
const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function Results() {
  const rs = useRecords();
  const file = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const tasks = tasksOf(rs);
  const asrs = latestAsrs(rs);
  const checkins = checkinsOf(rs);

  const latest: Partial<Record<TaskId, number>> = {};
  tasks.forEach((t) => { latest[t.task] = t.score; });

  const radar = TASK_ORDER.filter((t) => latest[t] !== undefined).map((t) => ({ domain: TASKS[t].domain, score: latest[t] as number }));
  // one row per calendar day, one column per task (latest score of that day)
  const byDay = new Map<string, Record<string, number | string>>();
  tasks.forEach((t) => {
    const d = fmt(t.ts), row = byDay.get(d) ?? { day: d };
    row[t.task] = t.score; byDay.set(d, row);
  });
  const trend = [...byDay.values()];
  const mood = checkins.map((c) => ({ day: fmt(c.ts), ...c.values }));

  const onImport = async (f: File) => {
    try { store.replace(parseImport(await f.text())); setErr(""); } catch (e) { setErr(`Could not import: ${(e as Error).message}`); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([store.exportJson()], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "focusflow-data.json" });
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <>
      <h1 style={{ marginTop: 30, fontSize: "2rem" }}>Results</h1>
      {rs.length === 0 && (
        <div className="card"><p>No results yet. Take the screening or a trial, or explore with sample data.</p>
          <div className="row"><Link to="/screening" className="btn">Start screening</Link><button className="btn ghost" onClick={() => store.replace(makeDemoRecords())}>Load demo data</button></div></div>
      )}

      {asrs && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>Screening (ASRS)</h3>
          <div className="row"><span className={"tag " + (asrs.result.screenPositive ? "bad" : "good")}>{asrs.result.screenPositive ? "Positive screen" : "Negative screen"}</span>
            <span className="tag">{asrs.result.partAPositive}/6 Part A</span><span className="tag">Inattention {asrs.result.inattentionPct}%</span><span className="tag">Hyperactivity {asrs.result.hyperactivityPct}%</span></div>
          <p className="muted">{asrsMessage(asrs.result)}</p>
        </div>
      )}

      {tasks.length > 0 && (
        <div className="grid g2">
          <div className="card">
            <h3>Latest profile</h3>
            {radar.length >= 3 ? (
              <ResponsiveContainer width="100%" height={310}>
                <RadarChart data={radar}><PolarGrid stroke="rgba(128,128,128,.25)" /><PolarAngleAxis dataKey="domain" stroke="#9aa3c7" tick={{ fontSize: 12 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} /><Radar dataKey="score" stroke="#7c9cff" fill="#7c9cff" fillOpacity={0.35} /><Tooltip {...tip} /></RadarChart>
              </ResponsiveContainer>
            ) : <p className="muted">Complete at least 3 different trials to see your radar. <Link to="/trials" style={{ color: "#7c9cff" }}>Go to trials →</Link></p>}
          </div>
          <div className="card">
            <h3>Scores over time</h3>
            <ResponsiveContainer width="100%" height={310}>
              <LineChart data={trend}><CartesianGrid stroke="rgba(128,128,128,.25)" /><XAxis dataKey="day" stroke="#9aa3c7" /><YAxis domain={[0, 100]} stroke="#9aa3c7" /><Tooltip {...tip} /><Legend />
                {TASK_ORDER.map((t) => <Line key={t} type="monotone" dataKey={t} name={TASKS[t].domain} stroke={COLORS[t]} strokeDasharray={DASH[t]} strokeWidth={2} connectNulls dot={{ r: 3 }} />)}</LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {mood.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Mood, energy & focus check-ins</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={mood}><CartesianGrid stroke="rgba(128,128,128,.25)" /><XAxis dataKey="day" stroke="#9aa3c7" /><YAxis domain={[1, 5]} stroke="#9aa3c7" /><Tooltip {...tip} /><Legend />
              <Line dataKey="mood" stroke="#4ade80" strokeWidth={2} /><Line dataKey="energy" stroke="#fbbf24" strokeWidth={2} /><Line dataKey="focus" stroke="#7c9cff" strokeWidth={2} /></LineChart>
          </ResponsiveContainer>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={mood}><XAxis dataKey="day" stroke="#9aa3c7" /><YAxis stroke="#9aa3c7" unit="h" /><Tooltip {...tip} /><Bar dataKey="sleep" name="Sleep (h)" fill="#c084fc" radius={[6, 6, 0, 0]} /></BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {rs.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Suggestions for you</h3>
          <ul className="clean">{[...recommendations(latest, asrs?.result ?? null, checkins), ...(sleepFocusMessage(sleepFocusLink(checkins, tasks)) ? [sleepFocusMessage(sleepFocusLink(checkins, tasks)) as string] : [])].map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="muted">General wellbeing ideas, not medical advice.</p>
        </div>
      )}

      {tasks.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>How steady are your scores?</h3>
          <p className="muted">Scores naturally move from run to run. A change smaller than your usual swing (SD) is probably noise, so look for trends, not single results.</p>
          <table className="data">
            <thead><tr><th>Domain</th><th>Runs</th><th>Average</th><th>Usual swing (SD)</th><th>Range</th></tr></thead>
            <tbody>
              {TASK_ORDER.map((t) => {
                const v = variability(tasksOf(rs, t).map((r) => r.score));
                if (!v) return null;
                return <tr key={t}><td>{TASKS[t].domain}</td><td>{v.n}</td><td>{Math.round(v.mean)}</td><td>{v.n > 1 ? `±${Math.round(v.sd)}` : "needs 2+ runs"}</td><td>{v.min}–{v.max}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      )}

      {tasks.length > 0 && (
        <details className="card" style={{ marginTop: 16 }}>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>Run history ({tasks.length})</summary>
          <div className="grid g3" style={{ marginTop: 12 }}>
            <Tile label="Total runs" value={tasks.length} /><Tile label="Best score" value={Math.max(...tasks.map((t) => t.score))} />
            <Tile label="Average score" value={Math.round(tasks.reduce((s, t) => s + t.score, 0) / tasks.length)} />
          </div>
          <table className="data" style={{ marginTop: 12 }}><thead><tr><th>When</th><th>Trial</th><th>Score</th></tr></thead>
            <tbody>{[...tasks].reverse().slice(0, 30).map((t) => <tr key={t.id}><td>{new Date(t.ts).toLocaleString()}</td><td>{TASKS[t.task].title}{t.demo ? " (demo)" : ""}</td><td>{t.score}</td></tr>)}</tbody></table>
        </details>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Your data</h3>
        <p className="muted">Stored only in this browser (localStorage). Export a copy, restore one, or wipe everything.</p>
        <div className="row">
          <Link to="/report" className="btn">Create report (PDF)</Link>
          <button className="btn ghost" disabled={!rs.length} onClick={download}>Download JSON</button>
          <button className="btn ghost" onClick={() => file.current?.click()}>Import JSON</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
          <button className="btn danger" disabled={!rs.length} onClick={() => confirm("Delete all your FocusFlow data from this browser?") && store.clear()}>Delete all</button>
        </div>
        {err && <p style={{ color: "#f87171" }}>{err}</p>}
      </div>
    </>
  );
}
