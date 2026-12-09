import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const KEY = "focusflow.onboarded";
const SLIDES = [
  { icon: "👋", title: "Welcome to FocusFlow", text: "Check how your attention behaves with a validated screener and short interactive trials, then track it over time." },
  { icon: "🔒", title: "Private by design", text: "Everything stays in your browser. No accounts, no tracking. You can export or delete your data any time." },
  { icon: "⚠️", title: "Not a diagnosis", text: "FocusFlow is an educational and self-tracking tool. Only a qualified clinician can diagnose ADHD." },
];

export default function Onboarding() {
  const [open, setOpen] = useState(() => { try { return !localStorage.getItem(KEY); } catch { return false; } });
  const [i, setI] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const close = () => { try { localStorage.setItem(KEY, "1"); } catch { /* private mode */ } setOpen(false); };

  useEffect(() => {
    if (!open) return;
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, i]);

  const last = i === SLIDES.length - 1;
  const s = SLIDES[i];
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="modal card" role="dialog" aria-modal="true" aria-labelledby="ob-title">
            <motion.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} className="center">
              <div style={{ fontSize: "3rem" }} aria-hidden>{s.icon}</div>
              <h2 id="ob-title">{s.title}</h2>
              <p className="muted">{s.text}</p>
            </motion.div>
            <div className="dots" aria-hidden>{SLIDES.map((_, k) => <span key={k} className={k === i ? "on" : ""} />)}</div>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <button className="btn ghost sm" onClick={close}>Skip</button>
              <button ref={btn} className="btn" onClick={() => (last ? close() : setI(i + 1))}>{last ? "Get started" : "Next"}</button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
