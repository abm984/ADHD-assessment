import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { TASKS, TASK_ORDER } from "../lib/metrics";
import { tasksOf, useRecords } from "../lib/store";

export default function Trials() {
  const rs = useRecords();
  return (
    <>
      <h1 style={{ marginTop: 30, fontSize: "2rem" }}>Cognitive trials</h1>
      <p className="muted">Five short tasks. Sit somewhere quiet, close other tabs, and use a keyboard if you can. Do them in any order.</p>
      <div className="grid g3" style={{ marginTop: 18 }}>
        {TASK_ORDER.map((id, k) => {
          const t = TASKS[id];
          const last = tasksOf(rs, id).at(-1);
          return (
            <motion.div key={id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.06 }}>
              <Link to={`/trials/${id}`} className="card hover-lift" style={{ display: "block", height: "100%" }}>
                <div style={{ fontSize: "2.2rem" }}>{t.icon}</div>
                <h3>{t.title}</h3>
                <p className="muted" style={{ minHeight: 66 }}>{t.blurb}</p>
                <div className="row"><span className="tag">~{t.minutes} min</span>{last && <span className="tag good">last score {last.score}</span>}</div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </>
  );
}
