import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { checkinsOf, newId, nowIso, store, useRecords } from "../lib/store";
import { sleep } from "../tasks/util";

const TABS = ["Check-in", "Breathing", "Grounding", "Focus timer", "Habits"] as const;
type Tab = (typeof TABS)[number];

export default function Wellbeing() {
  const [tab, setTab] = useState<Tab>("Check-in");
  return (
    <>
      <h1 style={{ marginTop: 30, fontSize: "2rem" }}>Wellbeing toolkit</h1>
      <div className="tabs">{TABS.map((t) => <button key={t} className={"tab" + (t === tab ? " active" : "")} onClick={() => setTab(t)}>{t}</button>)}</div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          {tab === "Check-in" && <CheckIn />}
          {tab === "Breathing" && <Breathing />}
          {tab === "Grounding" && <Grounding />}
          {tab === "Focus timer" && <FocusTimer />}
          {tab === "Habits" && <Habits />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function Emoji({ label, value, set, faces }: { label: string; value: number; set: (n: number) => void; faces: string[] }) {
  return (
    <div><b>{label}</b>
      <div className="emoji-row">{faces.map((f, i) => <button key={i} className={"emoji" + (value === i + 1 ? " sel" : "")} onClick={() => set(i + 1)} aria-label={`${label} ${i + 1}`}>{f}</button>)}</div></div>
  );
}

export function CheckIn({ onSaved }: { onSaved?: () => void } = {}) {
  const [mood, setMood] = useState(3), [energy, setEnergy] = useState(3), [focus, setFocus] = useState(3);
  const [sleepH, setSleepH] = useState(7), [note, setNote] = useState(""), [saved, setSaved] = useState(false);
  const n = checkinsOf(useRecords()).length;
  return (
    <div className="card">
      <div className="grid g3">
        <Emoji label="Mood" value={mood} set={setMood} faces={["😞", "😕", "😐", "🙂", "😄"]} />
        <Emoji label="Energy" value={energy} set={setEnergy} faces={["🪫", "😴", "😐", "⚡", "🚀"]} />
        <Emoji label="Focus today" value={focus} set={setFocus} faces={["🌫️", "🌥️", "⛅", "🌤️", "🎯"]} />
      </div>
      <div className="grid g2" style={{ marginTop: 18 }}>
        <label><b>Hours slept last night: {sleepH}</b><input type="range" min={0} max={12} step={0.5} value={sleepH} onChange={(e) => setSleepH(Number(e.target.value))} /></label>
        <label><b>Anything on your mind? (optional)</b><input type="text" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn" onClick={() => { store.add({ id: newId(), ts: nowIso(), kind: "checkin", values: { mood, energy, focus, sleep: sleepH, note } }); setSaved(true); setTimeout(() => setSaved(false), 2000); onSaved?.(); }}>Save check-in</button>
        {saved && <span className="tag good">Saved ✓</span>}<span className="muted">{n} saved so far · see trends on the Results page</span>
      </div>
    </div>
  );
}

const PATTERNS = {
  "Box (4-4-4-4)": [["Breathe in", 4], ["Hold", 4], ["Breathe out", 4], ["Hold", 4]],
  "Calm (4-7-8)": [["Breathe in", 4], ["Hold", 7], ["Breathe out", 8]],
} as const;

function Breathing() {
  const [pattern, setPattern] = useState<keyof typeof PATTERNS>("Box (4-4-4-4)");
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState("Ready when you are");
  const [scale, setScale] = useState(1);
  const [secs, setSecs] = useState(4);
  const [rounds, setRounds] = useState(0);
  const stop = useRef(false);

  const start = async () => {
    stop.current = false; setRunning(true); setRounds(0);
    for (let r = 1; r <= 4 && !stop.current; r++) {
      for (const [name, s] of PATTERNS[pattern]) {
        if (stop.current) break;
        setLabel(name); setSecs(s);
        if (name === "Breathe in") setScale(2); else if (name === "Breathe out") setScale(1);
        await sleep(s * 1000);
      }
      setRounds(r);
    }
    setLabel(stop.current ? "Stopped" : "Well done 🌿"); setScale(1); setRunning(false);
  };
  useEffect(() => () => { stop.current = true; }, []);

  return (
    <div className="card center">
      <div className="tabs" style={{ justifyContent: "center" }}>{(Object.keys(PATTERNS) as (keyof typeof PATTERNS)[]).map((p) => <button key={p} className={"tab" + (p === pattern ? " active" : "")} disabled={running} onClick={() => setPattern(p)}>{p}</button>)}</div>
      <div style={{ height: 280, display: "grid", placeItems: "center" }}>
        <motion.div className="breath" animate={{ scale }} transition={{ duration: running ? secs : 0.6, ease: "easeInOut" }} />
      </div>
      <h2>{label}</h2><p className="muted">4 rounds · round {rounds}/4</p>
      {running ? <button className="btn ghost" onClick={() => { stop.current = true; }}>Stop</button> : <button className="btn" onClick={start}>Start</button>}
    </div>
  );
}

const SENSES: [number, string][] = [[5, "things you can SEE"], [4, "things you can FEEL"], [3, "things you can HEAR"], [2, "things you can SMELL"], [1, "thing you can TASTE"]];
function Grounding() {
  const [done, setDone] = useState<boolean[]>(SENSES.map(() => false));
  const all = done.every(Boolean);
  return (
    <div className="card">
      <p className="muted">The 5-4-3-2-1 technique brings your attention back to the present when your mind is racing. Tick each step as you do it.</p>
      {SENSES.map(([n, t], i) => (
        <div key={n} className={"check" + (done[i] ? " done" : "")} onClick={() => setDone((d) => d.map((x, k) => (k === i ? !x : x)))}>
          <span style={{ fontSize: "1.4rem" }}>{done[i] ? "✅" : "⬜"}</span><span>Name <b>{n}</b> {t}</span>
        </div>
      ))}
      <AnimatePresence>{all && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag good" style={{ marginTop: 14 }}>Take one slow breath and notice how your body feels now. 🌿</motion.p>}</AnimatePresence>
      <button className="btn ghost sm" style={{ marginTop: 14 }} onClick={() => setDone(SENSES.map(() => false))}>Reset</button>
    </div>
  );
}

function FocusTimer() {
  const [work, setWork] = useState(25), [brk, setBrk] = useState(5);
  const [mode, setMode] = useState<"work" | "break">("work");
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const total = (mode === "work" ? work : brk) * 60;

  useEffect(() => { if (!running) setLeft((mode === "work" ? work : brk) * 60); }, [work, brk, mode, running]);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (left > 0) return;
    if (mode === "work") setSessions((s) => s + 1);
    setMode((m) => (m === "work" ? "break" : "work"));
    setRunning(false);
  }, [left, mode]);

  const r = 90, c = 2 * Math.PI * r, mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  return (
    <div className="card center">
      <div className="tabs" style={{ justifyContent: "center" }}>
        {[[25, 5], [15, 3], [50, 10]].map(([w, b]) => <button key={w} className={"tab" + (w === work ? " active" : "")} disabled={running} onClick={() => { setWork(w); setBrk(b); setMode("work"); }}>{w}/{b} min</button>)}
      </div>
      <div className="ring" style={{ width: 220, height: 220, margin: "0 auto" }}>
        <svg width={220} height={220} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={110} cy={110} r={r} fill="none" stroke="rgba(128,128,128,.25)" strokeWidth={12} />
          <circle cx={110} cy={110} r={r} fill="none" stroke={mode === "work" ? "#7c9cff" : "#4ade80"} strokeWidth={12} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - left / total)} style={{ transition: "stroke-dashoffset 1s linear" }} />
        </svg>
        <div className="num" style={{ fontSize: "2.6rem" }}>{mm}:{ss}</div>
      </div>
      <h3 style={{ marginTop: 10 }}>{mode === "work" ? "Focus" : "Break: stand up, drink water"}</h3>
      <p className="muted">Focus blocks completed: {sessions}</p>
      <div className="row" style={{ justifyContent: "center" }}>
        <button className="btn" onClick={() => setRunning((x) => !x)}>{running ? "Pause" : "Start"}</button>
        <button className="btn ghost" onClick={() => { setRunning(false); setMode("work"); setLeft(work * 60); }}>Reset</button>
      </div>
    </div>
  );
}

function Habits() {
  const items = [
    ["⏱️", "Pomodoro", "25 minutes on one task, then a 5 minute break. Shorten to 15/3 if 25 feels long."],
    ["🤝", "Body doubling", "Work alongside someone, in person or on a call, to stay on task."],
    ["⚡", "Two-minute rule", "If it takes under two minutes, do it now. Otherwise write it down."],
    ["📝", "Externalise", "Calendar alerts, sticky notes and one capture list reduce what you must remember."],
    ["🏃", "Move", "10 minutes of brisk exercise reliably improves attention for the next hour or two."],
    ["🌅", "Sleep & light", "Regular sleep times and morning daylight support focus and mood."],
  ];
  return (
    <>
      <div className="grid g3">{items.map(([e, t, d]) => <div key={t} className="card hover-lift"><div style={{ fontSize: "2rem" }}>{e}</div><h3>{t}</h3><p className="muted">{d}</p></div>)}</div>
      <p className="muted" style={{ marginTop: 14 }}>If symptoms affect work, study or relationships, speak to a GP or mental-health professional.</p>
    </>
  );
}
