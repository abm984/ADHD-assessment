import { Link } from "react-router-dom";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts";
import { asrsMessage } from "../lib/asrs";
import { recommendations } from "../lib/insights";
import { TASKS, TASK_ORDER } from "../lib/metrics";
import { mean, sleepFocusLink, sleepFocusMessage, variability } from "../lib/stats";
import { checkinsOf, latestAsrs, tasksOf, useRecords } from "../lib/store";
import type { TaskId } from "../lib/types";

/** Print-friendly summary. "Save as PDF" uses the browser's print dialog, so no extra dependency. */
export default function Report() {
  const rs = useRecords();
  const tasks = tasksOf(rs).filter((t) => !t.demo);
  const asrs = latestAsrs(rs);
  const checkins = checkinsOf(rs);
  const demo = rs.some((r) => r.demo);

  const latest: Partial<Record<TaskId, number>> = {};
  tasks.forEach((t) => { latest[t.task] = t.score; });
  const radar = TASK_ORDER.filter((t) => latest[t] !== undefined).map((t) => ({ domain: TASKS[t].domain, score: latest[t] as number }));
  const recent = checkins.slice(-14);
  const link = sleepFocusMessage(sleepFocusLink(checkins, tasks));
  const empty = tasks.length === 0 && !asrs && checkins.length === 0;

  return (
    <div className="report">
      <div className="row no-print" style={{ justifyContent: "space-between", marginTop: 30 }}>
        <h1 style={{ fontSize: "2rem", margin: 0 }}>Report</h1>
        <div className="row"><Link to="/results" className="btn ghost">← Results</Link><button className="btn" onClick={() => window.print()} disabled={empty}>Save as PDF / Print</button></div>
      </div>
      <p className="muted no-print">Opens your browser's print dialog. Choose “Save as PDF” as the destination to keep or share it with a clinician.</p>
      {demo && <p className="tag bad no-print">Demo records are excluded from this report.</p>}

      <h1 className="print-only">FocusFlow attention report</h1>
      <p className="muted">Generated {new Date().toLocaleDateString(undefined, { dateStyle: "long" })}. Self-tracking summary, not a medical document or diagnosis.</p>
      {empty && <div className="card"><p>Nothing to report yet. Complete the screening or a trial first.</p></div>}

      {asrs && (
        <section className="card avoid-break">
          <h3>Screening (WHO ASRS v1.1)</h3>
          <p><b>{asrs.result.screenPositive ? "Positive" : "Negative"} screen</b> · {asrs.result.partAPositive}/6 Part A items flagged · total {asrs.result.total}/72</p>
          <p>Inattention {asrs.result.inattentionPct}% · Hyperactivity/impulsivity {asrs.result.hyperactivityPct}% of maximum</p>
          <p className="muted">{asrsMessage(asrs.result)}</p>
        </section>
      )}

      {tasks.length > 0 && (
        <section className="card avoid-break">
          <h3>Cognitive trials</h3>
          <table className="data">
            <thead><tr><th>Domain</th><th>Latest</th><th>Runs</th><th>Mean ± SD</th><th>Range</th></tr></thead>
            <tbody>
              {TASK_ORDER.filter((t) => latest[t] !== undefined).map((t) => {
                const v = variability(tasksOf(tasks, t).map((r) => r.score))!;
                return <tr key={t}><td>{TASKS[t].domain}</td><td>{latest[t]}</td><td>{v.n}</td><td>{Math.round(v.mean)} ± {Math.round(v.sd)}</td><td>{v.min}–{v.max}</td></tr>;
              })}
            </tbody>
          </table>
          {radar.length >= 3 && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <RadarChart width={460} height={300} data={radar}><PolarGrid stroke="rgba(128,128,128,.4)" /><PolarAngleAxis dataKey="domain" tick={{ fontSize: 12, fill: "currentColor" }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} /><Radar dataKey="score" stroke="#4f6cf0" fill="#4f6cf0" fillOpacity={0.35} isAnimationActive={false} /></RadarChart>
            </div>
          )}
          <p className="muted">Scores are 0-100 (higher = better) from illustrative reference ranges, not clinical norms. Use them to compare yourself over time.</p>
        </section>
      )}

      {recent.length > 0 && (
        <section className="card avoid-break">
          <h3>Recent check-ins ({recent.length})</h3>
          <p>Average mood {mean(recent.map((c) => c.values.mood)).toFixed(1)}/5 · energy {mean(recent.map((c) => c.values.energy)).toFixed(1)}/5 · focus {mean(recent.map((c) => c.values.focus)).toFixed(1)}/5 · sleep {mean(recent.map((c) => c.values.sleep)).toFixed(1)} h</p>
          {link && <p className="muted">{link}</p>}
        </section>
      )}

      {!empty && (
        <section className="card avoid-break">
          <h3>Suggestions</h3>
          <ul className="clean">{recommendations(latest, asrs?.result ?? null, checkins).map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
